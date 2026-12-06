"""Exercise payment trust boundaries using real Flask/Stripe parsing and fake cloud storage."""
import copy
import hashlib
import hmac
import json
import os
import time
import unittest
from types import SimpleNamespace
from unittest.mock import patch
from flask import Flask
import stripe
import void_runner_api as vr


class Snapshot:
    def __init__(self, ref):
        self.reference = ref
        self.data = copy.deepcopy(ref.db.data.get(ref.key))
        self.exists = ref.key in ref.db.data
        self.update_time = ref.db.versions.get(ref.key, 0)
    def to_dict(self): return copy.deepcopy(self.data)


class Ref:
    def __init__(self, db, key): self.db, self.key = db, key
    def get(self, **kwargs): return Snapshot(self)
    def set(self, data, merge=False):
        self.db.data[self.key] = {**(self.db.data.get(self.key, {}) if merge else {}), **copy.deepcopy(data)}
        self.db.versions[self.key] = self.db.versions.get(self.key, 0) + 1
    def create(self, data):
        from google.api_core.exceptions import Conflict
        if self.key in self.db.data: raise Conflict('already exists')
        self.set(data)
    def update(self, data, option=None):
        from google.api_core.exceptions import FailedPrecondition, NotFound
        if option is not None:
            if self.key not in self.db.data: raise NotFound('missing')
            if self.db.versions.get(self.key, 0) != option: raise FailedPrecondition('stale snapshot')
        self.set(data, True)
    def delete(self):
        self.db.data.pop(self.key, None)
        self.db.versions[self.key] = self.db.versions.get(self.key, 0) + 1
    def collection(self, name): return Collection(self.db, self.key+'/'+name)


class Collection:
    def __init__(self, db, key): self.db, self.key = db, key
    def document(self, key): return Ref(self.db, self.key+'/'+key)
    def where(self, filter):
        return SimpleNamespace(stream=lambda: [Snapshot(Ref(self.db,k)) for k,v in self.db.data.items() if k.startswith(self.key+'/') and v.get(filter.field_path) == filter.value])


class DB:
    def __init__(self): self.data = {}; self.versions = {}
    def write_option(self, *, last_update_time): return last_update_time
    def collection(self, key): return Collection(self, key)
    def transaction(self): return SimpleNamespace(set=lambda ref,data,**kw:ref.set(data,**kw))


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.db=DB();self.auth=SimpleNamespace(verify_id_token=lambda token,**kw:{'uid':token} if token=='pilot' else (_ for _ in ()).throw(ValueError()))
        self.app=Flask(__name__);self.app.register_blueprint(vr.api);self.client=self.app.test_client()
        self.services=patch.object(vr,'services',return_value=(self.db,self.auth,None));self.services.start()
        self.tx=patch('firebase_admin.firestore.transactional',lambda f:f);self.tx.start()
        self.header={'Authorization':'Bearer pilot'}
        self.session={'id':'cs_test_example','metadata':{'attempt':'abc'},'client_reference_id':'pilot','payment_status':'paid','amount_total':499,'currency':'usd','livemode':False,'line_items':{'data':[{'quantity':1,'price':{'id':'price_example'}}]},'payment_intent':{'id':'pi_example','latest_charge':{'amount_refunded':0,'disputed':False}}}
        self.stripe=SimpleNamespace(checkout=SimpleNamespace(Session=SimpleNamespace(retrieve=lambda *a,**k:copy.deepcopy(self.session))))
        self.db.collection('vr_checkouts').document('abc').set({'uid':'pilot','price':'price_example','item':'wraith','amount':499,'currency':'usd','live':False})
    def tearDown(self): self.services.stop();self.tx.stop()
    def test_admin_warflying_dialogue_progress_is_account_scoped_and_monotonic(self):
        route = '/api/void-runner/account/admin-warflying'
        self.assertEqual(self.client.post(route, json={'stage': 1}).status_code, 401)
        for value in [True, 0, 4]:
            self.assertEqual(self.client.post(route, headers=self.header, json={'stage': value}).status_code, 400)
        for stage, expected, notify in [(1, 1, False), (2, 2, True), (2, 2, False), (3, 3, False), (1, 3, False)]:
            response = self.client.post(route, headers=self.header, json={'stage': stage})
            self.assertEqual(response.get_json(), {'stage': expected, 'notify': notify})
        account = self.client.get('/api/void-runner/account', headers=self.header).get_json()
        self.assertEqual(account['adminWarFlyingStage'], 3)
        self.assertEqual(account['revision'], 0)
        self.assertIsNone(account['save'])
    def test_companion_voice_requires_developer_and_uses_v4(self):
        route='/api/void-runner/developer/companion-voice'
        body={'voiceId':'abcdefghij1234567890','text':'[excited] Hello!'}
        with patch.dict(os.environ, {'VOID_ADMIN_UIDS':'other','ELEVENLABS_API_KEY':'test-key'}):
            self.assertEqual(self.client.post(route,json=body).status_code,401)
            self.assertEqual(self.client.post(route,headers=self.header,json=body).status_code,403)
        with patch.dict(os.environ, {'VOID_ADMIN_UIDS':'pilot','ELEVENLABS_API_KEY':''}):
            self.assertEqual(self.client.post(route,headers=self.header,json=body).status_code,503)
            self.assertEqual(self.client.post(route,headers=self.header,json={**body,'voiceId':'../bad'}).status_code,400)
        with patch.dict(os.environ, {'VOID_ADMIN_UIDS':'pilot','ELEVENLABS_API_KEY':'test-key'}), patch('urllib.request.urlopen') as fetch:
            response=fetch.return_value.__enter__.return_value
            response.read.return_value=b'ID3'
            response.headers.get_content_type.return_value='audio/mpeg'
            result=self.client.post(route,headers=self.header,json=body)
            self.assertEqual(result.status_code,200)
            self.assertEqual(result.json['audio'],'SUQz')
            req=fetch.call_args.args[0]
            self.assertEqual(json.loads(req.data),{'text':body['text'],'model_id':'eleven_v4'})
            self.assertNotIn('test-key',result.get_data(as_text=True))

    def test_closed_store_is_an_ordinary_answer_not_a_server_fault(self):
        # Live-site audit, 3 Dec 2026: the menu asks for the catalogue on every load; with sales not configured that was a 503 each time.
        with patch.dict(os.environ, {'STRIPE_SECRET_KEY':''}):
            response=self.client.get('/api/void-runner/catalog')
            self.assertEqual(response.status_code,200)
            self.assertEqual(response.json,{'products':[],'testMode':False,'open':False})
    def test_missing_and_invalid_login_rejected(self):
        self.assertEqual(self.client.get('/api/void-runner/account').status_code,401)
        self.assertEqual(self.client.get('/api/void-runner/account',headers={'Authorization':'Bearer forged'}).status_code,401)
    def test_character_is_account_bound_and_create_once(self):
        route='/api/void-runner/character'
        self.assertEqual(self.client.get(route).status_code,401)
        self.assertIsNone(self.client.get(route,headers=self.header).json['character'])
        vr.player_ref(self.db,'pilot').set({'save':{'sentinel':'existing campaign'},'revision':7},merge=True)
        for appearance in [{'gender':'female','model':'district-smuggler'}, {'gender':'male','model':'district-smuggler','admin':True}]:
            self.assertEqual(self.client.post(route,headers=self.header,json=appearance).status_code,400)
        self.assertEqual(self.client.post(route,headers=self.header,json={'gender':'male','model':'admin'}).status_code,400)
        response=self.client.post(route,headers=self.header,json={'gender':'female','model':'district-resident'})
        self.assertEqual(response.status_code,201)
        self.assertEqual(self.client.post(route,headers=self.header,json={'gender':'male','model':'district-smuggler'}).status_code,409)
        self.assertEqual(self.client.get(route,headers=self.header).json['character']['model'],'district-resident')
        self.assertEqual(self.client.get('/api/void-runner/account',headers=self.header).json['character']['model'],'district-resident')
        self.assertEqual(vr.player_ref(self.db,'pilot').get().to_dict()['save'],{'sentinel':'existing campaign'})
        self.assertEqual(vr.player_ref(self.db,'pilot').get().to_dict()['revision'],7)
    def test_appearance_endpoint_is_off_by_default_and_isolated(self):
        route='/api/void-runner/character/appearance';look={'v':1,'base':'female','look':'ncz-neon','hair':'ponytail01','hairColor':'cyan','clothingColor':None,'accessories':['collar']}
        with patch.dict(os.environ,{},clear=False):
            os.environ.pop('VOID_APPEARANCE_ENABLED',None)
            self.assertEqual(self.client.post(route,headers=self.header,json=look).status_code,404,'off unless the owner turns it on')
        with patch.dict(os.environ,{'VOID_APPEARANCE_ENABLED':'true'}):
            self.assertEqual(self.client.post(route,json=look).status_code,401)
            self.assertEqual(self.client.post(route,headers=self.header,json=look).status_code,409,'a character must exist first')
            vr.player_ref(self.db,'pilot').set({'character':{'gender':'female','model':'district-resident'},'save':{'sentinel':'campaign'},'revision':3,'credits':99},merge=True)
            self.assertEqual(self.client.post(route,headers=self.header,json={**look,'look':'../../x'}).status_code,400)
            self.assertEqual(self.client.post(route,headers=self.header,json={**look,'path':'x.glb'}).status_code,400)
            r=self.client.post(route,headers=self.header,json=look);self.assertEqual(r.status_code,200);self.assertEqual(r.json['appearance']['hair'],'ponytail01')
            saved=vr.player_ref(self.db,'pilot').get().to_dict()
            self.assertEqual(saved['appearance'],look);self.assertEqual(saved['save'],{'sentinel':'campaign'});self.assertEqual(saved['revision'],3);self.assertEqual(saved['credits'],99);self.assertEqual(saved['character']['model'],'district-resident')
            self.assertEqual(self.client.get('/api/void-runner/character',headers=self.header).json['appearance']['look'],'ncz-neon')
            self.assertEqual(self.client.get('/api/void-runner/account',headers=self.header).json['appearance']['look'],'ncz-neon')
            # another account's record is never touched (the uid comes from the verified token, never from the body)
            self.assertIsNone(vr.player_ref(self.db,'other').get().to_dict())
    def test_character_contention_never_returns_a_server_error(self):
        route='/api/void-runner/character'
        from google.api_core.exceptions import Conflict
        with patch.object(Ref, 'create', side_effect=Conflict('contention')) as create:
            self.assertEqual(self.client.post(route,headers=self.header,json={'gender':'male','model':'district-smuggler'}).status_code,503)
            self.assertEqual(create.call_count, 5)
        vr.player_ref(self.db,'pilot').set({'character':{'gender':'female','model':'district-resident'}},merge=True)
        self.assertEqual(self.client.post(route,headers=self.header,json={'gender':'male','model':'district-smuggler'}).status_code,409)   # another request won
    def test_character_claim_retries_after_concurrent_save(self):
        route='/api/void-runner/character'
        ref=vr.player_ref(self.db,'pilot')
        ref.set({'save':{'sentinel':'old'},'revision':7,'credits':23})
        original=Ref.update
        calls=[]
        def concurrent_save(target, data, option=None):
            calls.append(option)
            if len(calls)==1:
                target.set({'save':{'sentinel':'new'},'revision':8}, merge=True)
            return original(target, data, option=option)
        with patch.object(Ref,'update',concurrent_save):
            result=self.client.post(route,headers=self.header,json={'gender':'male','model':'district-smuggler'})
        self.assertEqual(result.status_code,201)
        self.assertEqual(len(calls),2)
        self.assertEqual(ref.get().to_dict(),{'save':{'sentinel':'new'},'revision':8,'credits':23,'character':result.json['character']})

    def test_character_claim_never_overwrites_race_winner(self):
        route='/api/void-runner/character'
        winner={'gender':'female','model':'district-resident','createdAt':123}
        original=Ref.create
        def concurrent_create(target, data):
            target.set({'character':winner,'revision':7})
            return original(target, data)
        with patch.object(Ref,'create',concurrent_create):
            response=self.client.post(route,headers=self.header,json={'gender':'male','model':'district-smuggler'})
        self.assertEqual(response.status_code,409)
        self.assertEqual(vr.player_ref(self.db,'pilot').get().to_dict(),{'character':winner,'revision':7})

    def test_admin_character_uses_same_single_slot(self):
        with patch.dict(os.environ, {'VOID_ADMIN_UIDS':'pilot'}):
            route='/api/void-runner/character'
            self.assertEqual(self.client.post(route,headers=self.header,json={'gender':'male','model':'admin'}).status_code,201)
            self.assertEqual(self.client.post(route,headers=self.header,json={'gender':'female','model':'district-resident'}).status_code,409)
    def test_developer_endpoints_fail_closed(self):
        for method in [self.client.get, self.client.post]:
            self.assertEqual(method('/api/void-runner/developer/balance').status_code,401)
            self.assertEqual(method('/api/void-runner/developer/balance',headers={'Authorization':'Bearer forged'}).status_code,401)
            with patch.dict(os.environ, {'VOID_ADMIN_UIDS': ''}):
                self.assertEqual(method('/api/void-runner/developer/balance',headers=self.header).status_code,403)
        self.assertNotIn('vr_config/combat',self.db.data)
    def test_equipment_profiles_round_trip_and_legacy_balance_writer(self):
        route = '/api/void-runner/developer/balance'
        with patch.dict(os.environ, {'VOID_ADMIN_UIDS': 'pilot', 'VOID_ACCOUNTS_ENABLED': 'true'}):
            values = self.client.get(route, headers=self.header).json['values']
            saved = {'aegis': {'rechargeCurve': {'mode': 'smooth', 'points': [[0, .4], [1, 1]]}}}
            payload = {'values': values, 'revision': 0, 'profiles': saved, 'preset': 'CUSTOM'}
            self.assertEqual(self.client.post(route, headers=self.header, json=payload).json['profiles'], saved)
            payload['revision'] = 1
            for bad in [{'aegis': {'absorption': True}}, {'pulse': {'impactSound': 'laser'}}, {'m2': {'splashCurve': []}}]:
                self.assertEqual(self.client.post(route, headers=self.header, json={**payload, 'profiles': bad}).status_code, 400)
            del payload['profiles']
            self.assertEqual(self.client.post(route, headers=self.header, json=payload).json['profiles'], saved)
            self.assertEqual(self.client.get('/api/void-runner/balance').json['profiles'], saved)

    def test_admin_balance_validation_conflict_and_isolation(self):
        with patch.dict(os.environ, {'VOID_ADMIN_UIDS': 'other, pilot'}):
            original=self.client.get('/api/void-runner/developer/balance',headers=self.header).json
            values={**original['values'],'enemyHull':8}
            payload={'values':values,'revision':0,'preset':'CUSTOM'}
            self.assertEqual(self.client.post('/api/void-runner/developer/balance',headers=self.header,json=payload).status_code,200)
            self.assertEqual(self.client.post('/api/void-runner/developer/balance',headers=self.header,json=payload).status_code,409)
            self.assertEqual(self.db.data['vr_config/combat']['updatedBy'],'pilot')
            for invalid in [True,-1,1000000,'10',float('inf')]:
                payload['values']={**values,'enemyHull':invalid};payload['revision']=1
                self.assertEqual(self.client.post('/api/void-runner/developer/balance',headers=self.header,json=payload).status_code,400)
            payload['values']={**values,'admin':True}
            self.assertEqual(self.client.post('/api/void-runner/developer/balance',headers=self.header,json=payload).status_code,400)
            self.assertEqual(self.db.data['vr_config/combat']['revision'],1)
            self.assertEqual(self.client.get('/api/void-runner/account',headers=self.header).json['owned'],[])
            self.assertIsNone(self.client.get('/api/void-runner/account',headers=self.header).json['save'])
    def test_repeated_fulfillment_grants_only_one_item(self):
        for _ in range(3): self.assertEqual(vr.fulfill(self.db,self.stripe,'cs_test_example','pilot'),'paid')
        self.assertEqual(vr.inventory(self.db,'pilot'),['wraith'])
        self.assertEqual(len([k for k in self.db.data if k.startswith('vr_orders/')]),1)
        self.assertEqual(vr.inventory(self.db,'other'),[])
    def test_other_account_cannot_claim_order(self):
        with self.assertRaises(vr.ApiError): vr.fulfill(self.db,self.stripe,'cs_test_example','other')
        self.assertEqual(vr.inventory(self.db,'other'),[])
    def test_unpaid_wrong_price_amount_or_mode_never_grants(self):
        self.session['payment_status']='unpaid';self.assertEqual(vr.fulfill(self.db,self.stripe,'cs_test_example'),'pending')
        self.session['payment_status']='paid'
        for key,value in [('amount_total',1),('currency','eur'),('livemode',True)]:
            old=self.session[key];self.session[key]=value
            with self.assertRaises(vr.ApiError):vr.fulfill(self.db,self.stripe,'cs_test_example')
            self.session[key]=old
        self.session['line_items']['data'][0]['price']['id']='price_fake'
        with self.assertRaises(vr.ApiError):vr.fulfill(self.db,self.stripe,'cs_test_example')
        self.assertEqual(vr.inventory(self.db,'pilot'),[])
    def test_refund_before_or_after_completion_cannot_be_regranted(self):
        vr.revoke_payment(self.db,'pi_example')
        self.assertEqual(vr.fulfill(self.db,self.stripe,'cs_test_example'),'revoked')
        self.assertEqual(vr.inventory(self.db,'pilot'),[])
        self.db.data.pop('vr_payment_blocks/pi_example')
        self.assertEqual(vr.fulfill(self.db,self.stripe,'cs_test_example'),'revoked')
    def test_partial_refund_revokes_and_duplicate_purchase_is_rejected(self):
        vr.fulfill(self.db,self.stripe,'cs_test_example')
        self.assertEqual(self.client.post('/api/void-runner/checkout',json={'item':'wraith'},headers=self.header).status_code,409)
        self.session['payment_intent']['latest_charge']['amount_refunded']=100
        self.assertEqual(vr.fulfill(self.db,self.stripe,'cs_test_example'),'revoked')
    def test_two_sessions_finishing_quay_freight_keep_one_payout(self):
        mid = 'm014-two-deliveries'
        record = {'acquired': True, 'completed': False, 'objectives': {'nia': True, 'collect': True, 'loam': True}}
        state = {'version': 2, 'location': 'low-quay', 'quest': 'open', 'credits': 300,
                 'story': {'flags': {'campaignEpoch': 1}}, 'universe': {'missions': {mid: record}},
                 'upgrades': {'guns': 0, 'armor': 0, 'engines': 0}, 'completed': 0, 'cleared': [], 'loadout': {}, 'contract': None}
        def post(client, revision, save):
            return client.post('/api/void-runner/save', json={'revision': revision, 'save': save}, headers=self.header)
        self.assertEqual(post(self.client, 0, state).status_code, 200)
        second = self.app.test_client()
        a, b = (client.get('/api/void-runner/account', headers=self.header).json['save'] for client in (self.client, second))
        for copy_of_save in (a, b):
            mission = copy_of_save['universe']['missions'][mid]
            mission['objectives']['electronics'] = mission['completed'] = True
            copy_of_save['credits'] += 850
        self.assertEqual(post(self.client, 1, a).status_code, 200)
        self.assertEqual(post(second, 1, b).status_code, 409)
        restored = second.get('/api/void-runner/account', headers=self.header).json['save']
        self.assertTrue(restored['universe']['missions'][mid]['completed'])
        self.assertEqual(restored['credits'], 1150)

    def test_save_conflict_and_ownership_fields(self):
        state={'story':{'flags':{'campaignEpoch':1}},'version':2,'quest':'open','location':'meridian','credits':100,'reputation':5,'completed':2,'upgrades':{'guns':1,'armor':0,'engines':0},'cleared':[],'contract':None,'loadout':{'weapon':'wraith','shield':None,'utility':None},'owned':['wraith']}
        response=self.client.post('/api/void-runner/save',json={'save':state,'revision':0},headers=self.header)
        self.assertEqual(response.status_code,200)
        self.assertEqual(self.client.post('/api/void-runner/save',json={'save':state,'revision':0},headers=self.header).status_code,409)
        account=self.client.get('/api/void-runner/account',headers=self.header).json
        self.assertNotIn('owned',account['save']);self.assertEqual(account['owned'],[])
        state['credits']=True
        self.assertEqual(self.client.post('/api/void-runner/save',json={'save':state,'revision':1},headers=self.header).status_code,400)
    def test_cloud_save_from_before_the_reset_is_hidden_and_refused_but_never_touched(self):
        import hashlib
        legacy={'version':2,'quest':'open','location':'meridian','credits':777,'reputation':5,'completed':3,'upgrades':{'guns':1,'armor':0,'engines':0},'cleared':[],'contract':None,'loadout':{'weapon':None,'shield':None,'utility':None}}
        ref=self.db.collection('vr_players').document(hashlib.sha256(b'pilot').hexdigest());ref.set({'save':legacy,'revision':4,'savedAt':1750000000})
        account=self.client.get('/api/void-runner/account',headers=self.header).json
        self.assertIsNone(account['save']);self.assertTrue(account['retired']);self.assertIsNone(account['savedAt']);self.assertEqual(account['revision'],4)
        refused=self.client.post('/api/void-runner/save',json={'save':legacy,'revision':4},headers=self.header)
        self.assertEqual(refused.status_code,409)
        self.assertEqual(ref.get().to_dict(),{'save':legacy,'revision':4,'savedAt':1750000000},'the stored record is exactly as it was')
        current={'story':{'flags':{'campaignEpoch':1}},**legacy}
        ok=self.client.post('/api/void-runner/save',json={'save':current,'revision':4},headers=self.header);self.assertEqual(ok.status_code,200)
        again=self.client.get('/api/void-runner/account',headers=self.header).json;self.assertFalse(again['retired']);self.assertEqual(again['save']['credits'],777)
    def test_ship_progression_and_route_roundtrip_stays_separate_from_purchases(self):
        state={'story':{'flags':{'campaignEpoch':1}},'version':2,'quest':'open','location':'meridian','credits':500,'completed':2,'upgrades':{'guns':1,'armor':0,'engines':0},'cleared':[],'contract':'medicine','loadout':{'weapon':'pulse2','shield':'shield2','utility':None,'missile':'launcher'},'creditGear':['launcher'],'ownedShips':['starter','ship2'],'activeShip':'ship2','standardGear':['pulse1','shield1','pulse2','shield2'],'shipLoadouts':{'ship2':{'weapon':'pulse2','shield':'shield2','missile':'launcher'}},'combatRuns':2,'missileOfferSeen':True,'travel':{'origin':'meridian','destination':'kepler','mission':'medicine','progress':.42,'encounter':{'type':'combat','state':'active'}},'owned':['wraith']}
        clean=vr.clean_save(state)
        self.assertEqual(clean['activeShip'],'ship2')
        self.assertEqual(clean['shipLoadouts']['ship2']['missile'],'launcher')
        self.assertTrue(clean['missileUnlocked'])
        self.assertTrue(clean['missileOfferSeen'])
        self.assertEqual(clean['travel']['progress'],.42)
        self.assertNotIn('owned',clean)
        self.assertEqual(self.client.post('/api/void-runner/save',json={'save':state,'revision':0},headers=self.header).status_code,200)
        account=self.client.get('/api/void-runner/account',headers=self.header).json
        self.assertEqual(account['save'],clean)
        self.assertEqual(account['owned'],[])
        for patch in [{'ownedShips':['wraith']},{'standardGear':['aegis']},{'activeShip':'invalid'},{'combatRuns':True},{'travel':{**state['travel'],'progress':float('nan')}},{'shipLoadouts':{'ship2':{'missile':'wraith'}}}]:
            with self.assertRaises(vr.ApiError):
                vr.clean_save({**state,**patch})

    def test_credit_equipment_save_roundtrip_cannot_grant_paid_gear(self):
        state={'story':{'flags':{'campaignEpoch':1}},'version':2,'quest':'return','location':'kepler','credits':150,'reputation':2,'completed':1,'upgrades':{'guns':0,'armor':0,'engines':0,'shields':1},'cleared':[],'contract':None,'loadout':{'weapon':None,'shield':None,'utility':'scout'},'creditGear':['scout'],'loginOfferSeen':True}
        response=self.client.post('/api/void-runner/save',json={'save':state,'revision':0},headers=self.header)
        self.assertEqual(response.status_code,200)
        account=self.client.get('/api/void-runner/account',headers=self.header).json
        self.assertEqual(account['save'],vr.clean_save(state))
        self.assertEqual(account['save']['ownedShips'],['starter'])
        self.assertEqual(account['save']['activeShip'],'starter')
        self.assertEqual(account['save']['combatRuns'],1)
        self.assertNotIn('reputation',account['save'])
        self.assertNotIn('loginOfferSeen',account['save'])
        modern={k:v for k,v in state.items() if k!='reputation'}
        self.assertEqual(vr.clean_save(modern),account['save'])
        state['reputation']='ignored legacy value'
        self.assertEqual(vr.clean_save(state),account['save'])
        self.assertEqual(account['owned'],[])
        state['creditGear']=['sentinel']
        self.assertEqual(self.client.post('/api/void-runner/save',json={'save':state,'revision':1},headers=self.header).status_code,400)
    def test_actual_stripe_signature_verification(self):
        event={'id':'evt_test','type':'charge.refunded','data':{'object':{'payment_intent':'pi_example'}}}
        body=json.dumps(event);stamp=int(time.time());secret='whsec_test_fixture'
        signature=hmac.new(secret.encode(),f'{stamp}.{body}'.encode(),hashlib.sha256).hexdigest()
        with patch.object(vr,'payment_service',return_value=stripe),patch.dict(os.environ,{'STRIPE_WEBHOOK_SECRET':secret}):
            self.assertEqual(self.client.post('/api/void-runner/webhook',data=body,headers={'Stripe-Signature':'bad'},content_type='application/json').status_code,400)
            self.assertEqual(self.client.post('/api/void-runner/webhook',data=body,headers={'Stripe-Signature':f't={stamp},v1={signature}'},content_type='application/json').status_code,200)
            self.assertTrue(self.db.data['vr_payment_blocks/pi_example']['blocked'])
    def test_live_payments_require_explicit_enable(self):
        with patch.dict(os.environ,{'STRIPE_SECRET_KEY':'sk_live_fixture','VOID_ALLOW_LIVE_PAYMENTS':'false'}):
            with self.assertRaises(vr.ApiError):vr.payment_service()
    def test_test_purchases_do_not_become_live_equipment(self):
        vr.fulfill(self.db,self.stripe,'cs_test_example')
        with patch.dict(os.environ,{'STRIPE_SECRET_KEY':'sk_live_fixture'}):
            self.assertEqual(vr.inventory(self.db,'pilot'),[])
    def test_checkout_uses_server_price_and_reuses_pending_session(self):
        created=[]
        def create(**kwargs):
            created.append(kwargs)
            return {'id':'cs_pending','url':'https://checkout.stripe.com/c/pay/test'}
        self.stripe.Price=SimpleNamespace(retrieve=lambda pid:{'id':pid,'unit_amount':499,'currency':'usd','active':True,'livemode':False})
        self.stripe.checkout.Session.create=create
        self.stripe.checkout.Session.retrieve=lambda sid:{'id':sid,'status':'open','url':'https://checkout.stripe.com/c/pay/test'}
        with patch.object(vr,'payment_service',return_value=self.stripe),patch.dict(os.environ,{'STRIPE_SECRET_KEY':'sk_test_fixture','VOID_PRICE_WRAITH':'price_real'}):
            for _ in range(2):
                response=self.client.post('/api/void-runner/checkout',json={'item':'wraith','price':'price_fake','uid':'other','amount':1},headers=self.header)
                self.assertEqual(response.status_code,200)
        self.assertEqual(len(created),1)
        self.assertEqual(created[0]['client_reference_id'],'pilot')
        self.assertEqual(created[0]['line_items'],[{'price':'price_real','quantity':1}])


if __name__=='__main__': unittest.main()
