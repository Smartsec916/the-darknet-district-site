import gzip,hashlib,json,zlib
from pathlib import Path
basehash='a58ad1832b780650942b583b873107353d0b393a66c8e3540e2eb5f639bdcd4b'
targethash='9b7b845ec8aeb2d7b5977e12a39cd7e9372f6c355a889ea308237463e8a09f0f'
parts=sorted(Path(basehash).glob('District-Signal-0.45.0-test.apk.gz.part-*'))
if len(parts)!=13:raise ValueError('Missing base')
base=gzip.decompress(b''.join(p.read_bytes() for p in parts))
if hashlib.sha256(base).hexdigest()!=basehash:raise ValueError('Invalid base')
data=zlib.decompress(Path('.ds47/literals.z').read_bytes())
recipe=json.loads(Path('.ds47/recipe.json').read_text())
result=b''.join((base if kind=='copy' else data)[offset:offset+length] for kind,offset,length in recipe)
if hashlib.sha256(result).hexdigest()!=targethash:raise ValueError('Invalid release')
out=Path(targethash)/'District-Signal-0.47.0-test.apk'
out.parent.mkdir(exist_ok=True)
out.write_bytes(result)
