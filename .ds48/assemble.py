import hashlib,json,zlib
from pathlib import Path
basehash='9b7b845ec8aeb2d7b5977e12a39cd7e9372f6c355a889ea308237463e8a09f0f'
targethash='7e9fb59510a1f366d215b4cd43ba5958e14cc97c22f94d446881e2ce77355263'
base=Path(basehash+'/District-Signal-0.47.0-test.apk').read_bytes()
if hashlib.sha256(base).hexdigest()!=basehash:raise ValueError('Invalid base')
data=zlib.decompress(Path('.ds48/literals.z').read_bytes())
recipe=json.loads(Path('.ds48/recipe.json').read_text())
result=b''.join((base if kind=='copy' else data)[offset:offset+length] for kind,offset,length in recipe)
if hashlib.sha256(result).hexdigest()!=targethash:raise ValueError('Invalid release')
out=Path(targethash)/'District-Signal-0.48.0-test.apk'
out.parent.mkdir(exist_ok=True)
out.write_bytes(result)
