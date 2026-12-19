import hashlib,json,zlib
from pathlib import Path
basehash='7e9fb59510a1f366d215b4cd43ba5958e14cc97c22f94d446881e2ce77355263'
targethash='8f362e4d8bdd6bdf0af1e2019b970df3395badb5f595f05f2fa757df28e89f3c'
base=Path(basehash+'/District-Signal-0.48.0-test.apk').read_bytes()
if hashlib.sha256(base).hexdigest()!=basehash:raise ValueError('Invalid base')
data=zlib.decompress(Path('.ds49/literals.z').read_bytes())
recipe=json.loads(Path('.ds49/recipe.json').read_text())
result=b''.join((base if kind=='copy' else data)[offset:offset+length] for kind,offset,length in recipe)
if hashlib.sha256(result).hexdigest()!=targethash:raise ValueError('Invalid release')
out=Path(targethash)/'District-Signal-0.49.0-test.apk'
out.parent.mkdir(exist_ok=True)
out.write_bytes(result)
