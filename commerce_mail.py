"""Transactional messages through the site's existing Brevo account."""
import hashlib
import os
import time
import uuid

import requests
from flask import current_app

from commerce_api import collection, transaction, CommerceError


def notify(oid, reason, order):
    if not order.get('live'):
        return
    recipient = os.getenv('REPORT_RECIPIENT') if reason == 'review' else order.get('email')
    sender, key = os.getenv('REPORT_SENDER_EMAIL'), os.getenv('BREVO_API_KEY')
    if not all((recipient, sender, key)):
        raise CommerceError('Order email is awaiting configuration.', 503)
    tracking = '; '.join(str(t.get('carrier') or '') + ' ' + str(t.get('number') or '') for t in order.get('tracking', []))
    subjects = {'review': 'District merchandise order requires review', 'shipment': 'Your District order has shipped',
                'paid': 'Your District order confirmation'}
    subject = subjects[reason]
    text = subject + '\nOrder ' + oid
    if reason == 'shipment':
        text += '\nTracking: ' + tracking
    elif reason == 'paid':
        text += '\n' + '\n'.join(str(l['quantity']) + ' × ' + l['name'] for l in order['lines'])
        text += '\nOrder history and downloads: ' + os.getenv('COMMERCE_SITE_URL','https://thedarknetdistrict.com') + '/store-apparel.html?commerce=direct&order=' + oid
    ref = collection('mail').document(hashlib.sha256((oid + reason + (tracking if reason == 'shipment' else '')).encode()).hexdigest())
    token = uuid.uuid4().hex
    def claim(r):
        if r.get('sent'):
            return {}
        if r.get('until', 0) > time.time():
            raise CommerceError('Notification is processing.', 503)
        return {'token': token, 'until': int(time.time()) + 60}
    claimed = transaction(ref, claim)
    if claimed.get('sent'):
        return
    try:
        response = requests.post('https://api.brevo.com/v3/smtp/email', headers={'api-key': key},
                                 json={'sender': {'email': sender}, 'to': [{'email': recipient}], 'subject': subject,
                                       'textContent': text, 'headers': {'idempotencyKey': str(uuid.UUID(ref.id[:32]))}}, timeout=10)
        duplicate = response.status_code == 400 and 'duplicate_parameter' in response.text
        if not response.ok and not duplicate:
            raise CommerceError('Email delivery needs a retry.', 503)
        ref.set({'sent': True, 'until': 0})
    except Exception:
        current_app.logger.error('Merchandise email needs review for order %s', oid)
        transaction(ref, lambda r: {'until': 0} if r.get('token') == token else {})
        raise
