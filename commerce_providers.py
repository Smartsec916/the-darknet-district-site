"""Server-side adapters for the District merchandise store."""
import hashlib
import hmac
import os
import re
from decimal import Decimal
from urllib.parse import quote

import requests


class CommerceError(Exception):
    def __init__(self, message, status=400):
        self.message, self.status = message, status


def cents(value):
    amount = Decimal(str(value)) * 100
    if not amount.is_finite() or not 0 <= amount <= 10000000 or amount != amount.to_integral_value():
        raise CommerceError('Invalid provider amount.', 502)
    return int(amount)


def stripe_key():
    key = os.getenv('COMMERCE_STRIPE_KEY', '')
    live = os.getenv('COMMERCE_MODE') == 'live'
    if not key.startswith('sk_live_' if live else 'sk_test_'):
        raise CommerceError('Checkout is unavailable.', 503)
    return key


def printful(method, path, payload=None, missing=False):
    token, store = os.getenv('PRINTFUL_TOKEN'), os.getenv('PRINTFUL_STORE_ID', '')
    if not token or not store.isdecimal():
        raise CommerceError('Printful store is unconfigured.', 503)
    try:
        response = requests.request(method, 'https://api.printful.com' + path,
                                    headers={'Authorization': 'Bearer ' + token, 'X-PF-Store-Id': store},
                                    json=payload, timeout=(4, 18), allow_redirects=False)
        if missing and response.status_code == 404:
            return None
        if response.status_code == 400:
            raise CommerceError('Printful could not quote or accept this order.', 422)
        response.raise_for_status()
        return response.json()['result']
    except (requests.RequestException, ValueError, KeyError):
        raise CommerceError('Printful is temporarily unavailable.', 503) from None


def synced_variant(sync_id):
    if type(sync_id) is not int or sync_id <= 0:
        raise CommerceError('Product is awaiting fulfillment mapping.', 409)
    variant = printful('GET', '/store/variants/' + str(sync_id))
    if (variant['id'] != sync_id or not variant.get('synced') or variant.get('is_ignored')
            or variant.get('availability_status') != 'active'):
        raise CommerceError('This variant is currently unavailable.', 409)
    return variant


def shipping(lines, recipient):
    physical = [line for line in lines if line['kind'] == 'physical']
    if not physical:
        return {'price': 0, 'id': None}
    items = []
    for line in physical:
        variant = synced_variant(line['syncId'])
        items.append({'variant_id': variant['variant_id'], 'quantity': line['quantity']})
    rates = printful('POST', '/shipping/rates', {'recipient': recipient, 'items': items, 'currency': 'USD'})
    choices = [r for r in rates if r.get('currency') == 'USD' and r.get('id')]
    if not choices:
        raise CommerceError('No shipping service is available for this address.', 422)
    rate = min(choices, key=lambda r: cents(r['rate']))
    return {'id': rate['id'], 'price': cents(rate['rate']), 'name': rate['name'],
            'minDays': rate.get('minDeliveryDays'), 'maxDays': rate.get('maxDeliveryDays')}


def manufacture(order_id, order):
    if order['payment'] != 'paid':
        raise CommerceError('Payment must be verified.', 409)
    items = [{'sync_variant_id': l['syncId'], 'quantity': l['quantity']}
             for l in order['lines'] if l['kind'] == 'physical']
    if not items:
        return {'fulfillment': 'complete'}
    if not order['live']:
        return {'fulfillment': 'simulated'}
    if os.getenv('COMMERCE_PRODUCTION') != 'true' or os.getenv('COMMERCE_MODE') != 'live':
        raise CommerceError('Production confirmation is disabled.', 503)
    existing = printful('GET', '/orders/@' + quote(order_id), missing=True)
    if existing is None:
        existing = printful('POST', '/orders', {'external_id': order_id, 'recipient': order['recipient'],
                             'shipping': order['shipping']['id'], 'items': items})
    if existing.get('external_id') != order_id:
        raise CommerceError('Provider order identity mismatch.', 409)
    if existing['status'] == 'draft':
        existing = printful('POST', '/orders/' + str(int(existing['id'])) + '/confirm')
    return shipment(existing)


def shipment(result):
    return {'printfulId': result['id'], 'fulfillment': result['status'],
            'tracking': [{'carrier': s.get('carrier'), 'number': s.get('tracking_number'),
                          'url': s.get('tracking_url')} for s in result.get('shipments', [])]}


def verify_printful(raw, headers):
    key = os.getenv('PRINTFUL_WEBHOOK_SECRET', '')
    if not re.fullmatch(r'(?:[0-9a-fA-F]{2}){16,}', key):
        raise CommerceError('Webhook is unconfigured.', 503)
    expected = hmac.new(bytes.fromhex(key), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, headers.get('X-PF-Webhook-Signature', '')):
        raise CommerceError('Invalid signature.', 400)


def checkout_session(order_id, order):
    import stripe
    key = stripe_key()
    params = dict(mode='payment', payment_method_types=['card'], billing_address_collection='required',
                  client_reference_id=order_id, metadata={'district_order': order_id},
                  payment_intent_data={'metadata': {'district_order': order_id}, 'receipt_email': order['email']},
                  line_items=[], automatic_tax={'enabled': True}, allow_promotion_codes=True)
    for l in order['lines']:
        product = {'name': l['name'] + ' / ' + l['label']}
        if l.get('taxCode'):
            product['tax_code'] = l['taxCode']
        params['line_items'].append({'quantity': l['quantity'], 'price_data': {
            'currency': 'usd', 'unit_amount': l['price'], 'tax_behavior': 'exclusive', 'product_data': product}})
    if order['recipient']:
        r = order['recipient']
        addr = dict(line1=r['address1'], line2=r.get('address2',''), city=r['city'],
                    state=r.get('state_code',''), postal_code=r['zip'], country=r['country_code'])
        customer = stripe.Customer.create(email=order['email'], shipping={'name': r['name'], 'address': addr},
                                          api_key=key, idempotency_key='customer-' + order_id)
        params['customer'] = customer.id
        # A saved shipping address takes precedence for automatic tax. Use the same immutable address for Printful.
        params['shipping_options'] = [{'shipping_rate_data': {'type': 'fixed_amount',
            'display_name': order['shipping']['name'], 'tax_behavior': 'exclusive',
            'fixed_amount': {'currency': 'usd', 'amount': order['shipping']['price']}}}]
    else:
        params['customer_email'] = order['email']
    site = os.getenv('COMMERCE_SITE_URL', 'https://thedarknetdistrict.com').rstrip('/')
    page = site + '/store-apparel.html?commerce=direct'
    if os.getenv('COMMERCE_EMBEDDED') == 'true':
        params.update(ui_mode='embedded', return_url=page + '&order=' + order_id)
    else:
        params.update(success_url=page + '&order=' + order_id, cancel_url=page)
    return stripe.checkout.Session.create(**params, api_key=key, idempotency_key='checkout-' + order_id)
