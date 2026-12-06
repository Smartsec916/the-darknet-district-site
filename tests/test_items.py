"""Consumables Studio server: drafts, publishing, versions, authority over price, stock, inventory and item use. Fake storage only."""
import copy
import json
import os
import threading
import unittest
from unittest.mock import patch
import test_content_drafts as fixtures
import void_runner_items as items

U = '/api/void-runner/'


def catalog():
    c = copy.deepcopy(items.SEED)
    c['vendors'] = [v for v in c['vendors'] if v['id'] == 'shop-here']
    it = {'id': 'ghost-circuit', 'name': 'Ghost circuit', 'description': 'A fictional stimulant.', 'category': 'stimulants', 'subcategory': '', 'kind': 'consumable', 'icon': '◈', 'model': None, 'animation': 'inject',
          'price': 60, 'stack': 3, 'weight': 0.1, 'rarity': 'rare', 'status': 'published', 'cooldown': 30, 'consumable': {'effects': [
              {'id': 'ca', 'type': 'chromaticAberration', 'intensity': .65, 'delay': 0, 'duration': 45, 'fadeIn': 3, 'fadeOut': 6, 'speed': 1, 'stacking': 'max', 'params': {k: p['def'] for k, p in items.SPEC['effects']['chromaticAberration']['params'].items()}}],
              'modifiers': [{'stat': 'walkSpeed', 'amount': .2, 'delay': 0, 'duration': 90}, {'stat': 'walkSpeed', 'amount': -.1, 'delay': 90, 'duration': 30}]}}
    c['items'].append(it)
    c['vendors'].append({'id': 'kiosk-a', 'name': 'Kiosk A', 'kind': 'kiosk', 'location': 'District store', 'entity': 'kiosk-entrance', 'entries': [
        {'item': 'ghost-circuit', 'price': 75, 'stock': 2, 'maxStock': 5, 'restock': {'mode': 'interval', 'every': 60, 'amount': 1}, 'available': True}]})
    c['vendors'].append({'id': 'vend-d', 'name': 'Drinks', 'kind': 'vending', 'location': 'Alcove', 'entity': 'vend-drinks', 'entries': [
        {'item': 'ghost-circuit', 'price': 50, 'stock': 9, 'maxStock': 9, 'restock': {'mode': 'none', 'every': 0, 'amount': 0}, 'available': True}]})
    return c


class ItemTests(unittest.TestCase):
    def setUp(self):
        fixtures.DraftTests.setUp(self)
        items.clear_cache()
        self.addCleanup(items.clear_cache)
        env = patch.dict(os.environ, {'VOID_ACCOUNTS_ENABLED': 'true', 'VOID_ADMIN_UIDS': 'owner'})
        env.start()
        self.addCleanup(env.stop)
        self.n = 0

    def fund(self, uid, credits):
        ref = self.db.collection('vr_players').document(items._tag(uid))
        self.db.data[ref.key] = {'save': {'credits': credits, 'location': 'earth'}, 'revision': 1, 'handle': 'unchanged'}


    def test_curved_modifiers_match_preview_and_expire(self):
        c = catalog()
        m = c['items'][-1]['consumable']['modifiers'][0]
        m.update(duration=10, curve={'mode': 'linear', 'points': [[0, 0], [.5, 1], [1, 0]]})
        active = [{'startedAt': 100, 'until': 110, 'definition': {'effects': [], 'modifiers': [m]}}]
        for mode, weight in [('linear', .25), ('smooth', .15625), ('step', 0)]:
            m['curve']['mode'] = mode
            self.assertEqual(items.modifier_problems(m, 'test'), [])
            self.assertAlmostEqual(items.modifiers_now(active, 101.25).get('walkSpeed', 0), .2 * weight)
        self.assertEqual(items.modifiers_now(active, 110), {})
        m['curve']['points'][1][0] = 0
        self.assertTrue(items.modifier_problems(m, 'test'))

    def h(self, t='owner'):
        return {'Authorization': 'Bearer ' + t}

    def post(self, path, body, t='owner'):
        return self.client.post(U + path, headers=self.h(t), json=body)

    def get(self, path, t='owner'):
        return self.client.get(U + path, headers=self.h(t))

    def publish(self, c=None, expected=0):
        d = self.get('developer/items').json['draft']
        r = self.post('developer/items/draft', {'revision': d['revision'], 'content': c or catalog()})
        self.assertEqual(r.status_code, 200, r.json)
        return self.post('developer/items/publish', {'expected': expected})

    def nonce(self):
        self.n += 1
        return 'nonce-%08d' % self.n

    def buy(self, vendor='kiosk-a', item='ghost-circuit', qty=1, credits=1000, t='owner'):
        if 'vr_players/' + items._tag(t) not in self.db.data:
            self.fund(t, 1000)
        return self.post('shop/purchase', {'vendor': vendor, 'item': item, 'qty': qty, 'credits': credits, 'nonce': self.nonce()}, t)

    def test_physical_card_access_and_notes(self):
        catalog_data = catalog()
        door = 'apt-avenue-n-16'
        unit = 'residence/' + door + '/2'
        card = next(it for it in catalog_data['items'] if it['id'] == 'ghost-circuit')
        card.update(kind='keycard', category='keycards', stack=1, consumable=None, animation='none',
                    keycard={'doors': [door, unit], 'notes': 'Use the rear entrance.',
                             'privateNotes': 'Editor-only reservation', 'duration': 0,
                             'transferable': True, 'droppable': True, 'pickup': True, 'bearer': True})
        published = self.publish(catalog_data)
        self.assertEqual(published.status_code, 200, published.json)
        self.assertNotIn('Editor-only reservation', self.get('items/catalog').get_data(as_text=True))
        bought = self.buy()
        self.assertEqual(bought.status_code, 200, bought.json)
        held = self.get('shop/state').json['keycards'][0]
        self.assertEqual(held['notes'], 'Use the rear entrance.')
        self.assertNotIn('privateNotes', held)
        for target in [door, unit]:
            self.assertTrue(self.post('keycards/access', {'door': target}).json['allowed'])
        self.assertFalse(self.post('keycards/access', {'door': unit[:-1]+'3'}).json['allowed'])
        drop = {'action': 'drop', 'card': held['id'], 'door': door, 'nonce': self.nonce()}
        self.assertEqual(self.post('keycards/move', drop).status_code, 200)
        self.assertTrue(self.post('keycards/move', drop).json['duplicate'])
        self.assertFalse(self.post('keycards/access', {'door': door}).json['allowed'])
        pickup = dict(drop, action='pickup', position={'area':'street','quarter':'avenue','x':16,'z':-5}, nonce=self.nonce())
        for bad in [None, dict(pickup['position'], x=21), dict(pickup['position'], quarter='oldtown'),
                    dict(pickup['position'], area='apartment')]:
            self.assertEqual(self.post('keycards/move', dict(pickup, position=bad)).status_code, 403)
        result = self.post('keycards/move', pickup)
        self.assertEqual(result.status_code, 200, result.json)
        self.assertEqual(self.get('shop/state').json['keycards'], [held])
        self.assertTrue(self.post('keycards/move', pickup).json['duplicate'])
        self.fund('outsider', 1000)
        transfer = {'action': 'transfer', 'card': held['id'], 'recipient': 'outsider', 'nonce': self.nonce()}
        self.assertEqual(self.post('keycards/move', transfer).status_code, 200)
        self.assertTrue(self.post('keycards/move', transfer).json['duplicate'])
        self.assertEqual(self.get('shop/state', 'outsider').json['keycards'], [held])
        self.assertFalse(self.post('keycards/access', {'door': unit}).json['allowed'])
        self.assertTrue(self.post('keycards/access', {'door': unit}, 'outsider').json['allowed'])

        card['keycard']['discoverable'] = False
        self.assertEqual(self.publish(catalog_data, expected=1).status_code, 200)
        bought = self.buy(credits=925)
        self.assertEqual(bought.status_code, 200, bought.json)
        mystery = self.get('shop/state').json['keycards'][0]
        grant = {'item': card['id'], 'destination': 'ground', 'target': door, 'nonce': self.nonce()}
        self.assertEqual(self.post('developer/keycards/grant', grant, 'outsider').status_code, 403)
        granted = self.post('developer/keycards/grant', grant)
        self.assertEqual(granted.status_code, 200, granted.json)
        self.assertTrue(self.post('developer/keycards/grant', grant).json['duplicate'])
        self.assertEqual(self.post('developer/keycards/grant', dict(grant, destination='player', target='owner')).status_code, 409)
        npc_grant = dict(grant, destination='npc', target='iris', nonce=self.nonce())
        self.assertEqual(self.post('developer/keycards/grant', dict(npc_grant, target='unknown-character')).status_code, 404)
        issued = self.post('developer/keycards/grant', npc_grant)
        self.assertEqual(issued.status_code, 200, issued.json)
        held_by_npc = self.db.data['vr_npc_keycards/iris']['cards'][issued.json['id']]
        self.assertTrue(items.card_allows(held_by_npc, 'npc/iris', unit, 0))
        self.assertTrue(self.post('developer/keycards/grant', npc_grant).json['duplicate'])
        who = {'npc': 'iris', 'door': unit}
        self.assertTrue(self.post('keycards/npc-access', who).json['allowed'])
        self.assertFalse(self.post('keycards/npc-access', dict(who, door=unit[:-1]+'3')).json['allowed'])
        self.assertFalse(self.post('keycards/npc-access', dict(who, npc='admin')).json['allowed'])
        event = 'test-encounter-once'
        self.assertFalse(items.drop_npc_card(self.db, 'iris', issued.json['id'], door, event)['duplicate'])
        self.assertNotIn(issued.json['id'], self.db.data['vr_npc_keycards/iris']['cards'])
        self.assertFalse(self.post('keycards/npc-access', who).json['allowed'])
        collect = dict(pickup, card=issued.json['id'], nonce=self.nonce())
        self.assertEqual(self.post('keycards/move', collect, 'outsider').status_code, 200)
        self.assertTrue(items.drop_npc_card(self.db, 'iris', issued.json['id'], door, event)['duplicate'])
        self.assertNotIn('vr_keycard_drops/' + issued.json['id'], self.db.data)
        self.assertEqual(next(c for c in self.get('shop/state', 'outsider').json['keycards']
                              if c['id'] == issued.json['id'])['notes'], 'Use the rear entrance.')
        self.assertNotIn('doors', mystery)
        self.assertNotIn('privateNotes', mystery)
        self.assertTrue(self.post('keycards/access', {'door': unit}).json['allowed'])

    def test_expiring_card_checks_holder_door_and_exact_expiry(self):
        door = 'apt-avenue-n-16'
        target = 'residence/'+door+'/1'
        item = {'id':'resident','name':'Resident','keycard':{'doors':[door,target],'duration':10,
                'droppable':True,'transferable':True,'pickup':True,'bearer':False}}
        for owner in ['owner','npc/iris']:
            card = items.issue_card(item, owner, 'a'*64, 100)
            self.assertTrue(items.card_allows(card, owner, target, 109))
            self.assertFalse(items.card_allows(card, owner, target, 110))
            self.assertFalse(items.card_allows(card, 'outsider', target, 105))
            self.assertFalse(items.card_allows(card, owner, target[:-1]+'0', 105))

    def test_gameplay_expiry_follows_the_physical_card(self):
        door = 'apt-avenue-n-16'
        content = catalog()
        item = next(it for it in content['items'] if it['id'] == 'ghost-circuit')
        rules = dict(doors=[door], duration=1, expiryClock='game', gameMinutes=10,
                     transferable=True, droppable=True, pickup=True, bearer=True)
        item.update(kind='keycard', category='keycards', stack=1, consumable=None, animation='none', keycard=rules)
        self.assertEqual(self.publish(content).status_code, 200)
        self.fund('owner', 1000)
        self.fund('outsider', 1000)
        self.db.data['vr_players/'+items._tag('owner')]['save']['story'] = {'flags': {'gameMin': 100}}
        self.assertEqual(self.buy().status_code, 200)
        card = self.get('shop/state?gameMinute=103').json['keycards'][0]
        self.assertEqual((card['expires'], card['gameRemaining']), (0, 7))
        with patch.object(items.time, 'time', return_value=4000000000):
            self.assertEqual(self.get('shop/state?gameMinute=103').json['keycards'][0]['gameRemaining'], 7)
        move = dict(card=card['id'], door=door, action='drop', nonce=self.nonce())
        self.assertEqual(self.post('keycards/move?gameMinute=104', move).status_code, 200)
        self.assertEqual(self.post('keycards/move?gameMinute=600', dict(move, action='pickup', position={'area':'street','quarter':'avenue','x':16,'z':-5}, nonce=self.nonce())).status_code, 200)
        transfer = dict(card=card['id'], recipient='outsider', action='transfer', nonce=self.nonce())
        self.assertEqual(self.post('keycards/move?gameMinute=602', transfer).status_code, 200)
        for minute, expected in [(3, True), (4, False), (1, False)]:
            self.assertEqual(self.post('keycards/access?gameMinute='+str(minute), {'door':door}, 'outsider').json['allowed'], expected)
        self.assertEqual(self.get('shop/state?gameMinute=-1').status_code, 400)
        rules['gameMinutes'] = 0
        permanent = items.issue_card(item, 'owner', 'a'*64, 0)
        self.assertTrue(items.card_allows(permanent, 'owner', door, 4000000000))

    def test_connected_card_counts_overlapping_tabs_once_and_pauses_offline(self):
        door = 'apt-avenue-n-16'
        rules = dict(doors=[door], duration=24*3600, expiryClock='connected',
                     transferable=False, droppable=True, pickup=True, bearer=False)
        card = items.issue_card({'id':'home','name':'Home','keycard':rules}, 'owner', 'a'*64, 1)
        bag = items._clean_player({})
        items._receive_card(bag, card)
        clock = bag['connectedClock']
        for session, now in [('a',100), ('b',105), ('b',120), ('a',125), ('a',125), ('b',129)]:
            items.connected_heartbeat(clock, session, now)
        self.assertEqual(clock['total'], 29)
        items.remove_card(bag, card)
        items.connected_heartbeat(clock, 'a', 86400)
        items.connected_heartbeat(clock, 'a', 86415)
        items._receive_card(bag, card)
        self.assertEqual(clock['total'], 44)
        self.assertEqual(card['connectedUntil'], 86400)
        self.assertTrue(items.card_allows(card, 'owner', door, 99999999, 86399))
        self.assertFalse(items.card_allows(card, 'owner', door, 99999999, 86400))
        self.assertFalse(items.card_allows(card, 'other', door, 99999999, 44))

    def test_connected_card_uses_server_time_across_drop_and_reconnect(self):
        door = 'apt-avenue-n-16'
        target = 'residence/' + door + '/0'
        content = catalog()
        item = content['items'][-1]
        item.update(kind='keycard', category='keycards', stack=1, consumable=None, animation='none',
                    keycard=dict(doors=[target], duration=30, expiryClock='connected',
                                 transferable=False, droppable=True, pickup=True, bearer=False))
        self.assertEqual(self.publish(content).status_code, 200)
        self.fund('owner', 1000)
        self.assertEqual(self.buy().status_code, 200)
        def heartbeat(now, session):
            with patch.object(items.time, 'time', return_value=now):
                return self.get('shop/state?gameMinute=9999&connectedSession='+session*16).json
        card = heartbeat(100, 'a')['keycards'][0]
        self.assertEqual(card['connectedRemaining'], 30)
        move = dict(card=card['id'], door=door)
        self.assertEqual(self.post('keycards/move', dict(move, action='drop', nonce=self.nonce())).status_code, 200)
        self.assertTrue(heartbeat(115, 'a')['connectedClockActive'])
        self.assertTrue(heartbeat(200000, 'b')['connectedClockActive'])
        pos = {'area':'street','quarter':'avenue','x':16,'z':-5}
        self.assertEqual(self.post('keycards/move', dict(move, action='pickup', position=pos, nonce=self.nonce())).status_code, 200)
        self.assertEqual(heartbeat(200010, 'b')['keycards'][0]['connectedRemaining'], 5)
        self.assertTrue(self.post('keycards/access', {'door':target}).json['allowed'])
        self.assertFalse(heartbeat(200015, 'b')['connectedClockActive'])
        self.assertFalse(self.post('keycards/access', {'door':target}).json['allowed'])

    def test_two_accounts_racing_to_pick_up_one_card(self):
        from concurrent.futures import ThreadPoolExecutor
        door = 'apt-avenue-n-16'
        card_id = 'e'*64
        self.db.data['vr_keycard_drops/'+card_id] = {'door':door,'card':{
            'id':card_id,'template':'test-card','name':'Test card','icon':'K','doors':[door],
            'issuedTo':items._tag('owner'),'pickup':True,'transferable':True,'bearer':True,'expires':0}}
        barrier = threading.Barrier(2)
        def collect(uid):
            barrier.wait(timeout=5)
            try:
                items.move_card(self.db, uid, {'card':card_id,'action':'pickup','door':door,'position':{'area':'street','quarter':'avenue','x':16,'z':-5},'nonce':'pickup-'+uid+'-123'})
                return True
            except items.DraftError as error:
                self.assertIn('unavailable', str(error))
                return False
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(collect, ['owner','outsider']))
        self.assertEqual(sorted(results), [False,True])
        self.assertEqual(sum(card_id in (items._player_ref(self.db,u).get().to_dict() or {}).get('cards',{})
                             for u in ['owner','outsider']),1)

    def test_draft_interior_keycard_needs_a_published_door_before_release(self):
        import void_runner_live_content as world
        c = catalog()
        item = next(i for i in c['items'] if i['id'] == 'ghost-circuit')
        door = 'apt-avenue-n-16'
        target = 'interior/'+door+'/draft-home-m1/home/flat.entry|hall.d0'
        item.update(kind='keycard', category='keycards', stack=1, consumable=None, animation='none',
                    keycard={'doors':[target], 'duration':0, 'transferable':False, 'droppable':False,
                             'bearer':False, 'pickup':False})
        self.assertNotEqual(self.publish(c).status_code, 200)
        loc = {'id':'home', 'door':door, 'modules':[{'id':'hall','type':'hall-luxury'},
               {'id':'flat','type':'apt-luxury','number':105}], 'entry':'hall.street',
               'links':[{'a':'hall.d0','b':'flat.entry'}]}
        self.db.data[world._state_ref(self.db).key] = {'live':1}
        self.db.data[world._version_ref(self.db,1).key] = {'content':{'trees':[
            {'missions':[{'id':'draft-home-m1','apartments':[loc]}]}]}}
        self.assertEqual(self.publish(c).status_code, 200)
        self.assertEqual(self.buy().status_code, 200)
        self.assertTrue(self.post('keycards/access', {'door':target}).json['allowed'])
        self.assertFalse(self.post('keycards/access', {'door':target.replace('hall.d0','hall.d1')}).json['allowed'])

    def test_reward_requires_saved_completion_and_stays_claimed_after_transfer(self):
        c = catalog()
        item = next(i for i in c['items'] if i['id'] == 'ghost-circuit')
        item.update(kind='keycard', category='keycards', stack=1, consumable=None, animation='none',
                    keycard={'doors': ['apt-avenue-n-16'], 'rewardMission': 'm001-awakening',
                             'duration': 0, 'transferable': True, 'droppable': True, 'pickup': True, 'bearer': True})
        self.assertEqual(self.publish(c).status_code, 200)
        self.fund('owner', 1000)
        self.fund('outsider', 1000)
        body = {'item': item['id']}
        self.assertEqual(self.get('shop/state').json['cardRewards'], [])
        self.assertEqual(self.post('keycards/reward', body).status_code, 409)
        campaign = self.db.data['vr_players/' + items._tag('owner')]
        campaign['save']['universe'] = {'missions': {'m001-awakening': {'completed': True}}}
        self.assertEqual(self.get('shop/state').json['cardRewards'][0]['id'], item['id'])
        claim = self.post('keycards/reward', body)
        self.assertEqual(claim.status_code, 200, claim.json)
        self.assertFalse(claim.json['duplicate'])
        self.assertEqual(self.get('shop/state').json['cardRewards'], [])
        move = {'action': 'transfer', 'card': claim.json['id'], 'recipient': 'outsider', 'nonce': self.nonce()}
        self.assertEqual(self.post('keycards/move', move).status_code, 200)
        self.assertTrue(self.post('keycards/reward', body).json['duplicate'])
        self.assertEqual(self.get('shop/state').json['keycards'], [])
        self.assertEqual(self.post('keycards/reward', body, 'outsider').status_code, 409)

    def test_player_housing_grants_only_its_doors_and_releases_the_physical_card(self):
        self.fund('owner', 1000)
        self.fund('second', 1000)
        reserved = {'unit': 'residence/apt-avenue-n-30/0', 'player': 'owner', 'revision': 0}
        self.assertEqual(self.post('developer/properties', reserved).status_code, 409)
        door = 'apt-avenue-n-16'
        unit = f'residence/{door}/0'
        self.assertEqual(self.post('developer/properties', {'unit': unit, 'player': 'owner', 'revision': 0}).status_code, 200)
        self.assertTrue(self.post('keycards/access', {'door': unit}).json['allowed'])
        self.assertFalse(self.post('keycards/access', {'door': unit[:-1]+'1'}).json['allowed'])
        self.assertEqual(self.post('developer/properties', {'unit': unit, 'player': 'second', 'revision': 1}).status_code, 409)
        self.assertEqual(self.post('developer/properties', {'unit': unit[:-1]+'1', 'player': 'second', 'revision': 1}).status_code, 200)
        self.assertEqual(self.post('developer/properties', {'unit': unit, 'player': None, 'revision': 1}).status_code, 409)
        self.assertEqual(self.post('developer/properties', {'unit': unit, 'player': None, 'revision': 2}).status_code, 200)
        self.assertFalse(self.post('keycards/access', {'door': unit}).json['allowed'])
        self.assertEqual(self.get('shop/state').json['keycards'], [])

    def test_market_inventory_and_tutorial_are_account_authoritative(self):
        self.fund('owner', 1000)
        first = self.buy('npc-patch', 'overclock', 2, 1000)
        self.assertEqual(first.status_code, 200, first.json)
        self.assertEqual(first.json['credits'], 780)
        bag = self.get('shop/state').json
        self.assertEqual(bag['owned']['overclock'], 2)
        self.assertEqual(bag['active'], [])
        self.assertTrue(bag['needsInventoryTutorial'])
        self.assertTrue(self.post('shop/inventory-tutorial', {}).json['show'])
        self.assertFalse(self.post('shop/inventory-tutorial', {}).json['show'])
        nonce = self.nonce()
        body = {'item': 'overclock', 'nonce': nonce}
        self.assertEqual(self.post('shop/use', body).json['definition']['reaction'], 'energy')
        self.assertTrue(self.post('shop/use', body).json['duplicate'])
        self.assertEqual(self.get('shop/state').json['owned']['overclock'], 1)
        self.assertFalse(self.get('shop/state').json['needsInventoryTutorial'])
        self.assertEqual(items.sale_condition({'rotationDay': 1}, {}, 345600), '')
        self.assertTrue(items.sale_condition({'rotationDay': 2}, {}, 345600))

    def test_high_quay_upgrades_old_catalogs_without_replacing_editor_stock(self):
        original = catalog()
        custom = copy.deepcopy(next(v for v in items.SEED['vendors'] if v['id'] == 'hq-night-optics'))
        custom['entries'][0]['price'] = 77
        original['vendors'].append(custom)
        upgraded = items._high_quay_defaults(original)
        self.assertEqual(items.problems(upgraded), [])
        self.assertEqual(len([v for v in upgraded['vendors'] if v['entity'].startswith('hq-')]), 4)
        self.assertIn(custom, upgraded['vendors'])
        self.assertEqual(items._high_quay_defaults(upgraded), upgraded)
        self.assertEqual(len(original['vendors']), 4)

    def test_seed_is_valid_and_matches_the_browser(self):
        self.assertEqual(items.problems(items.SEED), [])
        self.assertEqual(self.client.get(U + 'items/catalog').json['content']['items'][0]['id'], 'sprint-tonic')

    def test_every_effect_default_validates(self):
        for t, d in items.SPEC['effects'].items():
            e = {'id': 'x', 'type': t, 'intensity': .5, 'delay': 0, 'duration': 30, 'fadeIn': 2, 'fadeOut': 4, 'speed': 1, 'stacking': 'max', 'params': {k: p['def'] for k, p in d['params'].items()}}
            self.assertEqual(items.effect_problems(e, 't'), [], t)

    def test_only_the_administrator_can_edit_and_publish(self):
        for path, body in [('developer/items/draft', {'revision': 0, 'content': catalog()}), ('developer/items/publish', {'expected': 0}), ('developer/items/rollback', {'expected': 0, 'target': 1})]:
            for tok, status in [(None, 401), ('forged', 401), ('outsider', 403)]:
                h = {} if tok is None else self.h(tok)
                self.assertEqual(self.client.post(U + path, headers=h, json=body).status_code, status, path)
        self.assertEqual(self.client.get(U + 'developer/items', headers=self.h('outsider')).status_code, 403)
        self.assertEqual(self.db.data, {})

    def test_draft_persists_and_conflicts(self):
        c = catalog()
        self.assertEqual(self.post('developer/items/draft', {'revision': 0, 'content': c}).json['revision'], 1)
        self.assertEqual(self.get('developer/items').json['draft']['content']['items'][-1]['id'], 'ghost-circuit')
        self.assertEqual(self.post('developer/items/draft', {'revision': 0, 'content': c}).status_code, 409)
        self.assertEqual(self.client.get(U + 'items/catalog').json['version'], 0, 'a draft is never public')

    def test_invalid_catalogs_are_not_published(self):
        bad = catalog()
        bad['items'][-1]['consumable']['effects'][0]['intensity'] = 5
        bad['items'][-1]['consumable']['modifiers'][0]['amount'] = 9
        bad['items'].append({**bad['items'][-1], 'id': 'ghost-circuit'})
        bad['vendors'][-1]['entries'][0]['price'] = -3
        r = self.publish(bad)
        self.assertEqual(r.status_code, 422)
        self.assertEqual(self.client.get(U + 'items/catalog').json['version'], 0)
        for mutate in [lambda c: c['items'][-1]['consumable']['modifiers'].append({'stat': 'meleeEffectiveness', 'amount': .1, 'delay': 0, 'duration': 5}),
                       lambda c: c['items'][-1].update(name='<script>'), lambda c: c['vendors'][-1].update(entity='nowhere'),
                       lambda c: c['vendors'][-1]['entries'][0].update(stock=99), lambda c: c['items'][-1]['consumable']['effects'][0].update(fadeIn=40, fadeOut=40)]:
            c = catalog(); mutate(c)
            self.assertTrue(items.problems(c))

    def test_publish_makes_items_available_and_versions_are_immutable(self):
        r = self.publish()
        self.assertEqual(r.status_code, 200, r.json)
        self.assertEqual(r.json['version'], 1)
        cat = self.client.get(U + 'items/catalog').json
        self.assertEqual(cat['version'], 1)
        self.assertIn('ghost-circuit', [i['id'] for i in cat['content']['items']])
        self.assertEqual(self.post('developer/items/publish', {'expected': 0}).status_code, 409)
        self.assertEqual(self.get('developer/items/versions/1').json['content']['items'][-1]['id'], 'ghost-circuit')

    def test_published_ids_cannot_be_deleted_retyped_or_returned_to_draft(self):
        self.publish()
        d = self.get('developer/items').json['draft']
        for mutate in [lambda c: c['items'].pop(), lambda c: c['items'][-1].update(status='draft'), lambda c: c['items'][-1].update(kind='weapon')]:
            c = catalog(); mutate(c)
            self.assertEqual(self.post('developer/items/draft', {'revision': d['revision'], 'content': c}).status_code, 200); d['revision'] += 1
            self.assertEqual(self.post('developer/items/publish', {'expected': 1}).status_code, 422)
        c = catalog(); c['items'][-1]['status'] = 'retired'
        self.post('developer/items/draft', {'revision': d['revision'], 'content': c})
        self.assertEqual(self.post('developer/items/publish', {'expected': 1}).json['version'], 2)
        self.assertEqual(self.get('shop/vendor/kiosk-a').json['entries'], [], 'a retired item is no longer sold')

    def test_rollback_keeps_items_published_since(self):
        self.publish(items.SEED)
        d = self.get('developer/items').json['draft']
        self.post('developer/items/draft', {'revision': d['revision'], 'content': catalog()})
        self.assertEqual(self.post('developer/items/publish', {'expected': 1}).json['version'], 2)
        r = self.post('developer/items/rollback', {'expected': 2, 'target': 1})
        self.assertEqual(r.status_code, 200, r.json)
        content = self.client.get(U + 'items/catalog').json['content']
        self.assertEqual({i['id']: i['status'] for i in content['items']}['ghost-circuit'], 'retired')

    def test_vendors_show_their_own_price_and_stock(self):
        self.publish()
        k = {e['item']: e for e in self.get('shop/vendor/kiosk-a').json['entries']}['ghost-circuit']
        v = {e['item']: e for e in self.get('shop/vendor/vend-drinks').json['entries']}['ghost-circuit']
        self.assertEqual((k['price'], k['stock'], v['price'], v['stock']), (75, 2, 50, 9))
        self.assertEqual(self.get('shop/vendor/nowhere').status_code, 404)

    def test_high_quay_counters_sell_their_listed_goods(self):
        self.fund('owner', 500)
        balance = 500
        for vendor, item in [('hq-steam-ledger', 'hq-sesame-buns'), ('hq-orchard-grill', 'hq-pepper-skewers'),
                             ('hq-night-optics', 'hq-amber-lens'), ('hq-shift-supply', 'hardcase')]:
            menu = self.get('shop/vendor/' + vendor)
            self.assertEqual(menu.status_code, 200)
            entry = next(e for e in menu.json['entries'] if e['item'] == item)
            buy = self.buy(vendor=vendor, item=item, credits=balance)
            self.assertEqual(buy.status_code, 200)
            balance -= entry['price']
            self.assertEqual(buy.json['credits'], balance)
            self.assertEqual(buy.json['stock'], entry['stock'] - 1)

    def test_surface_food_stalls_charge_the_listed_price_and_record_stock(self):
        self.fund('owner', 1000)
        balance = 1000
        for quarter in ('port', 'oldtown', 'avenue', 'far-south', 'outskirts'):
            vendor = 'food-stand-' + quarter
            menu = self.get('shop/vendor/' + vendor)
            self.assertEqual(menu.status_code, 200)
            for entry in menu.json['entries']:
                order = self.buy(vendor=vendor, item=entry['item'], credits=balance)
                self.assertEqual(order.status_code, 200)
                balance -= entry['price']
                self.assertEqual(order.json['credits'], balance)
                self.assertEqual(order.json['stock'], entry['stock'] - 1)
        self.assertEqual(self.get('shop/state').json['owned'], {'street-supper': 5, 'sprint-tonic': 5})

    def test_purchase_checks_price_stock_carry_and_credits(self):
        self.publish()
        self.assertEqual(self.buy(credits=74).status_code, 402)
        self.fund('owner', 100)
        r = self.buy(credits=100)
        self.assertEqual((r.status_code, r.json['cost'], r.json['credits'], r.json['owned'], r.json['stock']), (200, 75, 25, 1, 1))
        self.assertEqual(self.buy(qty=2).status_code, 409, 'only one left')
        self.assertEqual(self.buy(qty=0).status_code, 400)
        self.assertEqual(self.buy(qty=-1).status_code, 400)
        self.assertEqual(self.buy(credits=-5).status_code, 400)
        self.assertEqual(self.buy(item='nothing').status_code, 404)
        self.fund('owner', 1000)  # The campaign earned more credits.
        self.assertEqual(self.buy(vendor='vend-drinks', qty=2).status_code, 200)
        self.assertEqual(self.buy(vendor='vend-drinks').status_code, 409, 'carry limit of 3')
        self.assertEqual(self.get('shop/state').json['owned'], {'ghost-circuit': 3})
        self.assertEqual(self.get('shop/vendor/vend-drinks').json['entries'][0]['stock'], 7)

    def test_saved_balance_and_receipt_control_debits(self):
        self.publish()
        self.fund('owner', 1)
        self.assertEqual(self.buy(credits=1000).status_code, 402)
        self.assertEqual(self.get('shop/state').json['owned'], {})
        self.fund('owner', 500)
        body = {'vendor': 'vend-drinks', 'item': 'ghost-circuit', 'qty': 1, 'credits': 500, 'nonce': 'stable-order-1', 'revision': 1}
        one, two = self.post('shop/purchase', body), self.post('shop/purchase', body)
        self.assertEqual((one.json['credits'], two.json['credits'], two.json['cost']), (450, 450, 0))
        self.assertEqual(self.post('shop/purchase', {**body, 'qty': 2}).status_code, 409)

    def test_seller_hours_and_reputation_are_enforced_at_checkout(self):
        c = catalog()
        c['vendors'][1]['rules'] = {'opens': 22, 'closes': 4, 'minRep': 3, 'color': '#0099cc'}
        self.assertEqual(self.publish(c).status_code, 200)
        self.fund('owner', 1000)
        self.assertEqual(self.buy().status_code, 409)
        campaign = self.db.data['vr_players/' + items._tag('owner')]['save']
        campaign['story'] = {'flags': {'gameMin': 60}}
        self.assertEqual(self.buy().status_code, 409)
        campaign['progression'] = {'reputation': {'civilian': 3}}
        self.assertEqual(self.buy().status_code, 200)

    def test_exclusive_service_and_resume(self):
        c = catalog()
        tour = copy.deepcopy(c['items'][0])
        tour.update(id='tour', name='District tour', kind='service', consumable=None, service={'participation': 'follow', 'completion': 'confirm', 'steps': [{'seconds': 3, 'point': 1, 'clip': 'idle', 'line': 'This way.'}]})
        c['items'].append(tour)
        c['vendors'].append({'id': 'npc-guide', 'entity': 'npc-guide', 'name': 'Guide', 'kind': 'npc', 'location': 'District', 'entries': [{'item':'tour','price':20,'stock':10,'maxStock':10,'available':True,'restock':{'mode':'none','every':0,'amount':0}}]})
        self.assertEqual(self.publish(c).status_code, 200)
        self.fund('a', 100); self.fund('b', 100)
        body = {'vendor':'npc-guide','item':'tour','qty':1,'credits':100,'nonce':'service-order-1'}
        with patch('firebase_admin.firestore.transactional', fixtures.transactional):
            a = items.purchase(self.db, 'a', body, now=1000)
            self.assertEqual(a['service']['npc'], 'guide')
            self.assertEqual(items.purchase(self.db, 'a', body, now=1001)['cost'], 0)
            with self.assertRaises(items.DraftError): items.purchase(self.db, 'b', {**body,'nonce':'service-order-2'}, now=1001)
            with self.assertRaises(items.DraftError): items.finish_service(self.db, 'a', {'nonce':body['nonce']}, now=1002)
            self.assertEqual(items.player_state(self.db,'a',now=1004)['owned'], {})
            self.assertTrue(items.finish_service(self.db, 'a', {'nonce':body['nonce']}, now=1005)['finished'])
            self.assertEqual(items.purchase(self.db, 'b', {**body,'nonce':'service-order-2'}, now=1006)['cost'], 20)

    def test_forged_prices_and_extra_fields_are_refused(self):
        self.publish()
        r = self.post('shop/purchase', {'vendor': 'kiosk-a', 'item': 'ghost-circuit', 'qty': 1, 'credits': 1000, 'price': 1, 'nonce': self.nonce()})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.post('shop/purchase', {'vendor': 'kiosk-a', 'item': 'ghost-circuit', 'qty': 1, 'credits': 1000, 'nonce': 'x'}).status_code, 400)

    def test_a_repeated_request_is_not_charged_twice(self):
        self.publish()
        body = {'vendor': 'vend-drinks', 'item': 'ghost-circuit', 'qty': 1, 'credits': 500, 'nonce': 'same-nonce-1'}
        self.fund('owner', 500)
        a, b = self.post('shop/purchase', body), self.post('shop/purchase', body)
        self.assertEqual((a.json['cost'], b.json['cost'], b.json['duplicate']), (50, 0, True))
        self.assertEqual(self.get('shop/state').json['owned']['ghost-circuit'], 1)

    def test_restock_and_never_negative_stock(self):
        self.publish()
        entry = items.SEED and catalog()['vendors'][1]['entries'][0]
        r = items.restocked(entry, {'remaining': 0, 'at': 100, 'base': 2}, 100 + 185)
        self.assertEqual(r['remaining'], 3)
        r = items.restocked(entry, {'remaining': 4, 'at': 100, 'base': 2}, 100 + 6000)
        self.assertEqual(r['remaining'], 5)
        self.assertEqual(items.restocked(entry, {'remaining': 1, 'at': 0, 'base': 7}, 5)['remaining'], 2, 'a changed stock setting resets the count')

    def test_concurrent_buyers_cannot_oversell(self):
        self.publish()
        results = []

        for i in range(5):
            self.fund('u%d' % i, 500)
        def go(i):
            try:
                results.append(items.purchase(self.db, 'u%d' % i, {'vendor': 'kiosk-a', 'item': 'ghost-circuit', 'qty': 1, 'credits': 500, 'nonce': 'nonce-race-%d' % i})['cost'])
            except Exception as e:
                results.append(e.status)
        with patch('firebase_admin.firestore.transactional', fixtures.transactional):
            ts = [threading.Thread(target=go, args=(i,)) for i in range(5)]
            [t.start() for t in ts]; [t.join() for t in ts]
        self.assertEqual(sorted(results), [75, 75, 409, 409, 409])

    def test_use_consumes_one_and_returns_the_servers_definition(self):
        self.publish()
        self.buy(vendor='vend-drinks', qty=2)
        r = self.post('shop/use', {'item': 'ghost-circuit', 'nonce': self.nonce(), 'amount': 99})
        self.assertEqual(r.status_code, 400, 'a client cannot send effect amounts')
        r = self.post('shop/use', {'item': 'ghost-circuit', 'nonce': self.nonce()})
        self.assertEqual(r.status_code, 200, r.json)
        self.assertEqual(r.json['owned'], 1)
        self.assertEqual(r.json['definition']['modifiers'][0]['amount'], .2)
        self.assertEqual(self.post('shop/use', {'item': 'ghost-circuit', 'nonce': self.nonce()}).status_code, 409, 'cooldown')
        st = self.get('shop/state').json
        self.assertEqual(st['modifiers'], {'walkSpeed': .2})
        self.assertEqual(self.post('shop/use', {'item': 'sprint-tonic', 'nonce': self.nonce()}).status_code, 409, 'none owned')
        self.assertEqual(self.post('shop/use', {'item': 'nothing', 'nonce': self.nonce()}).status_code, 404)

    def test_repeat_policies_caps_idempotency_and_old_active_data(self):
        for mode in ['none','refresh','extend','intensify','independent','replace']:
            with self.subTest(mode=mode):
                cat=catalog()
                item=cat['items'][-1]
                item['cooldown']=0
                spec=item['consumable']
                spec.update(repeat=mode,maxStacks=2,maxSeconds=140,group='tonic')
                spec['modifiers']=[dict(stat='healthRecovery',amount=.05,delay=0,duration=60,fadeIn=10,fadeOut=5)]
                spec['effects']=[]
                ref=items._player_ref(self.db, 'owner')
                self.db.data[ref.key]={'owned':{item['id']:5}, 'active':[]}
                if mode=='replace':
                    self.db.data[ref.key]['active']=[{'item':'sprint-tonic','group':'tonic','at':999}]
                def use(n,t):
                    return items.use_item(self.db,'owner',{'item':item['id'],'nonce':mode+'-ticket-'+str(n)},now=t)
                with patch.object(items,'live',return_value={'version':1,'content':cat}):
                    use(1,1000)
                    if mode=='none':
                        with self.assertRaises(items.DraftError):use(2,1010)
                        self.assertEqual(self.db.data[ref.key]['owned'][item['id']],4)
                        continue
                    use(2,1010)
                    self.assertTrue(use(2,1012)['duplicate'])
                    view=items.player_state(self.db,'owner',now=1015)
                    self.assertEqual(view['owned'][item['id']],3)
                    self.assertEqual(len(view['active']),2 if mode=='independent' else 1)
                    if mode=='extend':self.assertEqual(view['active'][0]['until'],1120)
                    if mode=='intensify':
                        self.assertEqual(view['active'][0]['gain'],2)
                        with self.assertRaises(items.DraftError):use(3,1016)
                    if mode=='independent':
                        with self.assertRaises(items.DraftError):use(3,1016)
                    self.assertGreater(view['modifiers']['healthRecovery'],0)
                    self.assertEqual(items.player_state(self.db,'owner',now=1300)['active'],[])

    def test_kiosk_placements_validate_even_if_other_slots_use_the_fallback(self):
        cat=copy.deepcopy(items.SEED)
        kiosk=next(v for v in cat['vendors'] if v['entity']=='kiosk-entrance')
        kiosk['rules']={'slot':'shop-center','model':'assets/models/district-interior/district_arcade_change_1m.glb','screen':'#bad123'}
        self.assertEqual(items.problems(cat),[])
        kiosk['rules']['slot']='kiosk-far-1'
        self.assertIn('Two kiosks occupy the same bay',items.problems(cat))
        kiosk['rules'].update(slot='shop-left',screen='invalid')
        self.assertIn('Choose a valid kiosk screen color',items.problems(cat))

    def test_modifiers_follow_delays_and_expire(self):
        a = [{'item': 'x', 'startedAt': 1000, 'definition': catalog()['items'][-1]['consumable'] and {'modifiers': catalog()['items'][-1]['consumable']['modifiers'], 'effects': []}}]
        self.assertEqual(items.modifiers_now(a, 1010), {'walkSpeed': .2})
        self.assertEqual(items.modifiers_now(a, 1100), {'walkSpeed': -.1})
        self.assertEqual(items.modifiers_now(a, 1121), {})
        two = a + [{**a[0], 'item': 'y'}]
        self.assertEqual(items.modifiers_now(two, 1010), {'walkSpeed': .4}, 'stacks, then clamps to the schema range')
        three = two + [{**a[0], 'item': 'z'}]
        self.assertEqual(items.modifiers_now(three, 1010), {'walkSpeed': .5})

    def test_existing_save_and_other_data_untouched(self):
        self.publish()
        self.buy()
        key = 'vr_players/' + items._tag('owner')
        self.assertEqual(self.db.data[key]['save'], {'credits': 925, 'location': 'earth'})
        self.assertEqual(self.db.data[key]['handle'], 'unchanged')
        self.assertTrue(all(k == key or k.startswith(('vr_items_', 'vr_shop_players/')) for k in self.db.data))

    def test_players_without_the_service_get_the_seed(self):
        with patch.dict(os.environ, {'VOID_ACCOUNTS_ENABLED': 'false'}):
            self.assertEqual(self.client.get(U + 'items/catalog').json['version'], 0)


if __name__ == '__main__':
    unittest.main()
