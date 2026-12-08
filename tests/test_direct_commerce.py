import copy
import hashlib
import hmac
import json
import os
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

import stripe
from flask import Flask
from google.api_core.exceptions import AlreadyExists

import commerce_api as shop
import commerce_admin as admin
import commerce_providers as provider


class Document:
    def __init__(self, id):
        self.id, self.value = id, None

    def get(self, **kwargs):
        return self

    def to_dict(self):
        return copy.deepcopy(self.value)

    def create(self, value):
        if self.value is not None:
            raise AlreadyExists('exists')
        self.value = copy.deepcopy(value)

    def update(self, values):
        self.value.update(copy.deepcopy(values))


class CommerceTest(unittest.TestCase):
    def setUp(self):
        app = Flask(__name__)
        app.register_blueprint(shop.api)
        self.client = app.test_client()
        self.docs = {}
        self.lock = threading.RLock()
        self.patch(os, 'environ', {**os.environ, 'COMMERCE_MODE':'test','COMMERCE_STRIPE_KEY':'sk_test_fixture',
                                  'COMMERCE_STRIPE_WEBHOOK_SECRET':'whsec_fixture','COMMERCE_PRIVATE_BUCKET':'fixture'})
        self.items = {p['id']:copy.deepcopy(p) for p in shop.SEED}
        for p in self.items.values():
            p['enabled'] = True  # Explicit fixture opt-in for deferred digital sales.
            if p['kind'] == 'digital':
                p['object'] = 'commerce-downloads/admin.apk'
            else:
                for i,v in enumerate(p['variants']):
                    v['syncId'] = i+22
        self.patch(shop, 'catalog', lambda:self.items)
        self.patch(shop, 'check_download', lambda name:None)
        self.patch(shop, 'collection', self.collection)
        self.patch(shop, 'transaction', self.transaction)
        self.patch(admin, 'transaction', self.transaction)
        self.patch(shop, 'rate', lambda *args:None)
        self.claims = {'uid':'buyer','email':'buyer@example.invalid','email_verified':True}
        self.patch(shop, 'user', lambda:self.claims)
        self.real_shipping = provider.shipping
        self.real_checkout = provider.checkout_session
        self.shipping = self.patch(provider, 'shipping', lambda lines, dest:
            {'id':'STANDARD','price':499,'name':'Standard'} if dest else {'id':None,'price':0})
        self.fake_session = stripe.checkout.Session.construct_from({'id':'cs_test_1','url':'https://checkout.stripe.com/test'},'test')
        self.checkout_call = self.patch(provider, 'checkout_session', return_value=self.fake_session)
        self.product = shop.SEED[0]
        self.digital = shop.SEED[-1]
        self.payload = {'attempt':'a'*32,'cart':[self.item(self.product),self.item(self.digital)],
                        'recipient':{'name':'Buyer','country_code':'US','state_code':'CA','zip':'95814','city':'Sacramento','address1':'1 Example St'}}

    def patch(self, target, name, *args, **kwargs):
        p = patch.object(target, name, *args, **kwargs)
        self.addCleanup(p.stop)
        return p.start()

    def collection(self, name):
        test = self
        class Collection:
            def document(self, id):
                return test.docs.setdefault((name,id),Document(id))
        return Collection()

    def transaction(self, ref, update):
        with self.lock:
            old = ref.to_dict() or {}
            values = update(old)
            if values:
                ref.value = {**old,**values}
            return ref.to_dict() or {}

    def item(self, p):
        return {'product':p['id'],'variant':p['variants'][0]['id'],'quantity':1}

    def start(self):
        response = self.client.post('/api/commerce/checkout',json=self.payload)
        self.assertEqual(response.status_code,200,response.get_json())
        return self.collection('orders').document(response.json['order'])

    def session(self,r):
        total = r['subtotal'] + r['shipping']['price'] + 100 - 50
        return {'id':'cs_test_1','mode':'payment','currency':'usd','livemode':False,'amount_total':total,
                'payment_status':'paid','shipping_cost':{'amount_subtotal':r['shipping']['price']},
                'amount_subtotal':r['subtotal'],'total_details':{'amount_tax':100,'amount_discount':50},
                'automatic_tax':{'status':'complete'},'payment_intent':{'id':'pi_1','status':'succeeded',
                'amount_received':total,'latest_charge':{'paid':True}}}

    def event(self, ref, kind='checkout.session.completed', signed=True):
        data = {'id':'evt_test','object':'event','type':kind,'livemode':False,
                'data':{'object':{'id':'cs_test_1','metadata':{'district_order':ref.id}}}}
        raw = json.dumps(data).encode()
        ts = str(int(time.time()))
        sig = hmac.new(b'whsec_fixture',ts.encode()+b'.'+raw,hashlib.sha256).hexdigest() if signed else 'bad'
        return self.client.post('/api/commerce/stripe',data=raw,content_type='application/json',
                                headers={'Stripe-Signature':'t='+ts+',v1='+sig})

    def test_all_catalog_variants_and_original_images(self):
        self.assertEqual(len(shop.SEED),7)
        self.assertEqual(sum(len(p['variants']) for p in shop.SEED),26)
        for p in shop.SEED:
            for image in p['images']:
                filename = Path(shop.__file__).parent / image['src'][1:]
                self.assertGreater(filename.stat().st_size,500)
            for v in p['variants']:
                item = dict(self.item(p),variant=v['id'])
                self.assertEqual(shop.lines_for([item],self.items)[0]['price'],v['price'])

    def test_blackbook_is_preserved_but_not_listed_for_sale(self):
        self.assertFalse(shop.SEED[-1]['enabled'])
        self.assertEqual(shop.SEED[-1]['id'], 'admin-blackbook')

    def test_reject_prices_forged_variants_quantities_and_duplicates(self):
        original = self.item(self.product)
        for items in [[{**original,'price':1}],[{**original,'variant':'no'}],[{**original,'quantity':False}],
                      [{**original,'quantity':11}],[original,original],[dict(self.item(self.digital),quantity=2)]]:
            with self.subTest(items=items), self.assertRaises(provider.CommerceError):
                shop.lines_for(items,self.items)
        self.items[self.product['id']]['enabled'] = False
        with self.assertRaises(provider.CommerceError):
            shop.lines_for([original], self.items)

    def test_checkout_retry_keeps_snapshot(self):
        ref = self.start()
        self.items[self.product['id']]['variants'][0]['price'] += 200
        self.assertEqual(self.start().value['subtotal'],3454)
        self.assertEqual(self.checkout_call.call_args.args[0],ref.id)
        self.payload['cart'][0]['quantity']=3
        self.assertEqual(self.client.post('/api/commerce/checkout',json=self.payload).status_code,409)

    def test_digital_only_and_invalid_destination(self):
        for country in ['ZZ','US']:
            bad = dict(self.payload['recipient'],country_code=country,state_code='')
            with self.assertRaises(provider.CommerceError):
                shop.recipient(bad)
        self.payload['cart']=[self.item(self.digital)]
        rec=self.start().value
        self.assertIsNone(rec['recipient'])
        self.assertEqual(rec['shipping']['price'],0)
        with patch.object(provider,'printful',side_effect=AssertionError('digital sent to Printful')):
            self.assertEqual(provider.manufacture('id',{**rec,'payment':'paid'})['fulfillment'],'complete')

    def test_signed_stripe_duplicate_and_failed_then_paid(self):
        ref=self.start()
        session=self.session(ref.value)
        session.update(client_reference_id=ref.id,metadata={'district_order':ref.id})
        self.patch(stripe.checkout.Session,'retrieve',return_value=session)
        self.assertEqual(self.event(ref,signed=False).status_code,400)
        self.assertEqual(self.event(ref,'payment_intent.payment_failed').status_code,204)
        self.assertEqual(ref.value['payment'],'failed')
        spy=self.patch(provider,'manufacture',wraps=provider.manufacture)
        with patch.object(provider,'printful',side_effect=AssertionError('test submitted to production')):
            for _ in range(2):
                self.assertEqual(self.event(ref).status_code,204)
        self.assertEqual(spy.call_count,1)
        self.assertEqual(ref.value['payment'],'paid')
        self.assertEqual(ref.value['fulfillment'],'simulated')

    def test_payment_tax_and_charge_verification(self):
        ref=self.start()
        session=self.session(ref.value)
        for changes in [{'currency':'eur'},{'amount_total':1},{'livemode':True},{'automatic_tax':{'status':'failed'}},
                        {'amount_subtotal':100},{'shipping_cost':{'amount_subtotal':0}}]:
            with self.subTest(changes=changes), self.assertRaises(provider.CommerceError):
                shop.verify_payment(ref.value,{**session,**changes})
        self.assertEqual(shop.verify_payment(ref.value,{**session,'payment_status':'unpaid'}),{})
        session['payment_intent']['latest_charge']['amount_refunded']=1
        self.assertEqual(shop.verify_payment(ref.value,session),{'payment':'reversed'})

    def test_fulfillment_failure_and_safe_retry(self):
        ref=self.start()
        with self.assertRaises(provider.CommerceError):
            provider.manufacture(ref.id,ref.value)
        ref.update({'payment':'paid'})
        with patch.object(provider,'manufacture',side_effect=provider.CommerceError('down')), self.assertRaises(provider.CommerceError):
            with Flask(__name__).app_context(): shop.fulfill(ref)
        self.assertEqual(ref.value['fulfillment'],'review')
        shop.fulfill(ref)
        self.assertEqual(ref.value['fulfillment'],'simulated')

    def test_signed_printful_and_draft_recovery_with_mock_provider(self):
        raw=b'{"type":"shipment_sent"}'
        key='11'*32
        os.environ['PRINTFUL_WEBHOOK_SECRET']=key
        sig=hmac.new(bytes.fromhex(key),raw,hashlib.sha256).hexdigest()
        provider.verify_printful(raw,{'X-PF-Webhook-Signature':sig})
        with self.assertRaises(provider.CommerceError):
            provider.verify_printful(raw+b' ',{'X-PF-Webhook-Signature':sig})
        ref=self.start()
        os.environ.update(COMMERCE_PRODUCTION='true',COMMERCE_MODE='live')
        order={**ref.value,'live':True,'payment':'paid'}
        draft={'id':55,'external_id':ref.id,'status':'draft'}
        confirmed={**draft,'status':'pending'}
        mock=self.patch(provider,'printful',side_effect=[None,draft,confirmed,confirmed])
        self.assertEqual(provider.manufacture(ref.id,order)['fulfillment'],'pending')
        self.assertEqual(provider.manufacture(ref.id,order)['printfulId'],55)
        self.assertEqual(mock.call_args_list[1].args[2]['items'],[{'sync_variant_id':22,'quantity':1}])
        self.assertEqual(len([c for c in mock.call_args_list if c.args[0]=='POST']),2)

    def test_download_rejects_other_customers_and_refunds(self):
        ref=self.start()
        for values in [{'uid':'other','payment':'paid'},{'uid':'buyer','payment':'refunded'}]:
            ref.update(values)
            self.assertEqual(self.client.get('/api/commerce/orders/'+ref.id+'/download/admin-blackbook').status_code,403)

    def test_feature_gate_and_admin_prices(self):
        os.environ.pop('COMMERCE_MODE')
        self.assertEqual(self.client.get('/api/commerce/catalog').status_code,404)
        p=copy.deepcopy(self.product)
        p.update(enabled=True,taxCode='txcd_99999999')
        self.assertEqual(admin.clean_product(p)['variants'][0]['price'],3055)
        p['variants'][0]['price']=-1
        with self.assertRaises(provider.CommerceError):admin.clean_product(p)

    def test_shipping_quote_uses_synced_catalog_ids_and_lowest_usd_rate(self):
        ref = self.start()
        rates = [{'id':'EXPRESS','currency':'USD','rate':'12.00','name':'Express'},
                 {'id':'STANDARD','currency':'USD','rate':'4.99','name':'Standard','minDeliveryDays':4,'maxDeliveryDays':7}]
        api = self.patch(provider,'printful',side_effect=[{'id':22,'variant_id':101,'synced':True,'availability_status':'active'},rates])
        result = self.real_shipping(ref.value['lines'],ref.value['recipient'])
        self.assertEqual(result,dict(id='STANDARD',price=499,name='Standard',minDays=4,maxDays=7))
        self.assertEqual(api.call_args_list[1].args[2]['items'],[{'variant_id':101,'quantity':1}])

    def test_out_of_stock_and_unmapped_fail_before_checkout(self):
        v = self.items[self.product['id']]['variants'][0]
        del v['syncId']
        self.assertEqual(self.client.post('/api/commerce/checkout',json=self.payload).status_code,409)
        self.checkout_call.assert_not_called()
        with patch.object(provider,'printful',return_value={'id':22,'synced':True,'availability_status':'out_of_stock'}):
            with self.assertRaises(provider.CommerceError):provider.synced_variant(22)

    def test_stripe_payload_uses_bound_shipping_and_verified_email(self):
        import types
        ref = self.start()
        customer = self.patch(stripe.Customer,'create',return_value=types.SimpleNamespace(id='cus_1'))
        session = self.patch(stripe.checkout.Session,'create',return_value=self.fake_session)
        self.real_checkout(ref.id,ref.value)
        params = session.call_args.kwargs
        self.assertTrue(params['automatic_tax']['enabled'])
        self.assertEqual(params['shipping_options'][0]['shipping_rate_data']['fixed_amount']['amount'],499)
        self.assertEqual(customer.call_args.kwargs['shipping']['address']['postal_code'],'95814')
        self.assertEqual(params['payment_intent_data']['receipt_email'],self.claims['email'])
        self.assertEqual(params['line_items'][1]['price_data']['unit_amount'],399)
        os.environ['COMMERCE_EMBEDDED']='true'
        self.real_checkout(ref.id,ref.value)
        self.assertEqual(session.call_args.kwargs['ui_mode'],'embedded')
        self.assertNotIn('success_url',session.call_args.kwargs)

    def test_admin_denial_and_successful_authorized_download(self):
        # Exercise the real header guard without requesting any external credential.
        with patch.object(shop,'connection',return_value=None), patch.object(admin,'user', wraps=admin.user):
            self.assertEqual(self.client.get('/api/commerce/admin').status_code,401)
        ref = self.start()
        ref.update({'payment':'paid'})
        from flask import g
        from unittest.mock import Mock
        def buyer():
            g.commerce_app='fixture'
            return self.claims
        storage = Mock()
        storage.blob.return_value.download_as_bytes.return_value=b'private fixture file'
        with patch.object(shop,'user',side_effect=buyer),patch.object(admin,'bucket',return_value=storage):
            res=self.client.get('/api/commerce/orders/'+ref.id+'/download/admin-blackbook')
            self.assertEqual(res.status_code,200)
            self.assertEqual(res.data,b'private fixture file')
            self.assertEqual(res.headers['Cache-Control'],'no-store')

    def test_paid_refund_revokes_access_and_is_idempotent(self):
        ref=self.start()
        ref.update({'payment':'paid','intent':'pi_1','fulfillment':'simulated'})
        import types
        refunded = self.patch(stripe.Refund,'create',return_value=types.SimpleNamespace(id='re_1',status='succeeded'))
        with patch.object(admin,'user',return_value=self.claims),patch.object(admin,'rate'),patch.object(admin,'order_ref',return_value=ref):
            route='/api/commerce/admin/orders/'+ref.id+'/refund'
            self.assertEqual(self.client.post(route,json={}).status_code,200)
            self.assertEqual(self.client.post(route,json={}).status_code,409)
        refunded.assert_called_once_with(payment_intent='pi_1',api_key='sk_test_fixture',idempotency_key='refund-'+ref.id)
        self.assertEqual(ref.value['payment'],'refunded')

    def test_tracking_comes_from_signed_store_and_canonical_read(self):
        ref=self.start()
        ref.update({'payment':'paid','fulfillment':'pending','live':True})
        self.patch(shop,'order_ref',return_value=ref)
        os.environ.update(COMMERCE_MODE='live',PRINTFUL_WEBHOOK_SECRET='22'*32,PRINTFUL_STORE_ID='12')
        remote={'external_id':ref.id,'id':55,'status':'fulfilled','shipments':[{'carrier':'USPS','tracking_number':'test'}]}
        self.patch(provider,'printful',return_value=remote)
        raw=json.dumps({'store_id':12,'type':'shipment_sent','data':{'order':{'id':55}}}).encode()
        sig=hmac.new(bytes.fromhex('22'*32),raw,hashlib.sha256).hexdigest()
        with patch('commerce_mail.notify') as email:
            resp=self.client.post('/api/commerce/printful',data=raw,content_type='application/json',headers={'X-PF-Webhook-Signature':sig})
            self.assertEqual(resp.status_code,204)
            email.assert_called_once()
        self.assertEqual(ref.value['tracking'][0]['number'],'test')
