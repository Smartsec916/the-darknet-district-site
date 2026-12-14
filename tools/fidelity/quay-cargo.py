"""Freight for Two Sides of Faith. Two separate drops with existing deck pivots.
Use Blender in background mode. Append -- --loam for the greenhouse half.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path.cwd()/'tools'/'fidelity'))
from modules import panel, shaft, cable, publish, report

living = '--loam' in sys.argv
for side in (-1,1):
    x = .56*side
    if living:
        for i,y in enumerate((10.4,12,13.6)):
            # Compression cage, gasketed foot, tension straps and pressure cap.
            shaft(x,y,1.98,.434,1.32,'moss',n=20)
            for z,r,h,c in ((1.315,.486,.11,'graphite'),(1.39,.466,.05,'rubber'),
                              (1.62,.45,.043,'steel'),(2.45,.45,.043,'steel'),
                              (2.61,.457,.078,'rubber'),(2.698,.502,.11,'slate'),
                              (2.758,.388,.032,'petrol'),(2.79,.17,.05,'steel')):
                shaft(x,y,z,r,h,c,n=20)
            for a in (-1,1):
                for b in (-1,1):
                    panel(x+a*.314,y+b*.317,1.99,.054,.06,1.34,'graphite',.008)
                    panel(x+a*.314,y+b*.317,2.57,.087,.086,.15,'ochre',.011)
                panel(x,y+a*.454,2.6,.103,.08,.245,'slate',.008)
                shaft(x,y+a*.502,2.6,.037,.025,'steel','y',8)
            panel(x+side*.426,y,2.17,.1,.59,.238,'graphite',.017)
            shaft(x,y,2.84,.091,.067,'hazard',n=8)
            cable([(x-.21,y-.2,2.77),(x-.21,y-.2,2.835),(x+.21,y-.2,2.835),(x+.21,y-.2,2.77)],.021,'steel')
    else:
        # Riveted wafer carrier with gasket, stacking ribs and flush latches.
        panel(x,5.4,1.69,.94,1.68,.86,'petrol',.055)
        for z in (1.31,1.938,2.10):
            panel(x,5.4,z,.968,1.71,.08,'graphite',.022)
        for y in (4.73,5.16,5.64,6.07):
            panel(x,y,1.73,.98,.091,.91,'slate',.014)
            panel(x+side*.52,y,1.92,.065,.138,.2,'steel',.018)
            panel(x+side*.558,y,1.93,.035,.082,.123,'rubber')
        # Three strapped courses of ingots on runners.
        for a in (-1,1):
            panel(x+a*.31,7.05,1.29,.14,1.15,.06,'graphite')
        for i in range(3):
            for j in (-1,0,1):
                panel(x+.299*j,7.05,1.415+i*.193,.287,1.1,.19,'steel',.016)
        for a in (-1,1):
            panel(x,7.05+a*.335,1.59,.925,.065,.653,'graphite',.009)
            panel(x+side*.47,7.05+a*.335,1.66,.027,.083,.09,'ochre')
        # Windings and two flanges on an upright spool.
        y=8.6
        shaft(x,y,1.84,.377,1.066,'oxide',n=24)
        for k in range(18):
            shaft(x,y,1.34+k*.057,.394,.046,'ochre' if k in (3,16) else 'oxide',n=20)
        for z in (1.314,2.368):
            shaft(x,y,z,.46,.084,'slate',n=24)
            shaft(x,y,z,.178,.107,'steel',n=16)
        shaft(x,y,2.426,.129,.018,'rubber')
        for a in (-1,1):
            panel(x+a*.395,y,1.85,.035,.112,1.02,'graphite')
publish('quay-loam' if living else 'quay-wafer', 10500)
print(report)
