"""Import verified historical purchases from the local Windows DPAPI snapshot."""
import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path

BLACKBOOK = 'admin-blackbook'


def eligible(orders, variant_id):
    for order in orders:
        if order['cancelledAt'] or order['displayFinancialStatus'] != 'PAID':
            continue
        if not any(l['variant'] and l['variant']['id'].endswith('/' + variant_id)
                   and l['currentQuantity'] > 0 for l in order['lineItems']['nodes']):
            continue
        yield order


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('backup', type=Path)
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    env = {**os.environ, 'DISTRICT_BACKUP': str(args.backup.resolve())}
    cmd = ("Add-Type -AssemblyName System.Security; "
           "$b=[IO.File]::ReadAllBytes($env:DISTRICT_BACKUP); "
           "$p=[Security.Cryptography.ProtectedData]::Unprotect($b,$null,'CurrentUser'); "
           "[Console]::OpenStandardOutput().Write($p,0,$p.Length)")
    data = json.loads(subprocess.check_output(['powershell.exe', '-NoProfile', '-Command', cmd], env=env))
    if data['pageInfo']['hasNextPage'] or any(o['lineItems']['pageInfo']['hasNextPage'] for o in data['nodes']):
        raise ValueError('Backup pagination incomplete')
    seed = json.loads((Path(__file__).resolve().parents[2] / 'commerce-catalog.json').read_text(encoding='utf-8'))
    vid = next(p['variants'][0]['id'] for p in seed if p['id'] == BLACKBOOK)
    matches = list(eligible(data['nodes'], vid))
    print('Purchased orders:', len(matches), 'with a checkout email:', sum(bool(o['email']) for o in matches))
    if not args.apply:
        return
    from firebase_admin import initialize_app, firestore
    if os.environ.get('COMMERCE_MODE') not in ('test', 'live'):
        raise ValueError('Set COMMERCE_MODE to the target store')
    app = initialize_app(options={'projectId': 'the-darknet-district-71873'})
    db = firestore.client(app)
    grants = db.collection('commerce_' + os.environ['COMMERCE_MODE'] + '_legacy')
    for order in matches:
        if not order['email']:
            continue
        key = hashlib.sha256(order['email'].strip().lower().encode()).hexdigest()
        grants.document(key).set({'products': firestore.ArrayUnion([BLACKBOOK]),
                                  'orders': firestore.ArrayUnion([order['id']])}, merge=True)


if __name__ == '__main__':
    main()
