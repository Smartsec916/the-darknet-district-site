import gzip, hashlib, json, zlib
from pathlib import Path

base_hash='a58ad1832b780650942b583b873107353d0b393a66c8e3540e2eb5f639bdcd4b'
target_hash='c8f9be1844f0a932ae8f85abdb6adb96f5dfc938734c6665fda19ddc29343945'
parts=sorted(Path(base_hash).glob('District-Signal-0.45.0-test.apk.gz.part-*'))
if len(parts)!=13:raise ValueError('Missing base parts')
base=gzip.decompress(b''.join(p.read_bytes() for p in parts))
if hashlib.sha256(base).hexdigest()!=base_hash:raise ValueError('Invalid base')
data=zlib.decompress(Path('.ds46/literals.z').read_bytes())
recipe=json.loads(Path('.ds46/recipe.json').read_text())
result=b''.join((base if kind=='copy' else data)[offset:offset+length] for kind,offset,length in recipe)
if hashlib.sha256(result).hexdigest()!=target_hash:raise ValueError('Invalid release')
out=Path(target_hash)/'District-Signal-0.46.0-test.apk'
out.parent.mkdir(exist_ok=True)
out.write_bytes(result)
