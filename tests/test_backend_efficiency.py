"""Backend efficiency (9 Dec 2026): work the server used to repeat on every request is now done once, and nothing private became cacheable.

- The 3 MB admin inventory is parsed once per version of the file and shared (void_runner_drafts.cached_json), not once per call.
- A published Sound Studio recording keeps the one-hour public cache and ETag it asks for; every other answer stays no-store.
- A published recording is put together from its Firestore chunks once, then served from a bounded in-process copy.
- The Hotel Headshots top 100 is shared for 30 seconds, like the Blackout Protocol boards.
Fake Firestore and Firebase sign-in only; nothing here reaches a live service.
"""
import copy
import io
import json
import os
import tempfile
import unittest
import wave
from pathlib import Path
from unittest.mock import patch

from flask import Flask

import test_content_drafts as fixtures
import test_hotel_headshots_api as hotel_fixtures
import test_identity_api as identity_fixtures
import blackout_api as registry
import hotel_headshots_api as hotel
import identity_api
import void_runner_audio_studio as studio
import void_runner_drafts as drafts
import void_runner_items as items
import void_runner_live_content as live
import void_runner_properties as properties

ROOT = '/api/void-runner/'
PRIVATE = ROOT + 'developer/studio/audio'
PUBLIC = ROOT + 'studio/audio'
INVENTORY = 'void_runner_admin_inventory.json'


class InventoryCacheTests(unittest.TestCase):
    def setUp(self):
        getattr(drafts, '_json_files', {}).clear()
        real = json.loads
        self.parses = []
        def counting(text, *args, **kwargs):
            if len(text) > 1_000_000:
                self.parses.append(len(text))
            return real(text, *args, **kwargs)
        counter = patch.object(json, 'loads', counting)
        counter.start()
        self.addCleanup(counter.stop)

    def test_every_caller_shares_one_parse_of_the_inventory(self):
        first = drafts.inventory()
        for read in (drafts.inventory, items.inventory, properties.inventory, lambda: live._json(INVENTORY)):
            self.assertIs(read(), first)
        self.assertEqual(len(self.parses), 1, 'the 3 MB inventory is parsed once, not once per call')
        self.assertEqual(first, json.loads((drafts.ROOT / INVENTORY).read_text(encoding='utf-8')))

    def test_one_content_check_parses_the_inventory_once(self):
        # Without a characters section every section of check() asked for the inventory again: five parses, about 100 ms.
        content = {'format': live.FORMAT, 'version': 1, 'interactions': {}, 'zones': {}, 'npcs': {}, 'looks': {}, 'voices': {}}
        self.assertEqual(live.check(content), [])
        self.assertEqual(len(self.parses), 1)
        self.assertEqual(live.check(content), [])
        self.assertEqual(len(self.parses), 1, 'a second check reads nothing')

    def test_door_lookups_do_not_parse_per_call(self):
        doors = drafts.inventory()['apartments']['doors']
        for door in list(doors)[:5]:
            self.assertIs(items.inventory()['apartments']['doors'][door], doors[door])
        self.assertEqual(len(self.parses), 1)

    def test_a_rewritten_file_is_read_again(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'data.json'
            path.write_text('{"revision": "one"}', encoding='utf-8')
            first = drafts.cached_json(path)
            self.assertEqual(first, {'revision': 'one'})
            self.assertIs(drafts.cached_json(path), first)
            path.write_text('{"revision": "two", "more": true}', encoding='utf-8')
            self.assertEqual(drafts.cached_json(path), {'revision': 'two', 'more': True}, 'a new size is a new file')
            stat = path.stat()
            path.write_text('{"revision": "six", "more": true}', encoding='utf-8')
            os.utime(path, ns=(stat.st_atime_ns, stat.st_mtime_ns + 1_000_000_000))
            self.assertEqual(path.stat().st_size, stat.st_size)
            self.assertEqual(drafts.cached_json(path)['revision'], 'six', 'the same size at a new time is a new file')

    def test_a_patched_inventory_is_still_honoured(self):
        with patch.object(drafts, 'inventory', return_value={'revision': 'changed'}):
            self.assertEqual(drafts.inventory(), {'revision': 'changed'})
        self.assertNotEqual(drafts.inventory()['revision'], 'changed')

    def test_a_template_never_hands_out_the_inventory_s_own_lists(self):
        inv = drafts.inventory()
        before = copy.deepcopy(next(m for m in inv['missions'] if m['key'] == 'registry:flight-training'))
        doc = drafts.template('mission', 'registry:flight-training', inv)
        doc['data']['prerequisites'].append('changed-by-a-caller')
        doc['data']['objectives'].append({'id': 'changed-by-a-caller'})
        self.assertEqual(next(m for m in drafts.inventory()['missions'] if m['key'] == 'registry:flight-training'), before)


class SoundMediaTests(unittest.TestCase):
    def setUp(self):
        fixtures.DraftTests.setUp(self)
        env = patch.dict(os.environ, {'VOID_ADMIN_UIDS': 'owner', 'VOID_ACCOUNTS_ENABLED': 'true'})
        env.start()
        self.addCleanup(env.stop)
        writer = patch.object(fixtures.Ref, 'set', lambda ref, data: ref.db.data.update({ref.key: data}), create=True)
        writer.start()
        self.addCleanup(writer.stop)
        getattr(studio, '_media_cache', {}).clear()
        self.addCleanup(getattr(studio, '_media_cache', {}).clear)
        self.reads = []
        real = fixtures.Ref.get
        def counting(ref, **kwargs):
            self.reads.append(ref.key)
            return real(ref, **kwargs)
        reader = patch.object(fixtures.Ref, 'get', counting)
        reader.start()
        self.addCleanup(reader.stop)
        self.version = self.revision = 0
        self.assets = []

    def chunk_reads(self):
        return sum(1 for key in self.reads if key.startswith('vr_sound_chunks/'))

    def recording(self, frames=900000):
        buffer = io.BytesIO()
        with wave.open(buffer, 'wb') as wav:
            wav.setparams((1, 2, 22050, 0, 'NONE', 'not compressed'))
            wav.writeframes(bytes([len(self.db.data) % 251]) * frames)
        binary = buffer.getvalue()
        response = self.client.post(PRIVATE + '/upload', data=binary, headers=self.header, content_type='audio/wav')
        self.assertEqual(response.status_code, 200, response.json)
        return response.json['src'], binary

    def publish(self, *hashes):
        content = copy.deepcopy(studio.EMPTY)
        content['assets'] = [dict(id='a%d' % i, src=h, name='Record', category='Music', tags=[], volume=1, start=0, end=0, loop=False, fadeIn=0, fadeOut=0, rate=1, pitch=0) for i, h in enumerate(hashes)]
        response = self.client.post(PRIVATE + '/publish', headers=self.header, json=dict(revision=self.revision, expected=self.version, content=content))
        self.assertEqual(response.status_code, 200, response.json)
        self.revision, self.version = response.json['revision'], response.json['version']

    def test_a_published_recording_is_cacheable_for_an_hour_with_an_etag(self):
        sha, binary = self.recording()
        self.publish(sha)
        response = self.client.get(PUBLIC + '/media/' + sha)
        self.assertEqual((response.status_code, response.data), (200, binary))
        self.assertEqual(response.headers['Cache-Control'], 'public, max-age=3600')
        self.assertEqual(response.headers['ETag'], '"%s"' % sha)
        again = self.client.get(PUBLIC + '/media/' + sha, headers={'If-None-Match': response.headers['ETag']})
        self.assertEqual((again.status_code, again.data), (304, b''))
        self.assertEqual(again.headers['Cache-Control'], 'public, max-age=3600')
        part = self.client.get(PUBLIC + '/media/' + sha, headers={'Range': 'bytes=0-99'})
        self.assertEqual((part.status_code, part.data), (206, binary[:100]))
        self.assertEqual(part.headers['Cache-Control'], 'public, max-age=3600')

    def test_private_and_refused_answers_stay_no_store(self):
        sha, binary = self.recording()
        refused = self.client.get(PUBLIC + '/media/' + sha)
        self.assertEqual((refused.status_code, refused.headers['Cache-Control']), (404, 'no-store'), 'an unpublished recording')
        preview = self.client.get(PRIVATE + '/media/' + sha, headers=self.header)
        self.assertEqual((preview.status_code, preview.data, preview.headers['Cache-Control']), (200, binary, 'no-store'), 'the signed-in preview')
        self.publish(sha)
        for url, headers, status in [(PRIVATE + '/media/' + sha, self.header, 200), (PRIVATE + '/media/' + sha, {}, 401), (PRIVATE, self.header, 200), (PUBLIC, {}, 200),
                                     (PUBLIC + '/media/' + 'f' * 64, {}, 404), (PUBLIC + '/media/not-a-recording', {}, 422), (PUBLIC + '/media/' + sha, {'Range': 'bytes=99999999-'}, 416)]:
            response = self.client.get(url, headers=headers)
            self.assertEqual((response.status_code, response.headers['Cache-Control']), (status, 'no-store'), url)

    def test_a_published_recording_is_assembled_from_its_chunks_once(self):
        sha, binary = self.recording()
        chunks = -(-len(binary) // studio.CHUNK)
        self.assertGreaterEqual(chunks, 3, 'stored as several chunk documents')
        self.publish(sha)
        del self.reads[:]
        self.assertEqual(self.client.get(PUBLIC + '/media/' + sha).data, binary)
        self.assertEqual(self.chunk_reads(), chunks)
        del self.reads[:]
        for _ in range(3):
            self.assertEqual(self.client.get(PUBLIC + '/media/' + sha).data, binary)
        self.assertEqual(self.chunk_reads(), 0, 'later plays read no chunk documents')
        self.assertEqual(sorted(set(self.reads)), ['vr_sound_media/' + sha, 'vr_sound_state/live'], 'publication and the record are still checked on every play')

    def test_unpublished_or_removed_recordings_are_never_served_from_the_copy(self):
        sha, binary = self.recording()
        self.publish(sha)
        self.assertEqual(self.client.get(PUBLIC + '/media/' + sha).data, binary)
        self.assertIn(sha, studio._media_cache)
        record = self.db.data.pop('vr_sound_media/' + sha)
        self.assertEqual(self.client.get(PUBLIC + '/media/' + sha).status_code, 404, 'the record was removed')
        self.db.data['vr_sound_media/' + sha] = record
        self.assertEqual(self.client.get(PUBLIC + '/media/' + sha).status_code, 200)
        self.publish()
        gone = self.client.get(PUBLIC + '/media/' + sha)
        self.assertEqual((gone.status_code, gone.headers['Cache-Control']), (404, 'no-store'), 'taken out of the live library')

    def test_the_signed_in_preview_neither_fills_nor_reads_the_copies(self):
        sha, binary = self.recording()
        self.assertEqual(self.client.get(PRIVATE + '/media/' + sha, headers=self.header).data, binary)
        self.assertEqual(studio._media_cache, {}, 'an unpublished recording is never kept')
        self.publish(sha)
        self.client.get(PUBLIC + '/media/' + sha)
        del self.reads[:]
        self.assertEqual(self.client.get(PRIVATE + '/media/' + sha, headers=self.header).data, binary)
        self.assertEqual(self.chunk_reads(), -(-len(binary) // studio.CHUNK))

    def test_the_copies_are_bounded_by_total_bytes(self):
        (one, first), (two, second) = self.recording(200000), self.recording(210000)
        self.assertNotEqual(one, two)
        self.publish(one, two)
        with patch.object(studio, '_MEDIA_CACHE_BYTES', len(first) + len(second) - 1):
            self.assertEqual(self.client.get(PUBLIC + '/media/' + one).data, first)
            self.assertEqual(list(studio._media_cache), [one])
            self.assertEqual(self.client.get(PUBLIC + '/media/' + two).data, second)
            self.assertEqual(list(studio._media_cache), [two], 'the older copy made room')
            self.assertEqual(self.client.get(PUBLIC + '/media/' + one).data, first, 'and is simply rebuilt when asked for again')
        self.assertLessEqual(studio._MEDIA_CACHE_BYTES, 64 * 1024 * 1024)
        self.assertGreaterEqual(studio._MEDIA_CACHE_BYTES, studio.MAX, 'room for the largest recording')

    def test_bytes_that_do_not_match_their_id_are_not_kept(self):
        sha, binary = self.recording()
        self.publish(sha)
        self.db.data['vr_sound_chunks/' + sha + '-0'] = {'data': bytes(studio.CHUNK)}
        self.assertEqual(self.client.get(PUBLIC + '/media/' + sha).status_code, 200)
        self.assertEqual(studio._media_cache, {})


class HotelLeaderboardTests(unittest.TestCase):
    post, start, finish, get = (getattr(hotel_fixtures.HotelScoresTests, name) for name in ('post', 'start', 'finish', 'get'))

    def setUp(self):
        hotel_fixtures.HotelScoresTests.setUp(self)
        getattr(hotel, 'invalidate_top', lambda: None)()
        self.reads = []
        real = identity_fixtures.Doc.get
        def counting(doc, transaction=None):
            self.reads.append((doc.collection, doc.key))
            return real(doc, transaction)
        reader = patch.object(identity_fixtures.Doc, 'get', counting)
        reader.start()
        self.addCleanup(reader.stop)

    def board(self):
        response = self.get('/leaderboard')
        self.assertEqual((response.status_code, response.headers['Cache-Control']), (200, 'no-store'))
        return [(row['handle'], row['money']) for row in response.json['entries']]

    def test_two_requests_within_thirty_seconds_read_the_database_once(self):
        self.finish()
        self.finish(9500, 'uid-b')
        del self.reads[:]
        first = self.get('/leaderboard').json
        self.assertEqual(len(self.reads), 3, 'the board and one handle per row')
        self.assertEqual(self.get('/leaderboard').json, first)
        self.assertEqual(len(self.reads), 3, 'the second request read nothing')
        self.assertEqual([set(row) for row in first['entries']], [{'money', 'time', 'difficulty', 'at', 'handle'}] * 2, 'the same public fields as before')
        self.assertEqual(registry.TOP_CACHE_SECONDS, 30)

    def test_a_saved_run_shows_at_once(self):
        self.finish()
        self.assertEqual(self.board(), [('PilotOne', 9000)])
        self.finish(9500, 'uid-b')
        self.assertEqual(self.board(), [('PilotTwo', 9500), ('PilotOne', 9000)], 'a just-submitted score is not held back by the shared copy')

    def test_a_handle_change_shows_at_once(self):
        self.finish()
        self.assertEqual(self.board(), [('PilotOne', 9000)])
        app = Flask(__name__)
        app.register_blueprint(identity_api.api)
        with patch('firebase_admin.firestore.transactional', lambda fn: fn, create=True):
            response = app.test_client().post('/api/identity/handle', json={'handle': 'NewPilot'}, headers={'Authorization': 'Bearer uid-a'})
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(self.board(), [('NewPilot', 9000)])

    def test_the_shared_copy_expires_after_thirty_seconds(self):
        self.finish()
        self.assertEqual(self.board(), [('PilotOne', 9000)])
        self.db.data['bp_profiles', registry.player_id('uid-a')]['handle'] = 'Renamed'
        self.assertEqual(self.board(), [('PilotOne', 9000)], 'within the half minute the copy is served')
        hotel._top_cache['at'] -= registry.TOP_CACHE_SECONDS + 1
        self.assertEqual(self.board(), [('Renamed', 9000)])

    def test_an_outage_is_not_kept(self):
        self.finish()
        with patch.object(hotel.identity, 'services', side_effect=registry.ApiError('Offline', 503)):
            self.assertEqual(self.get('/leaderboard').status_code, 503)
        self.assertEqual(self.board(), [('PilotOne', 9000)])


if __name__ == '__main__':
    unittest.main()
