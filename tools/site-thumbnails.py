# Makes the small product photos the store pages show, and points the pages at them.
# The store pages draw each product photo 200 px (Survival) or 300 px (Neurohackers) wide, but the originals in attached_assets/ are 1024x1024 or
# 800x1200 JPEGs (about 145 KB each). This writes a WebP copy twice the drawn width (sharp on 2x screens) to attached_assets/thumbs/<same name>.webp,
# never larger than the original, and rewrites each product <img> to load it with its width/height, async decoding and (after the first row) lazy loading.
# The originals are not changed and stay in the repository; tools/assets/build-pages.cjs keeps them off the published site (THUMB_ORIGINALS).
# Usage: python3 tools/site-thumbnails.py            make missing thumbnails, update the pages
#        python3 tools/site-thumbnails.py --force    re-encode every thumbnail
#        python3 tools/site-thumbnails.py --check    change nothing; exit 1 if a page or thumbnail is out of date
# Adding a product: put its photo in attached_assets/, write <img src="attached_assets/<photo>" alt="..." style="..."> in the card, run this.   (needs Pillow)
import os,re,sys
from PIL import Image

ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
# page -> (thumbnail width in pixels = 2 x the max-width the page gives its product photos, how many leading photos are in the first screen and load at once)
PAGES={'store-survival.html':(400,2),'store-neurohackers.html':(600,2)}
ASSETS,THUMBS='attached_assets/','attached_assets/thumbs/'
QUALITY=82
IMG=re.compile(r'<img\b[^>]*>')
ATTR=re.compile(r'([a-zA-Z-]+)\s*=\s*"([^"]*)"')

def original_of(src):
    """The original photo for a product <img> src (which may already point at the thumbnail)."""
    if not src.startswith(THUMBS):return src
    stem=src[len(THUMBS):-len('.webp')]
    for ext in ('.jpg','.jpeg','.png','.JPG','.PNG'):
        if os.path.exists(os.path.join(ROOT,ASSETS+stem+ext)):return ASSETS+stem+ext
    raise SystemExit('No original photo for '+src)

def thumb_size(w,h,target):
    """Target width, widened by up to a few pixels until the height is a whole number: the thumbnail then has exactly the original's shape, so the page lays out the same."""
    if w<=target:return w,h
    t=target
    while t<w and (t*h)%w:t+=1
    return t,t*h//w

def make(original,width,force,check):
    thumb=THUMBS+os.path.splitext(os.path.basename(original))[0]+'.webp'
    path=os.path.join(ROOT,thumb)
    with Image.open(os.path.join(ROOT,original)) as im:
        size=thumb_size(im.width,im.height,width)
        stale=force or not os.path.exists(path)
        if not stale:
            with Image.open(path) as old:stale=old.size!=size
        if stale and not check:
            os.makedirs(os.path.dirname(path),exist_ok=True)
            im.convert('RGB').resize(size,Image.LANCZOS).save(path,'WEBP',quality=QUALITY,method=6)
    return thumb,size,stale

def rewrite(tag,thumb,size,lazy):
    attrs=[(k,v) for k,v in ATTR.findall(tag) if k not in ('width','height','loading','decoding')]
    out=[]
    for k,v in attrs:
        out.append((k,thumb if k=='src' else v))
        if k==('alt' if any(a=='alt' for a,_ in attrs) else 'src'):
            out+=[('width',str(size[0])),('height',str(size[1]))]+([('loading','lazy')] if lazy else [])+[('decoding','async')]
    return '<img '+' '.join('%s="%s"'%a for a in out)+'>'

def run(force=False,check=False):
    stale=[]
    for page,(width,eager) in PAGES.items():
        path=os.path.join(ROOT,page)
        with open(path,encoding='utf-8',newline='') as f:source=f.read()
        n=[0]
        def swap(m):
            tag=m.group(0);src=dict(ATTR.findall(tag)).get('src','')
            if not src.startswith(ASSETS):return tag          # the rotating banner and anything not a local product photo
            thumb,size,made=make(original_of(src),width,force,check)
            if made:stale.append(thumb)
            n[0]+=1
            return rewrite(tag,thumb,size,n[0]>eager)
        updated=IMG.sub(swap,source)
        if updated!=source:
            stale.append(page)
            if not check:
                with open(path,'w',encoding='utf-8',newline='') as f:f.write(updated)
        print('%s: %d product photos'%(page,n[0]))
    return stale

if __name__=='__main__':
    check='--check' in sys.argv
    stale=run('--force' in sys.argv,check)
    pages=[f for f in stale if f in PAGES];made=len(stale)-len(pages)
    summary='%d thumbnail(s)%s'%(made,', '+', '.join(pages) if pages else '')
    if check and stale:
        print('Out of date:',summary);sys.exit(1)
    print('Up to date.' if not stale else 'Updated: '+summary)
