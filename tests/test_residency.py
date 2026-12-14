import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

import test_content_drafts as fixtures
import void_runner_items as items
import void_runner_properties as homes
from void_runner_drafts import DraftError


class ResidencyTests(unittest.TestCase):
    def setUp(self):
        fixtures.DraftTests.setUp(self)
        for who in ('a', 'b'):
            self.db.data[self.account(who)] = dict(handle=who, save=dict(location='low-quay', story=dict(flags=dict(districtBadge=True))))

    def account(self, uid):
        return self.db.collection('vr_players').document(items._tag(uid)).key

    def read(self, who):
        return homes.residency(self.db, who, {})

    def test_selection_is_opt_in_and_excludes_occupied_or_reserved_content(self):
        options = self.read('a')['available']
        self.assertEqual({r['city'] for r in options}, {'High Quay', 'Low Quay', 'NeoChinatown'})
        self.assertEqual({r['system'] for r in options}, {'Tessaly', 'Stale'})
        first = options[0]
        registry = homes.registry_ref(self.db)
        self.db.data[registry.key] = dict(encounterHomes={first['unit']: {}})
        self.assertNotIn(first, self.read('b')['available'])
        known = homes.policy()
        known['buildings']['apt-high-quay-201'] = [0]
        known['buildings']['apt-avenue-n-30'] = [0]
        with patch.object(homes, 'policy', return_value=known):
            self.assertFalse(any(r['door'] in ('apt-avenue-n-30', 'apt-high-quay-201') for r in self.read('a')['available']))
        for invalid in [dict(unit=first['unit'], revision=0),dict(unit='residence/apt-low-quay-102/0',revision=0),
                        dict(unit=first['unit'],revision=0,player='b')]:
            with self.assertRaises(DraftError):
                homes.residency(self.db, 'a', invalid)

    def test_shipped_cast_homes_cannot_be_claimed_before_the_first_encounter(self):
        known = homes.policy()
        for unit in homes.shipped_encounter_units():
            _, door, slot = unit.split('/')
            known['buildings'][door] = [int(slot)]
        self.assertIn('residence/apt-low-quay-105/0', homes.shipped_encounter_units())
        with patch.object(homes, 'policy', return_value=known):
            listing = self.read('a')
            available = {row['unit'] for row in listing['available']}
            self.assertFalse(available & homes.shipped_encounter_units())
            for unit in homes.shipped_encounter_units():
                with self.assertRaises(DraftError):
                    homes.residency(self.db, 'a', dict(unit=unit, revision=listing['revision']))
        self.assertIsNone(self.read('a')['home'])

    def test_two_clients_claim_same_home_retry_and_revoke(self):
        listing = self.read('a')
        claim = dict(revision=listing['revision'], unit=listing['available'][0]['unit'])
        def request(uid):
            try:
                return homes.residency(self.db, uid, claim)['home']
            except DraftError:
                return None
        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(request, ['a', 'b']))
        self.assertEqual(results.count(claim['unit']), 1)
        winner, other = ('a','b') if results[0] else ('b','a')
        self.assertEqual(request(winner), claim['unit'])
        self.assertNotIn(claim['unit'], [o['unit'] for o in self.read(other)['available']])
        self.assertEqual(self.read(winner)['available'], [])
        with self.assertRaises(DraftError):
            homes.residency(self.db, winner, dict(revision=1, unit=listing['available'][1]['unit']))
        cards = self.db.data[items._player_ref(self.db, winner).key]['cards']
        self.assertEqual(len(cards),1)
        card = next(iter(cards.values()))
        self.assertFalse(card['transferable'] or card['droppable'] or card['bearer'] or card['expires'])
        self.assertTrue(items.card_access(self.db,winner,claim['unit']))
        self.assertTrue(items.card_access(self.db,winner,claim['unit'].split('/')[1]))
        self.assertFalse(items.card_access(self.db,other,claim['unit']))
        homes.assign(self.db,dict(revision=1, unit=claim['unit'], player=None),'editor')
        self.assertIsNone(self.read(winner)['home'])
        self.assertFalse(items.card_access(self.db,winner,claim['unit']))

    def test_current_local_journey_does_not_replace_manual_cloud_backup(self):
        from void_runner_api import ApiError
        from copy import deepcopy
        account = self.db.data[self.account('a')]
        account['save']['location'] = 'meridian'
        before = deepcopy(account)
        local = dict(version=2, quest='open', location='low-quay', credits=100, reputation=5,
                     story={'flags': {'campaignEpoch': 1, 'districtBadge': True}},
                     completed=2, upgrades={'guns': 1, 'armor': 0, 'engines': 0}, cleared=[], contract=None,
                     loadout={'weapon': 'wraith', 'shield': None, 'utility': None}, owned=['wraith'])
        self.assertFalse(self.read('a')['eligible'])
        with self.assertRaises(ApiError):
            homes.residency(self.db, 'a', {'localJourney': {'location': 'low-quay'}})
        with self.assertRaises(DraftError):
            homes.residency(self.db, 'a', {'localJourney': dict(local, location='earth')})
        body = {'localJourney': local}
        options = homes.residency(self.db, 'a', body)
        unit = options['available'][0]['unit']
        result = homes.residency(self.db, 'a', dict(body, unit=unit, revision=options['revision']))
        self.assertEqual(result['home'], unit)
        self.assertEqual(self.read('a')['home'], unit)
        self.assertEqual(self.db.data[self.account('a')], before)

    def test_arrived_pilots_can_register_but_not_in_transit(self):
        save = self.db.data[self.account('a')]['save']
        save['story']['flags']['flightCheckpoint'] = True
        self.assertTrue(self.read('a')['eligible'])
        save['travel'] = {'stage': 'in progress'}
        self.assertFalse(self.read('a')['eligible'])

    def test_ineligible_save_cannot_claim_or_forge_ownership(self):
        choice = self.read('a')['available'][0]['unit']
        for flags in [{},dict(districtBadge=True,podWakePending=True)]:
            save = self.db.data[self.account('a')]['save']
            save['story']['flags'] = dict(flags, residence=choice)
            status = self.read('a')
            self.assertFalse(status['eligible'] or status['home'] or status['available'])
            with self.assertRaises(DraftError):
                homes.residency(self.db, 'a', dict(revision=0, unit=choice))
