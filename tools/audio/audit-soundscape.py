"""Inventory packaged files separately from studio catalog and remote delivery."""
from pathlib import Path
import hashlib,json,subprocess,re,csv,sys,concurrent.futures
root=Path('void-runner')
library=set(json.loads((root/'sound-library.json').read_text()))
files=library|{p.relative_to(root).as_posix() for p in (root/'assets/audio').rglob('*') if p.suffix.lower() in ('.mp3','.ogg','.wav','.m4a','.flac','.opus')}
def scan(name):
 p=root/name
 row=[name,int(name in library)]
 if not p.is_file():return row+['external or missing']
 data=p.read_bytes()
 if data.startswith(b'version https://git-lfs'):return row+['pointer']
 log=subprocess.run([sys.argv[1],'-nostdin','-hide_banner','-nostats','-i',str(p),'-af','volumedetect','-f','null','-'],capture_output=True)
 def field(key):
  m=re.search(key,log.stderr.decode(errors='replace'))
  return m[1] if m else ''
 return row+['decode failure' if log.returncode else 'decoded',len(data),hashlib.sha256(data).hexdigest(),field('time=([0-9:.]+)'),field('mean_volume: ([-0-9.]+)'),field('max_volume: ([-0-9.]+)')]
with open(sys.argv[2],'w',encoding='utf8',newline='') as f,concurrent.futures.ThreadPoolExecutor(4) as pool:
 w=csv.writer(f);w.writerow(['file','studio','state','bytes','sha256','end','mean_dBFS','peak_dBFS'])
 for row in pool.map(scan,sorted(files)):w.writerow(row)
