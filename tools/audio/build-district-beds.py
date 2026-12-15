"""Deterministic periodic audio, no source samples. Run from root with ffmpeg path."""
from pathlib import Path
import sys,subprocess
import numpy as np
rng=np.random.default_rng(4881)
sr=32000
length=16
t=np.arange(length*sr)/sr
def sine(f):
    return np.sin(t*(2*np.pi*round(f*length)/length))
def air(f,w):
    hz=np.fft.rfftfreq(len(t),1/sr)
    y=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*np.exp(-((hz-f)/w)**2)*(1-np.exp(-(hz/38)**2)))
    return y/np.std(y)
def impulse(at,tau=.3):
    dt=(t-at)%length
    return (1-np.exp(-dt*500))*np.exp(-dt/tau)
def save(name,a):
    out=Path('void-runner/assets/audio/ambience')/(name+'.ogg')
    a=a*.064/np.std(a)
    assert abs(a).max()<.95
    subprocess.run([sys.argv[1],'-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-map_metadata','-1','-c:a','libvorbis','-q:a','3',str(out)],input=a.astype('<f4').tobytes(),check=True)
y=air(110,65)+.48*air(410,280)+.25*sine(88.5)+.21*sine(177)
for at in [1.8,2.25,9.8,10.02,10.15,13.6]:
    y+=impulse(at,.43)*(2.4*sine(138)+1.3*sine(333.5))+impulse(at,.06)*air(1110,900)*1.42
save('salvage-press',y*(.9+.15*sine(.3125)))
y=air(128,85)*(.72+.17*sine(.25))+.35*air(1050,760)*(.72+.31*sine(.375)+.22*sine(.5))
for at in rng.uniform(0,16,39):
    y+=impulse(at,.12)*air(rng.uniform(330,900),215)*.5
save('quay-wash',y)
y=air(105,45)+.25*air(620,270)+.41*sine(74.25)+.32*sine(74.5)
for at in [2.45,10.7]:
    y+=impulse(at,.79)*(2.2*sine(83)+.85*sine(169))+impulse(at+.18,.62)*air(520,370)*.7
save('berth-pressure',y)
