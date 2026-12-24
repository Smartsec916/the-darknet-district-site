import json
import unittest
from pathlib import Path
from unittest.mock import patch

import test_content_drafts as fixtures
import void_runner_encounters as encounters
import void_runner_items as items
import void_runner_live_content as world


class ChanceTests(unittest.TestCase):
    def test_legacy_cherry_keeps_author_settings_when_loading_the_full_editor(self):
        old = dict(id='cherry-byte', enabled=False, name='Edited Cherry', conditions=dict(chance=0, radius=13),
                   parents=['street-tacos'], mutedLines=['cherry-1-1'], approachSeconds=21,
                   playtest=encounters.cast_seed('cherry-byte')['playtest'], nodes=[])
        upgraded = encounters.upgrade_cherry(old)
        encounters.validate(upgraded)
        self.assertEqual(old['nodes'], [])
        self.assertEqual(upgraded['conditions']['chance'], 0)
        self.assertEqual(upgraded['parents'], old['parents'])
        self.assertIs(encounters.upgrade_cherry(upgraded), upgraded)

    def test_cherry_seed_and_publication_settings(self):
        graph = encounters.cast_seed('cherry-byte')
        self.assertEqual(graph['conditions']['chance'], 37.5)
        self.assertEqual(encounters.validate(graph), set())
        graph['parents'] = ['street-meat']
        graph['mutedLines'] = ['cherry-1-1']
        self.assertEqual(encounters.validate(graph), set())
        graph['conditions']['chance'] = 101
        with self.assertRaises(encounters.DraftError):
            encounters.validate(graph)

    def test_cherry_apartment_settings_validate_before_publication(self):
        graph = encounters.cast_seed('cherry-byte')
        graph['apartment'] = dict(enabled=False, seat=1, jealousy=0, curiosity=100, cooldown=9, familiarity='new')
        encounters.validate(graph)
        for key, value in [('enabled', 1), ('seat', 2), ('jealousy', 101), ('curiosity', -1), ('familiarity', 'other')]:
            with self.subTest(key=key), self.assertRaises(encounters.DraftError):
                encounters.validate({**graph, 'apartment': {**graph['apartment'], key: value}})

    def test_hosted_cherry_uses_the_active_parent_and_published_repeat_rules(self):
        graph = encounters.cast_seed('cherry-byte')
        graph['conditions'].update(chance=100, repeatable=False)
        ref = encounters.refs(self.db).document(graph['id'])
        self.db.data[ref.key] = dict(id=graph['id'], draft=graph, live=graph, revision=1)
        body = dict(id=graph['id'], position=dict(scene='planet-low-quay', x=14, z=440))
        self.assertFalse(encounters.opportunity(self.db, self.uid, body)['active'])
        body.update(parent='street-tacos', parentRun='first-walk')
        self.assertFalse(encounters.opportunity(self.db, self.uid, body)['active'])
        parent = self.db.collection('vr_encounter_runs').document(items._tag(self.uid+'/street-tacos'))
        self.db.data[parent.key] = dict(run='first-walk', stage='activated')
        result = encounters.opportunity(self.db, self.uid, body)
        self.assertTrue(result['active'])
        encounters.outcome(self.db, self.uid, dict(id=graph['id'], run=result['run'], outcome='end'))
        self.assertIn('Already completed', encounters.opportunity(self.db, self.uid, body)['reason'])

    def test_no_strings_blocks_active_eyes_mission_and_reserves_102(self):
        import void_runner_properties as housing
        graph = encounters.cast_seed('no-strings')
        encounters.validate(graph)
        position = dict(scene='sacramento', area='street', quarter='oldtown', x=53, z=-58.5)
        mission = 'm002-eyes-on-the-street'
        body = dict(id=graph['id'], position=position)
        account = self.db.collection('vr_players').document(items._tag(self.uid))
        story = {mission: {'acquired': True, 'completed': False}}
        self.db.data[account.key] = {'save': {'universe': {'missions': story}}}
        self.assertIn('blocking mission', encounters.opportunity(self.db, self.uid, body)['reason'])
        admin = dict(body, adminSession={'missions':story, 'flags':{}, 'history':{}})
        self.assertIn('blocking mission', encounters.opportunity(self.db, self.uid, admin, admin_session=True)['reason'])
        story[mission]['completed'] = True
        with patch.object(encounters.secrets, 'randbelow', return_value=0):
            result = encounters.opportunity(self.db, self.uid, body)
        self.assertTrue(result['active'])
        home = housing.registry_ref(self.db).get().to_dict()['encounterHomes']['residence/apt-road-n-27/1']
        self.assertEqual(home['residents'][0]['name'], 'Riva Lux')
        encounters.outcome(self.db, self.uid, dict(id='no-strings', run=result['run'], outcome='end'))
        with patch.object(encounters.time, 'time', return_value=result['next'] + 1), patch.object(encounters.secrets, 'randbelow', return_value=0):
            repeated = encounters.opportunity(self.db, self.uid, body)
        self.assertTrue(repeated['active'])
        self.assertNotEqual(repeated['run'], result['run'])

    def test_repeatability_upgrade_preserves_unpublished_changes_and_later_editor_choices(self):
        from copy import deepcopy
        live = encounters.cast_seed('no-strings')
        live['conditions']['repeatable'] = False
        draft = deepcopy(live)
        draft['conditions']['chance'] = 70
        ref = encounters.refs(self.db).document('no-strings')
        self.db.data[ref.key] = dict(id='no-strings', draft=draft, live=live, revision=5, liveRevision=3)
        result = encounters.upgrade_no_strings_repeats(self.db)
        self.assertTrue(result['live']['conditions']['repeatable'])
        self.assertEqual(result['live']['conditions']['chance'], 50)
        self.assertEqual(result['draft']['conditions']['chance'], 70)
        self.assertLess(result['liveRevision'], result['revision'])
        self.db.data[ref.key]['live']['conditions']['repeatable'] = False
        self.assertFalse(encounters.upgrade_no_strings_repeats(self.db)['live']['conditions']['repeatable'])

    def test_no_strings_stay_upgrade_preserves_edited_draft_and_keeps_live_visit_open(self):
        from copy import deepcopy
        live = encounters.cast_seed('no-strings')
        live['dialogue'] = [r for r in live['dialogue'] if not r['id'].startswith(('riva_position_intro_', 'riva_react_', 'riva_private_', 'riva_after_'))]
        live['nodes'] = [n for n in live['nodes'] if n['id'] != 'linger']
        banter = next(n for n in live['nodes'] if n['id'] == 'banter')
        banter['edges'] = [{'to': 'bye'}]
        draft = deepcopy(live)
        next(n for n in draft['nodes'] if n['id'] == 'banter')['edges'] = [{'to': 'end'}]
        ref = encounters.refs(self.db).document('no-strings')
        self.db.data[ref.key] = dict(id='no-strings', live=live, draft=draft, revision=8, liveRevision=6)
        updated = encounters.upgrade_no_strings_linger(self.db)
        self.assertEqual(updated['draft'], draft)
        self.assertEqual(updated['live'], encounters.cast_seed('no-strings'))
        self.assertGreater(updated['revision'], updated['liveRevision'])
        self.assertEqual(encounters.upgrade_no_strings_linger(self.db), updated)

    def test_no_strings_first_eligible_visit_per_player_then_repeat_odds(self):
        graph = encounters.cast_seed('no-strings')
        self.db.data[encounters.refs(self.db).document('no-strings').key] = {'live':graph}
        pos = dict(scene='sacramento', area='street', quarter='oldtown', x=38.5, z=-58.5)
        body = dict(id='no-strings', position=pos)
        for uid in ('new-player', 'previously-missed'):
            ref = self.db.collection('vr_encounter_runs').document(items._tag(uid+'/no-strings'))
            if uid == 'previously-missed':
                self.db.data[ref.key] = {'next':500}
            with patch.object(encounters.time, 'time', return_value=1000), patch.object(encounters.secrets, 'randbelow', return_value=999999):
                self.assertFalse(encounters.opportunity(self.db, uid, dict(body, position=dict(pos, x=500))).get('rolled'))
                self.assertEqual(encounters.opportunity(self.db, uid, body, inspect_only=True)['chance'], 100)
                first = encounters.opportunity(self.db, uid, body)
                self.assertTrue(first['active'])
                self.assertEqual(encounters.opportunity(self.db, uid, body)['run'], first['run'])
                encounters.outcome(self.db, uid, dict(id='no-strings', run=first['run'], outcome='end'))
            for now, roll, expected in [(1010, 500000, False), (1020, 499999, True)]:
                with patch.object(encounters.time, 'time', return_value=now), patch.object(encounters.secrets, 'randbelow', return_value=roll):
                    self.assertEqual(encounters.opportunity(self.db, uid, body, inspect_only=True)['chance'], 50)
                    self.assertEqual(encounters.opportunity(self.db, uid, body)['active'], expected)

    def test_street_tacos_legacy_settings_are_read_only_and_only_applied_to_stock(self):
        from copy import deepcopy
        identity = 'street-tacos'
        old = encounters.cast_seed(identity)
        old['conditions'] = dict(chance=100, intervalSeconds=120, quarter='oldtown', radius=7, repeatable=False)
        ref = encounters.refs(self.db).document(identity)
        draft = deepcopy(old)
        draft['conditions']['chance'] = 70
        original = dict(id=identity, live=old, draft=draft, revision=3, liveRevision=2)
        self.db.data[ref.key] = deepcopy(original)
        published = encounters._publication(ref.get())
        self.assertEqual(published['live']['conditions'], encounters.cast_seed(identity)['conditions'])
        self.assertEqual(published['draft'], draft)
        self.assertEqual(self.db.data[ref.key], original)
        body = dict(id=identity, position=dict(scene='planet-low-quay', x=14.2, z=440))
        with patch.object(encounters.secrets, 'randbelow', return_value=999999):
            self.assertTrue(encounters.opportunity(self.db, 'new-player', body)['active'])
        existing = self.db.collection('vr_encounter_runs').document(items._tag('returning/'+identity))
        self.db.data[existing.key] = dict(run='original-run', stage='finished', finished=True)
        for now, roll, expected in [(1000, 500000, False), (1120, 499999, True)]:
            with patch.object(encounters.time, 'time', return_value=now), patch.object(encounters.secrets, 'randbelow', return_value=roll):
                self.assertEqual(encounters.opportunity(self.db, 'returning', body)['active'], expected)
        self.db.data[ref.key]['tacoRulesReviewed'] = True
        self.assertEqual(encounters._publication(ref.get())['live'], old)
        self.db.data[ref.key] = dict(original, live=draft)
        self.assertEqual(encounters._publication(ref.get())['live'], draft)

    def test_no_strings_decline_allows_exactly_one_eligible_roll(self):
        pos = dict(scene='sacramento', area='street', quarter='oldtown', x=38.5, z=-58.5)
        body = dict(id='no-strings', position=pos)
        graph = encounters.cast_seed('no-strings')
        graph['conditions']['repeatable'] = False
        self.db.data[encounters.refs(self.db).document('no-strings').key] = {'live':graph}
        for roll, expected in [(499999, True), (500000, False)]:
            uid = 'retry-player-' + str(roll)
            with patch.object(encounters.time, 'time', return_value=1000), patch.object(encounters.secrets, 'randbelow', return_value=0):
                first = encounters.opportunity(self.db, uid, body)
                end = dict(id='no-strings', run=first['run'], outcome='end')
                encounters.outcome(self.db, uid, end)
                decline = dict(end, declinedAt='answer')
                self.assertTrue(encounters.outcome(self.db, uid, decline)['retryPending'])
                self.assertTrue(encounters.outcome(self.db, uid, decline)['duplicate'])
                self.assertFalse(encounters.opportunity(self.db, uid, body).get('rolled'))
            with patch.object(encounters.time, 'time', return_value=1002), patch.object(encounters.secrets, 'randbelow', return_value=roll):
                outside = dict(body, position=dict(pos, x=500))
                self.assertFalse(encounters.opportunity(self.db, uid, outside).get('rolled'))
                self.assertTrue(encounters.opportunity(self.db, uid, body, inspect_only=True)['eligible'])
                second = encounters.opportunity(self.db, uid, body)
                self.assertTrue(second['rolled'])
                self.assertEqual(second['active'], expected)
                if expected:
                    encounters.outcome(self.db, uid, dict(end, run=second['run']))
                    decline['run'] = second['run']
                self.assertFalse(encounters.outcome(self.db, uid, decline)['retryPending'])
                self.assertIn('Already completed', encounters.opportunity(self.db, uid, body)['reason'])

    def test_admin_rolls_use_published_conditions_and_only_session_history(self):
        from copy import deepcopy
        path = '/api/void-runner/developer/chance-encounters/opportunity'
        graph = encounters.cast_seed('street-tacos')
        c = graph['conditions']
        c.update(repeatable=False, guaranteedFirst=False, chance=25, cooldownSeconds=300, requiredFlags=['adminOccupied'])
        record = encounters.refs(self.db).document(graph['id'])
        self.db.data[record.key] = {'live':graph, 'draft':dict(graph, enabled=False)}
        run = self.db.collection('vr_encounter_runs').document(items._tag(self.uid+'/street-tacos'))
        self.db.data[run.key] = {'finished':True, 'stage':'finished'}
        before = deepcopy(self.db.data)
        sandbox = {'flags':{}, 'missions':{}, 'history':{}}
        body = dict(id=graph['id'], position=dict(scene='planet-low-quay', x=14.2, z=440), adminSession=sandbox)
        def check():
            response = self.client.post(path, headers=self.header, json=body)
            self.assertEqual(response.status_code, 200)
            return response.json
        self.assertEqual(self.client.post(path, json=body).status_code, 401)
        self.assertIn('flag', check()['reason'])
        sandbox['flags']['adminOccupied'] = True
        with patch.object(encounters.time, 'time', return_value=1000), patch.object(encounters.secrets, 'randbelow', return_value=250000):
            miss = check()
            self.assertFalse(miss['active'])
            self.assertTrue(miss['rolled'])
            sandbox['history'] = miss['history']
            self.assertEqual(check()['next'], 1120)
        with patch.object(encounters.time, 'time', return_value=1120), patch.object(encounters.secrets, 'randbelow', return_value=249999):
            hit = check()
            self.assertTrue(hit['active'])
            self.assertEqual(hit['next'], 1420)
            sandbox['history'] = dict(hit['history'], stage='finished', finished=True)
            self.assertIn('completed', check()['reason'])
            c['repeatable'] = True
            self.assertEqual(check()['next'], 1420)
        c['repeatable'] = before[record.key]['live']['conditions']['repeatable']
        self.assertEqual(self.db.data, before)

    def setUp(self):
        fixtures.DraftTests.setUp(self)
        self.graph = json.loads((Path(__file__).parents[1] / 'void-runner/chance-encounter-seed.json').read_bytes())
        self.graph['enabled'] = True
        self.graph['conditions']['chance'] = 100
        self.uid = 'owner'

    def test_nightclub_graphs_publish_independently(self):
        for identity in encounters.CLUBS:
            self.graph = encounters.cast_seed(identity)
            self.graph['conditions']['dwellSeconds'] += 1
            self.graph['dialogue'][0]['text'] = identity
            self.assertEqual(self.edit('save', 0)['live']['conditions']['dwellSeconds'], 10)
            self.assertEqual(self.edit('publish', 1)['liveRevision'], 2)
        live = {key: encounters._publication(encounters.refs(self.db).document(key).get())['live'] for key in encounters.CLUBS}
        for identity in encounters.CLUBS:
            self.assertEqual(live[identity]['dialogue'][0]['text'], identity)
            self.assertEqual(live[identity]['conditions']['dwellSeconds'], 11)
        self.assertFalse(encounters.refs(self.db).document('cherry-byte').get().exists)

    def test_nightclub_optional_exclusions(self):
        self.graph = encounters.cast_seed('cherry-after-dark')
        self.graph['conditions']['excludedEncounters'] = ['street-meat']
        self.edit('publish', 0)
        ref = self.db.collection('vr_encounter_runs').document(items._tag(self.uid+'/street-meat'))
        self.db.data[ref.key] = dict(finished=True)
        body = dict(id=self.graph['id'], position=self.graph['playtest'], clubVisit=dict(id='visit', seconds=10))
        with patch.object(encounters.secrets, 'randbelow', side_effect=AssertionError('blocked roll')):
            self.assertIn('Excluded', encounters.opportunity(self.db, self.uid, body)['reason'])
            body['adminSession'] = dict(completed=['street-meat'])
            self.assertIn('Excluded', encounters.opportunity(self.db, self.uid, body, admin_session=True)['reason'])

    def test_nightclub_visits(self):
        account = self.db.collection('vr_players').document(items._tag(self.uid))
        mission = dict(acquired=True, objectives={})
        self.db.data[account.key] = dict(save=dict(universe=dict(missions={'m014-two-deliveries': mission})))
        for identity in encounters.CLUBS:
            self.uid = 'visitor-' + identity
            self.db.data[self.db.collection('vr_players').document(items._tag(self.uid)).key] = self.db.data[account.key]
            body = dict(id=identity, position=encounters.cast_seed(identity)['playtest'], clubVisit=dict(id='first', seconds=9.99))
            def check(**kwargs):
                return encounters.opportunity(self.db, self.uid, {**body, **kwargs})
            if identity == 'cherry-on-top':
                self.assertIn('Nia', check()['reason'])
                mission['objectives']['nia'] = True
            else:
                mission['objectives'].clear()
            self.assertIn('continuous', check()['reason'])
            self.assertIn('Outside', check(position=dict(body['position'], z=362))['reason'])
            body['clubVisit']['seconds'] = 10
            with patch.object(encounters.secrets, 'randbelow', return_value=500000):
                miss = check()
                self.assertTrue(miss.get('rolled'), miss)
                self.assertFalse(miss['active'])
            with patch.object(encounters.time, 'time', return_value=miss['next'] + 5), patch.object(encounters.secrets, 'randbelow', return_value=499999):
                self.assertIn('Already rolled', check()['reason'])
                event = check(clubVisit=dict(id='second', seconds=10))
                self.assertTrue(event['active'])
                other = 'street-tacos'
                self.assertTrue(encounters.opportunity(self.db, self.uid, dict(id=other, position=encounters.cast_seed(other)['playtest']))['busy'])
                encounters.outcome(self.db, self.uid, dict(id=identity, run=event['run'], outcome='end'))

    def test_city_graphs_and_earned_followup(self):
        for identity in encounters.STREETS:
            with self.subTest(identity=identity):
                encounters.validate(encounters.cast_seed(identity))
        for uid, ending in [('private', 'crew'), ('public', 'exposed')]:
            g = encounters.cast_seed('split-bill')
            body = dict(id=g['id'], position=g['playtest'], clientId='editor-test')
            with patch.object(encounters.time, 'time', return_value=1100), patch.object(encounters.secrets, 'randbelow', return_value=0):
                start = encounters.opportunity(self.db, uid, body)
                encounters.outcome(self.db, uid, dict(body, run=start['run'], outcome=ending))
            follow = encounters.cast_seed('counter-sign')
            with patch.object(encounters.time, 'time', return_value=1400):
                reply = encounters.opportunity(self.db, uid, dict(id=follow['id'], position=follow['playtest'], clientId='editor-test'))
                self.assertEqual(reply['active'], ending == 'exposed')

    def test_nested_exchanges_survive_publication_without_replacing_existing_records(self):
        for identity in encounters.STREETS:
            with self.subTest(identity=identity):
                encounters.register_cast_seed(self.db, identity)
                ref = encounters.refs(self.db).document(identity)
                raw = ref.get().to_dict()
                self.assertIsInstance(raw['live']['nodes'], str)
                self.assertEqual(encounters._publication(ref.get())['live'], encounters.cast_seed(identity))
                tombstone = dict(id=identity, revision=8, live=None)
                self.db.data[ref.key] = tombstone
                encounters.register_cast_seed(self.db, identity)
                self.assertEqual(ref.get().to_dict(), tombstone)

        snapshots = [encounters.refs(self.db).document(key).get() for key in encounters.STREETS]
        with patch.object(type(encounters.refs(self.db)), 'stream', return_value=snapshots, create=True):
            published = encounters.catalog(self.db)['encounters']
        self.assertFalse(set(encounters.STREETS).intersection(g['id'] for g in published))

    def scheduled_pair(self):
        bodies = []
        for identity in ('street-tacos', 'street-meat'):
            g = encounters.cast_seed(identity)
            g['conditions'].update(chance=100, betweenSeconds=35)
            self.db.data[encounters.refs(self.db).document(identity).key] = dict(id=identity, live=g)
            bodies.append(dict(id=identity, clientId='one', position=g['playtest']))
        return bodies

    def test_per_player_transaction_excludes_other_graphs_devices_and_room(self):
        one, two = self.scheduled_pair()
        with patch.object(encounters.time, 'time', return_value=1000):
            token = encounters.opportunity(self.db, self.uid, one)['run']
            self.assertEqual(token, encounters.opportunity(self.db, self.uid, one)['run'])
            for attempt in (two, dict(one, clientId='two')):
                result = encounters.opportunity(self.db, self.uid, attempt)
                self.assertTrue(result['busy'])
                self.assertNotIn('rolled', result)
            self.assertTrue(encounters.schedule(self.db, self.uid, dict(id='tea-duo', clientId='one', action='tea'))['busy'])
            self.assertTrue(encounters.opportunity(self.db, 'someone-else', two)['active'])
            self.assertNotIn(self.db.collection('vr_encounter_runs').document(items._tag(self.uid+'/street-meat')).key, self.db.data)
            encounters.outcome(self.db, self.uid, dict(one, run=token, outcome='end'))
        with patch.object(encounters.time, 'time', return_value=1034):
            self.assertEqual(encounters.opportunity(self.db, self.uid, two)['next'], 1035)
        with patch.object(encounters.time, 'time', return_value=1035):
            self.assertTrue(encounters.opportunity(self.db, self.uid, two)['active'])
            self.assertFalse(encounters.schedule(self.db, self.uid, dict(one, run=token, action='release'))['active'])
            self.assertTrue(encounters.opportunity(self.db, self.uid, one)['busy'])

    def test_reservation_renewal_disconnect_and_cooldown(self):
        one, two = self.scheduled_pair()
        with patch.object(encounters.time, 'time', return_value=1000):
            run = encounters.opportunity(self.db, self.uid, one)['run']
        with patch.object(encounters.time, 'time', return_value=1050):
            body = dict(one, run=run, action='renew')
            self.assertFalse(encounters.schedule(self.db, self.uid, dict(body, clientId='another'))['active'])
            self.assertTrue(encounters.schedule(self.db, self.uid, body)['active'])
        with patch.object(encounters.time, 'time', return_value=1171):
            self.assertFalse(encounters.schedule(self.db, self.uid, body)['active'])
            self.assertEqual(encounters.opportunity(self.db, self.uid, two)['next'], 1205)
        with patch.object(encounters.time, 'time', return_value=1205):
            self.assertTrue(encounters.opportunity(self.db, self.uid, two)['active'])

    def test_invited_cherry_shares_lease_without_releasing_host(self):
        one, two = self.scheduled_pair()
        one['id'] = 'street-tacos'
        host = encounters.opportunity(self.db, self.uid, one)
        g = encounters.cast_seed('cherry-byte')
        g['conditions']['chance'] = 100
        self.db.data[encounters.refs(self.db).document(g['id']).key] = dict(live=g)
        request = dict(id=g['id'], clientId='one', parent=one['id'], parentRun=host['run'], position=g['playtest'])
        child = encounters.opportunity(self.db, self.uid, request)
        encounters.outcome(self.db, self.uid, dict(request, run=child['run'], outcome='end'))
        self.assertTrue(encounters.opportunity(self.db, self.uid, two)['busy'])
        self.assertEqual(encounters.schedule_ref(self.db,self.uid).get().to_dict()['run'],host['run'])

    def test_editor_gap_validation(self):
        for bad in (-1, 2.5, 86401, True):
            self.graph['conditions']['betweenSeconds'] = bad
            with self.assertRaises(encounters.DraftError):
                encounters.validate(self.graph)

    def test_preview_only_graph_cannot_be_published(self):
        self.graph['previewOnly'] = True
        with self.assertRaisesRegex(encounters.DraftError, 'private playtests'):
            self.edit('publish', 0)

    def test_diagnose_published_food_stands_without_any_roll_or_write(self):
        from copy import deepcopy
        endpoint = '/api/void-runner/developer/chance-encounters/diagnose'
        for identity, x in [('street-tacos', 15.9), ('street-meat', -29.9)]:
            body = dict(id=identity, position=dict(scene='planet-low-quay', x=x, z=440))
            before = deepcopy(self.db.data)
            self.assertEqual(self.client.post(endpoint, json=body).status_code, 401)
            with patch.object(encounters.secrets, 'randbelow', side_effect=AssertionError('diagnostic rolled')):
                result = self.client.post(endpoint, headers=self.header, json=body)
                self.assertEqual(result.status_code, 200)
                self.assertTrue(result.json['eligible'])
                self.assertEqual(result.json['chance'], 100)
                self.assertIn('radius', encounters.opportunity(self.db, self.uid, dict(body, position=dict(body['position'], z=400)), inspect_only=True)['reason'])
            self.assertEqual(self.db.data, before)
            ref = self.db.collection('vr_encounter_runs').document(items._tag(self.uid+'/'+identity))
            self.db.data[ref.key] = {'finished': True}
            repeat = self.client.post(endpoint, headers=self.header, json=body).json
            self.assertTrue(repeat['eligible'])
            self.assertEqual(repeat['chance'], 50)
            self.db.data[ref.key] = {'next': 9999999999}
            self.assertEqual(self.client.post(endpoint, headers=self.header, json=body).json['next'], 9999999999)

    def test_street_tacos_reserves_cast_home_only_while_published(self):
        import void_runner_properties as housing
        self.graph = json.loads((Path(__file__).parents[1] / 'void-runner/chance-encounter-street-tacos.json').read_bytes())
        unit = 'residence/apt-low-quay-105/0'
        caps = {'models': {actor['model']: {} for actor in self.graph['cast']}, 'animationLists': []}
        with patch.dict(world._published_models_cache, {'at': world.time.monotonic(), 'caps': caps}):
            registry = housing.registry_ref(self.db)
            self.db.data[registry.key] = {'units': {unit: {'owner': 'someone'}}}
            with self.assertRaisesRegex(encounters.DraftError, 'occupied'):
                self.edit('publish', 0)
            self.assertFalse(encounters.refs(self.db).document(self.graph['id']).get().to_dict())
            self.db.data[registry.key] = {}
            self.edit('publish', 0)
            home = housing.assignments(self.db)['encounterHomes'][unit]
            self.assertEqual([r['name'] for r in home['residents']], ['Sugar', 'Spice'])
            self.edit('unpublish', 1)
            self.assertEqual(housing.assignments(self.db)['encounterHomes'], {})

    def test_nested_playlists_validate_odds_and_ownership(self):
        row = self.graph['dialogue'][0]
        a = dict(id='branch_a', text='a', speaker='lace')
        b = dict(id='branch_b', text='b', speaker='lace')
        self.graph['dialogue'].extend([a, b])
        row['branches'] = [dict(chance=75, passes=2, actions=[a['id']])]
        a['branches'] = [dict(chance=100, passes=0, actions=[b['id']])]
        encounters.validate(self.graph)
        row['branches'][0]['chance'] = 101
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)
        row['branches'][0]['chance'] = 25
        b['branches'] = [dict(chance=100, actions=[a['id']])]
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)
        row['branches'] = []
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)

    def edit(self, action, revision):
        return encounters.edit(self.db,self.uid,dict(id=self.graph['id'],graph=self.graph,action=action,revision=revision))

    def test_draft_is_separate_from_live_and_rejects_stale_publish(self):
        self.assertNotIn('live', self.edit('save',0))
        self.assertEqual(self.edit('publish',1)['liveRevision'],2)
        self.graph['name']='Changed draft'
        self.assertEqual(self.edit('save',2)['live']['name'],'Pleasure Breach')
        with self.assertRaises(encounters.DraftError):
            self.edit('publish',2)
        self.graph['nodes'][0]['edges'][0]['to']='missing'
        with self.assertRaises(encounters.DraftError):
            self.edit('publish',3)

    def test_room_draft_keeps_public_seed_until_publish(self):
        self.graph = encounters.cast_seed('tea-duo')
        self.graph['conditions']['chance'] = 38
        self.assertEqual(self.edit('save', 0)['live']['conditions']['chance'], 100)
        self.assertEqual(self.edit('publish', 1)['live']['conditions']['chance'], 38)
        self.graph['dialogue'][0]['text'] = 'Edited transcript without replacement audio.'
        with self.assertRaises(encounters.DraftError):
            self.edit('publish', 2)
        self.assertNotIn('live', self.edit('unpublish', 2))

    def test_watcher_recording_must_match_and_be_uploaded(self):
        self.graph = encounters.cast_seed('street-tacos')
        row = next(n for n in self.graph['nodes'] if n.get('gathering'))['gathering']['spectator']['playlists']['sugar']['flirt'][0]
        clip = dict(who=row['speaker'], text=row['text'], hash='a'*64, type='audio/mpeg', bytes=1200, duration=1.5)
        row['recording'] = clip
        with patch.object(encounters, 'validate', return_value=set()), patch.object(world, 'clips_missing', return_value=[clip['hash']]) as missing:
            with self.assertRaisesRegex(encounters.DraftError, 'Upload the dialogue recordings'):
                self.edit('publish', 0)
            self.assertIn(clip['hash'], missing.call_args.args[1])
            clip['who'] = 'spice'
            with self.assertRaisesRegex(encounters.DraftError, 'matches the spectator line'):
                self.edit('publish', 0)

    def test_unpublish_builtin_before_first_activation(self):
        for identity in encounters.BUILTIN_CAST:
            with self.subTest(identity=identity):
                record = encounters.edit(self.db, self.uid, dict(id=identity, action='unpublish', revision=0))
                self.assertEqual(record['draft'], encounters.cast_seed(identity))
                self.assertNotIn('live', record)
                snapshot = encounters.refs(self.db).document(identity).get()
                with patch.object(fixtures.Collection, 'stream', return_value=[snapshot], create=True):
                    self.assertNotIn(identity, {g['id'] for g in encounters.catalog(self.db)['encounters']})
                    self.assertIn(record, encounters.catalog(self.db, developer=True)['encounters'])

    def test_unpublish_removes_live_version_and_preserves_saved_draft(self):
        self.edit('publish', 0)
        self.graph['name'] = 'Newer saved draft'
        self.edit('save', 1)
        with self.assertRaises(encounters.DraftError):
            self.edit('unpublish', 1)
        record = encounters.edit(self.db, self.uid, dict(id=self.graph['id'], action='unpublish', revision=2))
        self.assertEqual(record['revision'], 3)
        self.assertNotIn('live', record)
        self.assertNotIn('liveRevision', record)
        self.assertEqual(record['draft']['name'], 'Newer saved draft')
        snapshot = encounters.refs(self.db).document(self.graph['id']).get()
        with patch.object(fixtures.Collection, 'stream', return_value=[snapshot], create=True):
            self.assertEqual({g['id'] for g in encounters.catalog(self.db)['encounters']}, set(encounters.BUILTIN_CAST))
            self.assertIn(record, encounters.catalog(self.db, developer=True)['encounters'])
        self.assertEqual(self.edit('publish', 3)['liveRevision'], 4)

    def test_chance_bounds_survive_publication_and_stay_in_their_own_playlist(self):
        row = self.graph['dialogue'][0]
        ids = ['branch_a', 'branch_b', 'branch_c']
        self.graph['dialogue'].extend(dict(id=i, text=i, speaker='lace') for i in ids)
        branch = dict(chance=80, passes=3, actions=ids, startAction=ids[1], endAction=ids[2])
        row['branches'] = [branch]
        self.assertEqual(self.edit('publish', 0)['live']['dialogue'][0]['branches'], [branch])
        for end in [ids[0], row['id'], None]:
            branch['endAction'] = end
            with self.assertRaises(encounters.DraftError):
                encounters.validate(self.graph)

    def test_main_playlist_fields_and_chance_return_survive_publish(self):
        first, second = self.graph['dialogue'][:2]
        for row in (first, second):
            row.update(mainPlaylist='main_test', mainPasses=2)
        self.graph['dialogue'].append(dict(id='branch_followup', text='first line\nsecond line', speaker='lace'))
        branch = dict(chance=50, actions=['branch_followup'], completion='action', returnAction=second['id'])
        first['branches'] = [branch]
        saved = self.edit('publish', 0)['live']['dialogue']
        self.assertEqual(saved[0]['branches'], [branch])
        self.assertEqual(saved[1]['mainPasses'], 2)
        branch['returnAction'] = 'branch_followup'
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)
        branch['returnAction'] = second['id']
        second['mainPasses'] = 1
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)
        second['mainPasses'] = 2
        self.graph['decisionAfter'] = first['id']
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)

    def test_saved_actions_and_continuation_survive_publication(self):
        first, second = self.graph['dialogue'][:2]
        for row in (first, second):
            row.update(mainPlaylist='main_test', mainPasses=0, mainContinueChance=30)
        parked = dict(id='parked_dialogue', speaker='lace', text='Remember this.',
                      delay=7, tags='quiet', animation='sz-tiedbf', repeatAnimation=True)
        self.graph['savedActions'] = [[parked]]
        self.graph['pickupNoticeSeconds'] = 12
        draft = self.edit('save', 0)['draft']
        live = self.edit('publish', 1)['live']
        self.assertEqual(draft['savedActions'], [[parked]])
        self.assertEqual(live['savedActions'], [[parked]])
        self.assertNotIn(parked, live['dialogue'])
        self.assertEqual(live['dialogue'][0]['mainContinueChance'], 30)
        self.assertEqual(live['pickupNoticeSeconds'], 12)
        second['mainContinueChance'] = 50
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)

    def test_repeat_options_survive_publication_and_require_booleans(self):
        line = self.graph['dialogue'][0]
        line.update(repeatSpeech=True, repeatAnimation=False)
        saved = self.edit('publish', 0)['live']['dialogue'][0]
        self.assertIs(saved['repeatSpeech'], True)
        self.assertIs(saved['repeatAnimation'], False)
        line['repeatAnimation'] = 'false'
        with self.assertRaises(encounters.DraftError):
            self.edit('publish', 1)

    def test_animation_speed_survives_publication_and_requires_a_positive_number(self):
        line = self.graph['dialogue'][0]
        line['animationSpeed'] = 0.5
        self.assertEqual(self.edit('publish', 0)['live']['dialogue'][0]['animationSpeed'], 0.5)
        for invalid in (0, -1, '2', True, float('inf')):
            with self.subTest(speed=invalid):
                line['animationSpeed'] = invalid
                with self.assertRaises(encounters.DraftError):
                    encounters.validate(self.graph)

    def test_authorized_run_issues_one_pickup_for_registered_residence(self):
        self.edit('publish',0)
        door='apt-road-n-27'
        template={'id':self.graph['item'],'kind':'keycard','status':'published','name':"Kade and Lace's Apartment Key",'keycard':{
            'expiryClock':'connected','duration':86400,'bearer':False,'transferable':False,'pickup':True,'droppable':True,'doors':[door]}}
        self.db.data[items._state_ref(self.db).key]={'live':1}
        self.db.data[items._version_ref(self.db,1).key]={'content':{'items':[template]}}
        self.db.data[world._state_ref(self.db).key]={'live':1}
        residence={'door':door,'slot':0,'apartmentAccess':{'mode':'public'}}
        self.db.data[world._version_ref(self.db,1).key]={'content':{'characters':{'kade-mercer':{'residence':residence}}}}
        pos={'area':'street','quarter':'oldtown','x':52,'z':-84}
        with patch.object(encounters.time,'time',return_value=100):
            result=encounters.opportunity(self.db,self.uid,{'id':self.graph['id'],'position':pos})
            request={'id':self.graph['id'],'run':result['run']}
            with self.assertRaises(encounters.DraftError):
                encounters.residential_drop(self.db,self.uid,request)
        with patch.object(encounters.time,'time',return_value=108):
            with self.assertRaisesRegex(encounters.DraftError,'locked'):
                encounters.residential_drop(self.db,self.uid,request)
            residence['apartmentAccess']={'mode':'locked'}
            card=encounters.residential_drop(self.db,self.uid,request)
            self.assertEqual(encounters.residential_drop(self.db,self.uid,request),card)
        self.assertEqual((card['streetNumber'],card['apartmentNumber']),(27,101))
        self.assertFalse(encounters.resume(self.db,self.uid,self.graph['id'])['active'])
        move=dict(action='pickup',door=door,card=card['id'],nonce='once-only',position=pos)
        with self.assertRaises(items.DraftError):
            items.move_card(self.db,self.uid,move)
        move['position']={**card['position'],'area':'street'}
        with self.assertRaises(items.DraftError):
            items.move_card(self.db,'different-player',move)
        self.assertFalse(items.move_card(self.db,self.uid,move)['duplicate'])
        self.assertTrue(items.move_card(self.db,self.uid,move)['duplicate'])
        unit='residence/'+door+'/0'
        self.assertTrue(items.card_access(self.db,self.uid,unit))
        self.assertEqual(encounters.resume(self.db,self.uid,self.graph['id'])['target'],unit)
        self.assertFalse(encounters.resume(self.db,'different-player',self.graph['id'])['active'])
        self.assertFalse(items.card_access(self.db,self.uid,unit[:-1]+'1'))
        residence['slot']=1
        self.assertFalse(items.card_access(self.db,self.uid,unit))
        self.assertEqual(encounters.resume(self.db,self.uid,self.graph['id'])['target'],unit[:-1]+'1')
        self.assertFalse(encounters.outcome(self.db,self.uid,dict(request,outcome='rescued'))['duplicate'])
        self.assertFalse(encounters.resume(self.db,self.uid,self.graph['id'])['active'])
        self.assertFalse(encounters.opportunity(self.db,self.uid,{'id':self.graph['id'],'position':pos})['active'])

    def test_half_daily_limit_skips_the_next_game_day_per_player(self):
        conditions = self.graph['conditions']
        conditions.update(dailyLimit=0.5, repeatable=True)
        self.edit('publish', 0)
        body = dict(id=self.graph['id'], position=dict(area='street', quarter='oldtown', x=52, z=-84))

        def attempt(day, uid=self.uid):
            with patch.object(items, 'saved_minute', return_value=day * 1440), patch.object(encounters.time, 'time', return_value=10000 + day * 100000):
                return encounters.opportunity(self.db, uid, body)['active']

        self.assertTrue(attempt(0))
        ref = self.db.collection('vr_encounter_runs').document(items._tag(self.uid + '/' + self.graph['id']))
        self.db.data[ref.key].update(stage='finished', finished=True, next=0)
        self.assertFalse(attempt(0))
        self.assertFalse(attempt(1))
        self.assertTrue(attempt(1, 'different-player'))
        self.assertTrue(attempt(2))

        conditions['dailyLimit'] = 1.5
        with self.assertRaises(encounters.DraftError):
            encounters.validate(self.graph)

    def test_sound_cues_publish_and_require_known_files_and_loop_end(self):
        cue = dict(src='assets/audio/ambience/door-lock.ogg', when='start', offset=0.5,
                   volume=0.7, loop=True, stop='seconds', seconds=2)
        self.graph['soundCues'] = [cue]
        self.graph['dialogue'][0]['soundCues'] = [dict(cue, stop='scope')]
        self.graph['sectionSounds'] = {'opening': [dict(cue, when='end')]}
        live = self.edit('publish', 0)['live']
        self.assertEqual(live['soundCues'], [cue])
        self.assertEqual(live['dialogue'][0]['soundCues'][0]['stop'], 'scope')
        cue['when'], cue['stop'] = 'end', 'scope'
        with self.assertRaisesRegex(encounters.DraftError, 'loop ends'):
            encounters.validate(self.graph)
        cue['src'] = 'assets/audio/not-in-library.ogg'
        with self.assertRaisesRegex(encounters.DraftError, 'packaged audio library'):
            encounters.validate(self.graph)

    def test_imported_sound_can_save_before_upload_and_must_exist_to_publish(self):
        hash_value = 'a' * 64
        cue = dict(src='imported:' + hash_value, type='audio/wav', name='train.wav',
                   when='start', offset=0, volume=0.5, loop=False)
        self.graph['nodes'][0]['soundCues'] = [cue]
        self.assertEqual(self.edit('save', 0)['draft']['nodes'][0]['soundCues'], [cue])
        with self.assertRaisesRegex(encounters.DraftError, 'Upload the imported sound effects'):
            self.edit('publish', 1)
        with patch.object(world, 'clips_missing', return_value=[]) as check:
            self.assertEqual(self.edit('publish', 1)['live']['nodes'][0]['soundCues'], [cue])
            check.assert_called_once_with(self.db, [hash_value])

    def test_registered_cast_on_low_quay_and_local_draft_only(self):
        self.graph.pop('item')
        self.graph.pop('residence')
        self.graph['playtest'].update(scene='planet-low-quay', x=27.4, z=371)
        self.graph.update(start='meet', nodes=[
            dict(id='meet', kind='cast', name='Meet the cast', edges=[dict(to='end')]),
            dict(id='end', kind='end', name='End', edges=[]),
        ])
        actor = dict(id='nia', name='Nia', x=28, y=0, z=372, yaw=0, scale=1, idle='',
                     localAsset='enc-glb-00000000-0000-0000-0000-000000000000')
        self.graph['cast'] = [actor]
        self.graph['dialogue'] = []
        self.assertEqual(self.edit('save', 0)['draft']['cast'][0]['id'], 'nia')
        with self.assertRaisesRegex(encounters.DraftError, 'registered game model'):
            self.edit('publish', 1)
        actor.pop('localAsset')
        actor['model'] = 'npc-nyx'
        with patch.object(items, 'inventory', return_value={'madeCharacters': {'models': {'npc-nyx': {}}}}):
            self.edit('publish', 1)
        at = {'x': 27.4, 'z': 371, 'quarter': 'oldtown', 'area': 'street'}
        self.assertFalse(encounters.opportunity(self.db, self.uid, {'id': self.graph['id'], 'position': at})['active'])
        self.assertTrue(encounters.opportunity(self.db, self.uid, {'id': self.graph['id'], 'position': {**at, 'scene': 'planet-low-quay'}})['active'])

    def test_place_start_preserves_probability_interval_and_event_identity(self):
        cond = self.graph['conditions']
        cond.update(startTrigger={'kind': 'place', 'target': 'oldtown'}, chance=0)
        self.edit('publish', 0)
        body = dict(id=self.graph['id'], position=dict(area='street', quarter='oldtown', x=52, z=-84))
        pulse = dict(kind='place', target='oldtown', token='d80e6e34-327b-4706-9ab9-c745db108af6')
        def attempt(**changes):
            return encounters.opportunity(self.db, self.uid, {**body, **changes})
        with patch.object(encounters.time, 'time', return_value=100):
            self.assertFalse(attempt()['active'])
            self.assertNotIn('rolled', attempt(startEvent={**pulse, 'kind':'leave'}))
            self.assertNotIn('rolled', attempt(startEvent=pulse, position={**body['position'], 'x':1000}))
            self.assertEqual(attempt(startEvent=pulse)['rolled'], True)
        cond['chance'] = 100
        self.edit('publish', 1)
        with patch.object(encounters.time, 'time', return_value=300):
            self.assertFalse(attempt(startEvent=pulse)['active'])
            self.assertFalse(attempt()['active'])
            cond['startTrigger']['alsoRandom'] = True
            self.edit('publish', 2)
            self.assertTrue(attempt()['active'])

    def test_campaign_start_uses_players_saved_mission_and_clock(self):
        self.graph['conditions']['startTrigger'] = dict(kind='game-time', target='awakening', minutes=30)
        self.edit('publish', 0)
        body = dict(id=self.graph['id'], position=dict(area='street', quarter='oldtown', x=52, z=-84))
        account = self.db.collection('vr_players').document(items._tag(self.uid))
        flags = {'gc_awakening':100, 'gameMin':129}
        self.db.data[account.key] = {'save':{'universe':{'missions':{'awakening':{'completed':True}}}, 'story':{'flags':flags}}}
        self.assertFalse(encounters.opportunity(self.db,self.uid,body)['active'])
        flags['gameMin'] = 130
        self.assertFalse(encounters.opportunity(self.db,'other-player',body)['active'])
        self.assertTrue(encounters.opportunity(self.db,self.uid,body)['active'])

    def test_trigger_config_and_remaining_mission_starts(self):
        save = dict(save={'universe':{'missions':{'m':{'completed':True}}}, 'story':{'flags':{'f':True}}})
        for trigger in [dict(kind='after-mission',target='m'), dict(kind='flag',target='f')]:
            self.assertTrue(encounters.start_trigger_ready(trigger,None,save,{}))
            self.assertFalse(encounters.start_trigger_ready(trigger,None,{},{}))
        for kind in ['near','leave','pod-exit']:
            trigger=dict(kind=kind) if kind=='pod-exit' else dict(kind=kind,target='admin')
            event={**trigger, 'token':'d80e6e34-327b-4706-9ab9-c745db108af6'}
            self.assertTrue(encounters.start_trigger_ready(trigger,event,{},{}))
            self.assertFalse(encounters.start_trigger_ready(trigger,None,{},{}))
        for invalid in [dict(kind='near',target='admin',distance=31), dict(kind='leave'), dict(kind='game-time',target='m',minutes=-1),dict(kind='interval',alsoRandom='yes')]:
            self.graph['conditions']['startTrigger']=invalid
            with self.assertRaises(encounters.DraftError):
                encounters.validate(self.graph)

    def test_expiry_uses_playtime_even_when_key_has_been_dropped(self):
        identity = self.graph['id']
        ref = self.db.collection('vr_encounter_runs').document(items._tag(self.uid+'/'+identity))
        self.db.data[ref.key] = {'run':'test-run','stage':'collected','drop':{'id':'card'},'connectedUntil':120}
        bag = items._player_ref(self.db,self.uid)
        self.db.data[bag.key] = {'connectedClock':{'total':119}}
        self.assertFalse(encounters.resume(self.db,self.uid,identity).get('expired'))
        self.assertEqual(self.db.data[ref.key]['stage'],'collected')
        self.db.data[bag.key]['connectedClock']['total'] = 120
        self.assertTrue(encounters.resume(self.db,self.uid,identity)['expired'])
        self.assertEqual(self.db.data[ref.key]['outcome'],'expired')
        self.assertTrue(encounters.resume(self.db,self.uid,identity)['expired'])
