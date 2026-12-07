"""District merchandise API. Only server credentials can read or write commerce collections."""
import hashlib
import io
import json
import os
import re
import time
import uuid
from pathlib import Path

from flask import Blueprint, current_app, g, jsonify, request, send_file
from google.api_core.exceptions import AlreadyExists
from firebase_admin import firestore

import identity_api
import commerce_providers as providers
from commerce_providers import CommerceError

api = Blueprint('commerce', __name__, url_prefix='/api/commerce')
SEED = json.loads(Path(__file__).with_name('commerce-catalog.json').read_text(encoding='utf-8'))
SLUG = re.compile(r'[a-z0-9][a-z0-9-]{0,99}')
DIGITS = re.compile(r'[0-9a-f]{32}')


@api.errorhandler(CommerceError)
def known(error):
    return jsonify(error=error.message), error.status


@api.errorhandler(Exception)
def unavailable(error):
    current_app.logger.error('Commerce request failed at %s (%s)', request.endpoint, type(error).__name__)
    return jsonify(error='The store is temporarily unavailable. Please retry.'), 503


@api.before_request
def enabled():
    if request.method == 'OPTIONS':
        return
    if os.getenv('COMMERCE_MODE') not in ('test', 'live'):
        raise CommerceError('Direct store is closed.', 404)
    request.max_content_length = 128000
    if request.content_length and request.content_length > request.max_content_length:
        raise CommerceError('Request too large.', 413)


@api.after_request
def private(response):
    response.headers['Cache-Control'] = 'no-store'
    return response


def connection():
    if 'commerce_db' not in g:
        g.commerce_db, g.commerce_auth, g.commerce_app = identity_api.services()
    return g.commerce_db


def collection(name):
    return connection().collection('commerce_' + os.environ['COMMERCE_MODE'] + '_' + name)


def user(admin=False):
    connection()
    header = request.headers.get('Authorization', '')
    if not header.startswith('Bearer ') or len(header) > 8192:
        raise CommerceError('Sign in to continue.', 401)
    try:
        claims = g.commerce_auth.verify_id_token(header[7:], app=g.commerce_app, check_revoked=True)
    except Exception:
        raise CommerceError('Sign in again to continue.', 401) from None
    if not claims.get('email_verified') or not claims.get('email'):
        raise CommerceError('Use an account with a verified email address.', 403)
    if admin and claims['uid'] not in os.getenv('VOID_ADMIN_UIDS', '').replace(' ', '').split(','):
        raise CommerceError('Administrator access required.', 403)
    return claims


def body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise CommerceError('Expected a JSON object.')
    return data


def transaction(ref, change):
    @firestore.transactional
    def run(tx):
        current = ref.get(transaction=tx).to_dict() or {}
        values = change(current)
        if values:
            tx.set(ref, values, merge=True)
        return {**current, **(values or {})}
    return run(connection().transaction())


def rate(uid, purpose, limit):
    now = int(time.time())
    key = hashlib.sha256((uid + purpose).encode()).hexdigest()
    def check(old):
        count = old.get('count', 0) if old.get('minute') == now // 60 else 0
        if count >= limit:
            raise CommerceError('Too many requests. Try again in a minute.', 429)
        return {'minute': now // 60, 'count': count + 1}
    transaction(collection('limits').document(key), check)


def catalog():
    products = {p['id']: p for p in SEED}
    for doc in collection('products').stream():
        products[doc.id] = doc.to_dict()
    return products


def public_product(p):
    return {**{k: p[k] for k in ('id', 'name', 'description', 'kind', 'category')},
            'images': [{'src': i['src'], 'alt': i.get('alt', '')} for i in p['images']],
            'variants': [{k: v[k] for k in ('id', 'label', 'price', 'available')} for v in p['variants']]}


@api.get('/catalog')
def listing():
    return jsonify(products=[public_product(p) for p in catalog().values() if p.get('enabled', True)],
                   countries=countries(), mode=os.environ['COMMERCE_MODE'])


def countries():
    return [s for s in os.getenv('COMMERCE_COUNTRIES', 'US').split(',') if re.fullmatch('[A-Z]{2}', s)]


def lines_for(cart, products):
    if not isinstance(cart, list) or not 1 <= len(cart) <= 25:
        raise CommerceError('Choose between one and 25 variants.')
    result, seen = [], set()
    for item in cart:
        if not isinstance(item, dict) or set(item) != {'product', 'variant', 'quantity'}:
            raise CommerceError('Invalid cart item.')
        pid, vid, qty = item['product'], item['variant'], item['quantity']
        if not isinstance(pid, str) or not isinstance(vid, str) or type(qty) is not int or not 1 <= qty <= 10:
            raise CommerceError('Invalid product or quantity.')
        p = products.get(pid)
        v = next((v for v in p['variants'] if v['id'] == vid), None) if p else None
        if not v or not v['available'] or not p.get('enabled', True) or (pid, vid) in seen:
            raise CommerceError('A product is unavailable or repeated.', 409)
        seen.add((pid, vid))
        if p['kind'] == 'digital' and (qty != 1 or not p.get('object')):
            raise CommerceError('Digital download is unavailable or duplicated.', 409)
        if p['kind'] == 'physical' and not v.get('syncId'):
            raise CommerceError('This size is awaiting fulfillment mapping.', 409)
        result.append(dict(product=pid, variant=vid, name=p['name'], label=v['label'], kind=p['kind'],
                           price=v['price'], quantity=qty, syncId=v.get('syncId'), object=p.get('object'),
                           taxCode=p.get('taxCode')))
    return result


def recipient(raw):
    fields = {'name', 'address1', 'address2', 'city', 'state_code', 'zip', 'country_code'}
    if not isinstance(raw, dict) or set(raw) - fields or any(
            not isinstance(v, str) or len(v) > 120 or any(ord(c) < 32 for c in v) for v in raw.values()):
        raise CommerceError('Enter a valid shipping address.')
    out = {k: v.strip() for k, v in raw.items()}
    if not all(out.get(k) for k in ('name', 'address1', 'city', 'zip', 'country_code')) or out['country_code'] not in countries():
        raise CommerceError('Address is incomplete or outside supported destinations.')
    if out['country_code'] in ('US', 'CA', 'AU') and not out.get('state_code'):
        raise CommerceError('Enter a state or province code.')
    return out


def check_download(object_name):
    from commerce_admin import bucket
    if not bucket().blob(object_name).exists():
        raise CommerceError('Digital file is awaiting setup.', 503)


def quote(data):
    lines = lines_for(data.get('cart'), catalog())
    dest = recipient(data.get('recipient')) if any(l['kind'] == 'physical' for l in lines) else None
    if os.environ['COMMERCE_MODE'] == 'live':
        if any(not l.get('taxCode') for l in lines) or not os.getenv('COMMERCE_STRIPE_WEBHOOK_SECRET'):
            raise CommerceError('Checkout configuration is incomplete.', 503)
        if dest and (os.getenv('COMMERCE_PRODUCTION') != 'true' or not os.getenv('PRINTFUL_WEBHOOK_SECRET')):
            raise CommerceError('Physical checkout is awaiting fulfillment configuration.', 503)
        if not all(os.getenv(k) for k in ('BREVO_API_KEY','REPORT_SENDER_EMAIL','REPORT_RECIPIENT')):
            raise CommerceError('Order notifications are awaiting configuration.', 503)
    for line in lines:
        if line['kind'] == 'digital':
            check_download(line['object'])
    ship = providers.shipping(lines, dest)
    return dict(lines=lines, recipient=dest, shipping=ship,
                subtotal=sum(l['price'] * l['quantity'] for l in lines))


@api.post('/quote')
def shipping_quote():
    rate(user()['uid'], 'quote', 12)
    result = quote(body())
    return jsonify(subtotal=result['subtotal'], shipping=result['shipping'])


@api.post('/checkout')
def checkout():
    if os.getenv('COMMERCE_CHECKOUT_PAUSED') == 'true':
        raise CommerceError('Direct checkout is temporarily paused.', 503)
    claims, data = user(), body()
    rate(claims['uid'], 'checkout', 8)
    attempt = data.get('attempt')
    if not isinstance(attempt, str) or not DIGITS.fullmatch(attempt):
        raise CommerceError('Invalid checkout attempt.')
    order_id = hashlib.sha256((claims['uid'] + attempt).encode()).hexdigest()[:32]
    ref = collection('orders').document(order_id)
    signature = hashlib.sha256(json.dumps([data.get('cart'), data.get('recipient')], sort_keys=True).encode()).hexdigest()
    record = ref.get().to_dict()
    if not record:
        record = dict(**quote(data), uid=claims['uid'], email=claims['email'], signature=signature,
                      created=int(time.time()), live=os.environ['COMMERCE_MODE'] == 'live',
                      payment='pending', fulfillment='waiting')
        try:
            ref.create(record)
        except AlreadyExists:
            record = ref.get().to_dict()
    if (record['signature'] != signature or record['payment'] != 'pending' or
            time.time() - record['created'] > 23 * 3600):
        raise CommerceError('This checkout has changed or expired. Start a new attempt.', 409)
    # A retry after a lost response reuses both the order snapshot and Stripe idempotency keys.
    session = providers.checkout_session(order_id, record)
    ref.update({'session': session.id})
    return jsonify(order=order_id, url=session.get('url'), clientSecret=session.get('client_secret'),
                   publishableKey=os.getenv('COMMERCE_STRIPE_PUBLIC_KEY'))


def order_ref(oid):
    if not isinstance(oid, str) or not DIGITS.fullmatch(oid):
        raise CommerceError('Unknown order.', 404)
    return collection('orders').document(oid)


def fulfill(ref):
    token, now = uuid.uuid4().hex, int(time.time())
    def claim(r):
        if r.get('payment') != 'paid' or r.get('fulfillment') not in ('waiting', 'review', 'processing'):
            return {}
        if r.get('lockUntil', 0) > now:
            raise CommerceError('Order is processing.', 503)
        return {'fulfillment': 'processing', 'lock': token, 'lockUntil': now + 120}
    order = transaction(ref, claim)
    if order.get('lock') != token:
        return
    try:
        result = providers.manufacture(ref.id, order)
    except Exception:
        transaction(ref, lambda r: {'fulfillment': 'review', 'lock': '', 'lockUntil': 0}
                    if r.get('lock') == token else {})
        current_app.logger.error('Merchandise order %s requires fulfillment review', ref.id)
        from commerce_mail import notify
        notify(ref.id, 'review', order)
        raise
    transaction(ref, lambda r: {**result, 'lock': '', 'lockUntil': 0}
                if r.get('lock') == token else {})


def verify_payment(r, session):
    if (not r or session.get('mode') != 'payment' or session.get('currency') != 'usd'
        or session.get('livemode') != r['live'] or session.get('amount_subtotal') != r['subtotal']
        or r.get('session', session['id']) != session['id']
        or (session.get('shipping_cost') or {}).get('amount_subtotal', 0) != r['shipping']['price']):
        raise CommerceError('Checkout verification failed.', 409)
    details = session.get('total_details') or {}
    total = r['subtotal'] + r['shipping']['price'] + details.get('amount_tax', 0) - details.get('amount_discount', 0)
    if session['amount_total'] != total or (session.get('automatic_tax') or {}).get('status') != 'complete':
        raise CommerceError('Checkout totals could not be verified.', 409)
    if session.get('payment_status') == 'no_payment_required' and total == 0 and session.get('status') == 'complete':
        if r['payment'] not in ('pending','failed','paid'):
            return {}
        # Complimentary physical orders need an explicit merchant decision before spending on production.
        physical = any(l['kind'] == 'physical' for l in r['lines'])
        return {'payment': 'complimentary_review' if physical else 'paid', 'total': 0, 'session': session['id']}
    intent = session.get('payment_intent') or {}
    charge = intent.get('latest_charge') or {}
    if charge.get('amount_refunded', 0) or charge.get('disputed'):
        return {'payment': 'reversed'}
    if (session.get('payment_status') != 'paid' or intent.get('status') != 'succeeded' or
            intent.get('amount_received') != total or not charge.get('paid')):
        return {}
    if r['payment'] not in ('pending', 'failed', 'paid'):
        return {}
    return {'payment': 'paid', 'intent': intent['id'], 'total': total, 'session': session['id']}


@api.post('/stripe')
def stripe_hook():
    import stripe
    secret = os.getenv('COMMERCE_STRIPE_WEBHOOK_SECRET')
    if not secret:
        raise CommerceError('Webhook is unconfigured.', 503)
    try:
        event = stripe.Webhook.construct_event(request.get_data(), request.headers.get('Stripe-Signature', ''), secret)
    except (ValueError, stripe.SignatureVerificationError):
        raise CommerceError('Invalid signature.')
    obj, kind = event['data']['object'], event['type']
    oid = (obj.get('metadata') or {}).get('district_order')
    if kind in ('charge.dispute.created', 'charge.dispute.closed') and not oid and obj.get('charge'):
        charge = stripe.Charge.retrieve(obj['charge'], api_key=providers.stripe_key())
        oid = (charge.get('metadata') or {}).get('district_order')
    if not oid or event['livemode'] != (os.environ['COMMERCE_MODE'] == 'live'):
        return '', 204
    ref = order_ref(oid)
    if kind in ('checkout.session.completed', 'checkout.session.async_payment_succeeded'):
        session = stripe.checkout.Session.retrieve(obj['id'], expand=['payment_intent.latest_charge'],
                                                   api_key=providers.stripe_key())
        if session['client_reference_id'] != oid or session['metadata']['district_order'] != oid:
            raise CommerceError('Order mismatch.', 409)
        record = transaction(ref, lambda r: verify_payment(r, session))
        if record.get('payment') == 'paid':
            fulfill(ref)
            from commerce_mail import notify
            notify(ref.id, 'paid', record)
    elif kind in ('checkout.session.expired', 'checkout.session.async_payment_failed', 'payment_intent.payment_failed'):
        # A declined card can be retried in the same session.
        transaction(ref, lambda r: {'payment': 'failed'} if r.get('payment') == 'pending' else {})
    elif kind in ('charge.dispute.created', 'charge.dispute.closed'):
        transaction(ref, lambda r: {'payment': 'dispute_review'} if r and r.get('payment') != 'refunded' else {})
    elif kind == 'charge.refunded':
        record = ref.get().to_dict() or {}
        if record.get('intent') == obj.get('payment_intent'):
            ref.update({'payment': 'refunded' if obj.get('refunded') else 'partially_refunded'})
    return '', 204


def public_order(doc):
    r = doc.to_dict()
    return {**{k: r.get(k) for k in ('payment', 'fulfillment', 'created', 'subtotal', 'total', 'tracking')},
            'id': doc.id, 'lines': [{k: l[k] for k in ('product', 'name', 'quantity', 'kind', 'price', 'label')}
                                    for l in r['lines']]}


@api.get('/orders')
def history():
    claims = user()
    uid = claims['uid']
    legacy = legacy_products(claims)
    docs = collection('orders').where('uid', '==', uid).stream()
    return jsonify(orders=sorted((public_order(d) for d in docs), key=lambda o: -o['created']), legacy=legacy)


@api.get('/orders/<oid>/download/<pid>')
def download(oid, pid):
    claims = user()
    rate(claims['uid'], 'download', 8)
    order = order_ref(oid).get().to_dict() or {}
    if order.get('uid') != claims['uid'] or order.get('payment') != 'paid':
        raise CommerceError('Download unavailable.', 403)
    line = next((l for l in order['lines'] if l['product'] == pid and l['kind'] == 'digital'), None)
    if not line or not line.get('object'):
        raise CommerceError('Unknown download.', 404)
    from firebase_admin import storage
    blob = storage.bucket(os.environ['COMMERCE_PRIVATE_BUCKET'], app=g.commerce_app).blob(line['object'])
    return send_file(io.BytesIO(blob.download_as_bytes()), as_attachment=True,
                     download_name=line['object'].rsplit('/', 1)[-1], mimetype='application/octet-stream')


@api.post('/printful')
def printful_hook():
    providers.verify_printful(request.get_data(), request.headers)
    data = body()
    if str(data.get('store_id')) != os.getenv('PRINTFUL_STORE_ID') or os.getenv('COMMERCE_MODE') != 'live':
        return '', 204
    payload = data.get('data') or {}
    order_id = (payload.get('order') or {}).get('id') or (payload.get('shipment') or {}).get('order_id') or payload.get('order_id')
    if type(order_id) is not int:
        return '', 204
    # Trust provider state for out-of-order and duplicate notifications.
    remote = providers.printful('GET', '/orders/' + str(order_id))
    oid = remote.get('external_id', '')
    if DIGITS.fullmatch(oid or ''):
        ref = order_ref(oid)
        def update(r):
            if r.get('fulfillment') == 'processing':
                raise CommerceError('Fulfillment is updating.', 503)
            return providers.shipment(remote) if r.get('payment') == 'paid' else {}
        record = transaction(ref, update)
        if record.get('tracking') and record.get('payment') == 'paid':
            from commerce_mail import notify
            notify(oid, 'shipment', record)
    return '', 204



def legacy_products(claims):
    key = hashlib.sha256(claims['email'].strip().lower().encode()).hexdigest()
    ref = collection('legacy').document(key)
    record = ref.get().to_dict() or {}
    if not record or record.get('uid', claims['uid']) != claims['uid']:
        return []
    if not record.get('uid'):
        record = transaction(ref, lambda r: {'uid': claims['uid']} if r and not r.get('uid') else {})
    return record.get('products', []) if record.get('uid') == claims['uid'] else []


@api.get('/legacy/download/<pid>')
def legacy_download(pid):
    claims = user()
    rate(claims['uid'], 'download', 8)
    if pid not in legacy_products(claims):
        raise CommerceError('Download unavailable.', 403)
    product = catalog().get(pid) or {}
    if product.get('kind') != 'digital' or not product.get('object'):
        raise CommerceError('Download is awaiting setup.', 503)
    from commerce_admin import bucket
    obj = product['object']
    return send_file(io.BytesIO(bucket().blob(obj).download_as_bytes()), as_attachment=True,
                     download_name=obj.rsplit('/', 1)[-1], mimetype='application/octet-stream')
