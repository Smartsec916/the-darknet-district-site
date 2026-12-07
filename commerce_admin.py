"""Merchandise administration on the existing Firebase administrator allowlist."""
import os
import re
import uuid
from urllib.parse import urlparse

from flask import g, jsonify, request, send_file
from io import BytesIO

from commerce_api import (api, body, catalog, collection, connection, order_ref, public_order,
                          rate, transaction, user, fulfill, SLUG, CommerceError, providers)


def bucket():
    from firebase_admin import storage
    connection()
    name = os.getenv('COMMERCE_PRIVATE_BUCKET')
    if not name:
        raise CommerceError('Private commerce storage is unconfigured.', 503)
    return storage.bucket(name, app=g.commerce_app)


@api.get('/admin')
def dashboard():
    user(admin=True)
    return jsonify(products=list(catalog().values()),
                   orders=[public_order(d) for d in collection('orders').order_by(
                       'created', direction='DESCENDING').limit(100).stream()])


def clean_product(p):
    def string(value, limit, required=True):
        if not isinstance(value, str) or len(value) > limit or (required and not value.strip()):
            raise CommerceError('Missing or invalid product text.')
        return value.strip()
    pid = string(p.get('id'), 100)
    if not SLUG.fullmatch(pid) or p.get('kind') not in ('physical', 'digital') or type(p.get('enabled')) is not bool:
        raise CommerceError('Invalid product identifier, type or visibility.')
    result = dict(id=pid, name=string(p.get('name'), 200), description=string(p.get('description'), 20000, False),
                  kind=p['kind'], enabled=p['enabled'], category=string(p.get('category'), 40),
                  object=p.get('object'), taxCode=p.get('taxCode'), images=[], variants=[])
    if result['taxCode'] and not re.fullmatch(r'txcd_[0-9]{8}', result['taxCode']):
        raise CommerceError('Invalid Stripe product tax code.')
    if result['kind'] == 'digital' and result['object'] and not re.fullmatch(
            r'commerce-downloads/[a-zA-Z0-9_.-]{1,180}', result['object']):
        raise CommerceError('Choose a file under commerce-downloads/.')
    images = p.get('images')
    if not isinstance(images, list) or len(images) > 35:
        raise CommerceError('Invalid image list.')
    for img in images:
        src = string(img['src'], 1500)
        parsed = urlparse(src)
        if not (re.fullmatch(r'/commerce-images/[a-z0-9-]+\.(png|jpg|jpeg|webp)', src)
                or re.fullmatch(r'/api/commerce/images/[a-f0-9]{32}', src)
                or (parsed.scheme == 'https' and parsed.hostname and
                    (parsed.hostname == 'files.cdn.printful.com' or parsed.hostname.endswith('.printful.com')))):
            raise CommerceError('Choose a District or Printful product image.')
        result['images'].append({'src': src, 'alt': string(img.get('alt', ''), 250, False)})
    variants = p.get('variants')
    if not isinstance(variants, list) or not 1 <= len(variants) <= 100:
        raise CommerceError('Choose between one and 100 variants.')
    seen = set()
    for v in variants:
        vid = string(v.get('id'), 100)
        if not SLUG.fullmatch(vid) or vid in seen:
            raise CommerceError('Invalid or duplicate variant identifier.')
        seen.add(vid)
        price, cost, sync = v.get('price'), v.get('cost'), v.get('syncId')
        if (type(price) is not int or not 1 <= price <= 1000000 or type(v.get('available')) is not bool
            or (cost is not None and (type(cost) is not int or not 0 <= cost <= 1000000))
            or (sync is not None and (type(sync) is not int or sync <= 0))):
            raise CommerceError('Check variant price, cost, availability and Printful mapping.')
        result['variants'].append(dict(id=vid, label=string(v.get('label'), 200), price=price, cost=cost,
                                      syncId=sync, sku=string(v.get('sku') or '', 120, False), available=v['available']))
    if result['enabled'] and (not result['taxCode'] or (result['kind'] == 'digital' and not result['object'])):
        raise CommerceError('Set the tax code and digital file before publishing.')
    return result


@api.post('/admin/products')
def save_product():
    user(admin=True)
    submitted = body()
    p = clean_product(submitted)
    ref = collection('products').document(p['id'])
    def update(old):
        if old.get('revision', 0) != submitted.get('revision', 0):
            raise CommerceError('Product changed. Reload before saving.', 409)
        return {**p, 'revision': old.get('revision', 0) + 1}
    saved = transaction(ref, update)
    return jsonify(product=saved)


@api.post('/admin/printful')
def import_product():
    rate(user(admin=True)['uid'], 'import', 15)
    pid = body().get('id')
    if pid is None:
        offset = body().get('offset', 0)
        if type(offset) is not int or not 0 <= offset <= 100000:
            raise CommerceError('Invalid page.')
        return jsonify(products=providers.printful('GET', '/store/products?limit=50&offset=' + str(offset)))
    if type(pid) is not int or pid < 1:
        raise CommerceError('Invalid Printful product.')
    data = providers.printful('GET', '/store/products/' + str(pid))
    p = data['sync_product']
    variants = []
    for v in data['sync_variants']:
        if v.get('currency') != 'USD':
            raise CommerceError('Review currency before importing.')
        variants.append(dict(id=str(v['id']), label=v['name'], price=providers.cents(v['retail_price']),
                             sku=v.get('sku') or '', syncId=v['id'], cost=None,
                             available=bool(v.get('synced') and v.get('availability_status') == 'active')))
    # Existing designs retain their District handle, descriptions, images, variant IDs and retail prices.
    matches = []
    for saved in catalog().values():
        current = {v.get('sku'): v for v in saved['variants'] if v.get('sku')}
        if (saved['kind'] == 'physical' and len(current) == len(saved['variants']) == len(variants)
                and set(current) == {v.get('sku') for v in variants}):
            matches.append(saved)
    if len(matches) == 1:
        saved = matches[0].copy()
        by_sku = {v['sku']: v for v in variants}
        saved['variants'] = [{**v, 'syncId': by_sku[v['sku']]['syncId'],
                              'available': by_sku[v['sku']]['available']} for v in saved['variants']]
        return jsonify(product=saved)
    return jsonify(product=dict(id='printful-' + str(pid), name=p['name'], description='', category='accessories',
                   kind='physical', enabled=False, variants=variants,
                   images=[{'src': p['thumbnail_url'], 'alt': p['name']}] if p.get('thumbnail_url') else []))


@api.post('/admin/images')
def upload_image():
    rate(user(admin=True)['uid'], 'images', 12)
    raw = request.get_data()
    if not raw.startswith(b'\x89PNG\r\n\x1a\n') and not raw.startswith(b'\xff\xd8\xff'):
        raise CommerceError('Choose a PNG or JPEG up to 120 KB.')
    key = uuid.uuid4().hex
    blob = bucket().blob('commerce-product-images/' + key)
    blob.upload_from_string(raw, content_type='image/png' if raw[0] == 137 else 'image/jpeg')
    return jsonify(src='/api/commerce/images/' + key)


@api.get('/images/<key>')
def product_image(key):
    if not re.fullmatch('[a-f0-9]{32}', key):
        raise CommerceError('Unknown image.', 404)
    blob = bucket().get_blob('commerce-product-images/' + key)
    if not blob:
        raise CommerceError('Unknown image.', 404)
    return send_file(BytesIO(blob.download_as_bytes()), mimetype=blob.content_type)


@api.post('/admin/orders/<oid>/<action>')
def manage_order(oid, action):
    rate(user(admin=True)['uid'], 'manage-order', 20)
    ref = order_ref(oid)
    r = ref.get().to_dict()
    if not r:
        raise CommerceError('Unknown order.', 404)
    if action == 'retry':
        if r.get('payment') != 'paid' or not r.get('session'):
            raise CommerceError('A verified paid order is required.', 409)
        import stripe
        from commerce_api import verify_payment
        session = stripe.checkout.Session.retrieve(r['session'], expand=['payment_intent.latest_charge'],
                                                   api_key=providers.stripe_key())
        if session['client_reference_id'] != oid or session['metadata'].get('district_order') != oid:
            raise CommerceError('Checkout reference mismatch.', 409)
        verified = verify_payment(r, session)
        if verified.get('payment') != 'paid':
            if verified.get('payment') == 'reversed':
                ref.update(verified)
            raise CommerceError('Payment is no longer eligible for fulfillment.', 409)
        fulfill(ref)
    elif action == 'sync':
        if r.get('live') and r.get('printfulId'):
            remote = providers.printful('GET', '/orders/' + str(int(r['printfulId'])))
            if remote.get('external_id') != oid:
                raise CommerceError('Printful order mismatch.', 409)
            ref.update(providers.shipment(remote))
    elif action == 'refund':
        import stripe
        def reserve(old):
            if not old.get('intent') or old.get('payment') not in ('paid', 'refund_pending') or old.get('fulfillment') == 'processing':
                raise CommerceError('Order is ineligible for a refund.', 409)
            return {'payment': 'refund_pending'}
        r = transaction(ref, reserve)
        refund = stripe.Refund.create(payment_intent=r['intent'], api_key=providers.stripe_key(),
                                      idempotency_key='refund-' + oid)
        ref.update({'refund': refund.id, 'payment': 'refunded' if refund.status == 'succeeded' else 'refund_pending'})
    else:
        raise CommerceError('Unknown action.', 404)
    return jsonify(order=public_order(ref.get()))



@api.post('/admin/estimate')
def estimate():
    from commerce_api import recipient
    rate(user(admin=True)['uid'], 'estimate', 10)
    data = body()
    variant = providers.synced_variant(data.get('syncId'))
    dest = recipient(data.get('recipient'))
    result = providers.printful('POST', '/orders/estimate-costs', {
        'recipient': dest, 'items': [{'sync_variant_id': variant['id'], 'quantity': 1}]})
    costs = result.get('costs') or {}
    if costs.get('currency') != 'USD':
        raise CommerceError('Review production currency in Printful.', 409)
    return jsonify(production=providers.cents(costs['subtotal']), shipping=providers.cents(costs['shipping']),
                   total=providers.cents(costs['total']))
