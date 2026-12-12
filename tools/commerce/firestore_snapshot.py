"""Private helper for backup.ps1. stdout carries merchant data only on backup."""
import base64
import json
import os
import sys

from firebase_admin import initialize_app, firestore
from google.api_core.exceptions import AlreadyExists

PROJECT = 'the-darknet-district-71873'
COLLECTIONS = ('products', 'orders', 'legacy', 'mail')


def main():
    mode = os.environ['COMMERCE_MODE']
    if mode not in ('test', 'live'):
        raise ValueError('Unknown store mode')
    db = firestore.client(initialize_app(options={'projectId': PROJECT}))

    def collection(name):
        return db.collection('commerce_' + mode + '_' + name)

    if sys.argv[1] == 'backup':
        data = {name: {doc.id:doc.to_dict() for doc in collection(name).stream()} for name in COLLECTIONS}
        print(json.dumps(dict(version=1,project=PROJECT,mode=mode,data=data),ensure_ascii=True))
        return
    if sys.argv[1] != 'restore':
        raise ValueError('Unknown operation')
    snapshot = json.loads(base64.b64decode(sys.stdin.read().strip(),validate=True))
    if (snapshot['project'],snapshot['mode'],snapshot['version'],set(snapshot['data'])) != (PROJECT,mode,1,set(COLLECTIONS)):
        raise ValueError('Invalid snapshot')
    for name, docs in snapshot['data'].items():
        for doc_id, data in docs.items():
            ref = collection(name).document(doc_id)
            try:
                ref.create(data)
            except AlreadyExists:
                if ref.get().to_dict() != data:
                    raise ValueError('Restore conflict in '+name+'; existing document preserved') from None


if __name__ == '__main__':
    main()
