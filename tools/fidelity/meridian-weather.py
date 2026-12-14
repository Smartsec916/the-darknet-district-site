"""Generate an equirectangular cloud layer in Blender, without baked lighting.
Run Blender -b --factory-startup -P tools/fidelity/meridian-weather.py.
"""
import bpy
import numpy as np
from pathlib import Path

W, H = 1536, 768
rng = np.random.default_rng(42011)
v, u = np.mgrid[0:H,0:W].astype('f')
u /= W
v /= H


def noise(x, y, nx, ny):
    """Smooth periodic value field. Only longitude wraps across a visible seam."""
    grid = rng.standard_normal((ny,nx), dtype='f')
    x, y = x*nx, y*ny
    i, j = np.floor(x).astype('i'), np.floor(y).astype('i')
    a, b = x-i, y-j
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    row = lambda k: grid[k%ny,i%nx]*(1-a)+grid[k%ny,(i+1)%nx]*a
    return (row(j)*(1-b)+row(j+1)*b).astype('f')


# Sheared jets carry thin filaments around vortices. Advect coordinates
# before sampling colour so the bands roll into each eye continuously.
x, y = u.copy(), v.copy()
eye = np.zeros_like(x)
for i in range(87):
    cx, cy = rng.random(), rng.uniform(.11,.89)
    r = rng.uniform(.006,.027)
    dx = ((u-cx+.5)%1-.5)/r
    dy = (v-cy)/r
    d = dx*dx+dy*dy
    a = (-1 if i%2 else 1)*3.75*np.exp(-d*.78)
    co, si = np.cos(a), np.sin(a)
    x += r*(dx*(co-1)-dy*si)
    y += r*(dy*(co-1)+dx*si)
    eye += np.exp(-d*6)*.23

plume = np.zeros_like(x)
for i in range(6):
    n = noise(x, y, 24<<i, 22<<i)
    x += noise(x,y,19<<i,16<<i)*(.005/(2**i))
    y += n*(.004/(2**i))
    plume += n*(.61**i)
edge = np.sin(np.pi*v)**.55
bands = noise(x,y,3,20)*.135 + noise(x,y,9,86)*.092 + noise(x,y,58,220)*.065
field = np.clip(.57+edge*(bands+.049*plume+eye),0,1)
colors = [[.14,.17,.22],[.29,.25,.26],[.54,.35,.26],[.71,.56,.42],[.87,.78,.64],[.96,.92,.84]]
rgba = np.ones((H,W,4),dtype='f')
for channel, values in enumerate(zip(*colors)):
    rgba[:,:,channel] = np.interp(field,np.linspace(0,1,len(values)),values)

image = bpy.data.images.new('Meridian weather',width=W,height=H,alpha=False)
image.pixels.foreach_set(rgba.reshape(-1))
image.file_format = 'JPEG'
bpy.context.scene.render.image_settings.quality = 91
image.filepath_raw = str(Path.cwd()/'work'/'fidelity'/'meridian-weather.jpg')
image.save()
