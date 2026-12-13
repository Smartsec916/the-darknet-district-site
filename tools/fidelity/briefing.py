"""Private briefing room and service portal, packed with aisle.py's shared trim sheet."""
from modules import panel, shaft, cable, finish


def build():
    # Inset rubber runners and two anchored hollow pedestals. The old tabletop
    # spans exactly 4 x 2.4, top at 860 mm. Keep chair centers at +/- 1.60.
    for x in (-1.29, 1.29):
        panel(x, 0, .065, .52, 1.65, .1, 'rubber', .026)
        panel(x, 0, .126, .45, 1.57, .066, 'steel', .012)
        panel(x, 0, .42, .34, 1.29, .54, 'graphite', .03)
        for sign in (-1, 1):
            panel(x, sign*.64, .44, .19, .03, .42, 'petrol', .012)
            for i in range(4):
                panel(x, sign*.66, .51-i*.045, .14, .018, .015, 'rubber')
        panel(x, 0, .7, .5, 1.83, .1, 'steel', .014)
    panel(0, 0, .56, 2.3, .15, .19, 'slate')
    panel(0, 0, .782, 3.99, 2.39, .097, 'graphite', .023)
    panel(0, 0, .831, 4.0, 2.4, .033, 'steel', .01)
    panel(0, 0, .851, 3.94, 2.34, .018, 'petrol', .006)
    panel(0, 0, .865, 3.69, .32, .025, 'graphite', .009)
    for x in (-1.42, -.71, 0, .71, 1.42):
        panel(x, 0, .88, .64, .205, .007, 'rubber')
        panel(x, .07, .886, .19, .021, .008, 'steel')
        for dx in (-.26, .26):
            shaft(x+dx, 0, .884, .012, .005, 'steel', n=6)
    for sign in (-1, 1):
        for j, x in enumerate((-1.4, 0, 1.4)):
            y=sign*1.60
            panel(x, sign*.8, .863, .93, .55, .006, 'rubber', .002)
            # Swivel chair, cast cruciform base with separate glide pads.
            for axis in (0, 1):
                panel(x, y, .064, .08 if axis else .63, .63 if axis else .08, .05, 'steel', .01)
                for d in (-.27, .27):
                    shaft(x+d*(1-axis), y+d*axis, .03, .043, .05, 'rubber', n=8)
            shaft(x, y, .195, .067, .25, 'graphite')
            shaft(x, y, .336, .039, .118, 'steel')
            panel(x, y, .41, .54, .54, .065, 'graphite', .018)
            panel(x, y, .467, .53, .505, .079, 'slate', .03)
            for d in (-.217, .217):
                panel(x+d, y+sign*.254, .683, .035, .055, .51, 'steel', .006, tilt=-sign*.13)
                panel(x+d*1.29, y, .544, .032, .047, .205, 'steel')
                panel(x+d*1.29, y, .66, .059, .36, .041, 'rubber', .01)
            panel(x, y+sign*.24, .76, .513, .073, .433, 'graphite', .02, tilt=-sign*.13)
            for k in range(3):
                panel(x, y+sign*(.18+k*.017), .625+k*.132, .47, .073, .117, 'petrol', .018, tilt=-sign*.13)
            panel(x, y+sign*.29, .883, .296, .015, .046, 'ochre', .005)
            # Small equipment on selected places only. No new interactions.
            if (j==2 and sign==1) or (j==0 and sign==-1):
                panel(x-.063, sign*.735, .884, .32, .23, .032, 'steel', .009)
                panel(x-.063, sign*.735, .902, .29, .204, .009, 'glass')
                shaft(x+.31, sign*.62, .934, .047, .145, 'slate')
                shaft(x+.31, sign*.62, 1.005, .051, .019, 'rubber')
    finish('briefing-table')

    # Slim suspended task light. A cable drops from its ceiling junction.
    for x in (-1.45, 1.45):
        panel(x, 0, 4.01, .38, .73, .105, 'steel', .009)
        for y in (-.24,.24):
            shaft(x, y, 3.56, .019, .885, 'steel', n=8)
    cable([(-1.31,0,3.98),(-1.3,0,3.69),(-1.09,.05,3.45),(-1.09,0,3.15)], .019, 'rubber')
    panel(0, 0, 3.116, 3.78, .57, .127, 'graphite', .028)
    for y in (-.282,.282):
        panel(0, y, 3.1, 3.45, .024, .053, 'ochre')
    for x in (-1.19, 0, 1.19):
        panel(x, 0, 3.046, 1.14, .46, .036, 'rubber', .009)
        for i in range(5):
            panel(x-.44+i*.22, 0, 3.029, .02, .45, .032, 'steel')
    finish('briefing-light')

    # Recessed connector cassettes and cable risers flanking the map wall.
    for s in (-1,1):
        for i in range(3):
            panel(0,s*3.53,.78+i*1.12,.15,1.27,1.087,'slate',.021)
            panel(.079,s*3.53,.82+i*1.12,.041,1.04,.89,'graphite',.015)
            for k in range(5):
                panel(.101,s*3.57,.72+i*1.12+k*.064,.018,.795,.031,'rubber')
        for j in range(3):
            y=s*(2.71+j*.066)
            shaft(.084,y,2.04,.028,4.05,'oxide' if j==1 else 'steel')
        for h in (.26,1.37,2.5,3.61):
            panel(.124,s*2.77,h,.04,.235,.07,'steel',.008)
        panel(.058,s*2.56,2.3,.123,.11,2.64,'graphite',.009)
    for z in (.94,3.66):
        panel(.056,0,z,.12,5.24,.12,'graphite',.013)
    finish('briefing-wall')

    # A static surround leaves the original 4 m opening clear on both sides.
    for s in (-1,1):
        y=s*2.135
        panel(0,y,1.59,.47,.25,3.18,'graphite',.025)
        panel(.245,y,1.68,.025,.137,2.83,'steel',.007)
        for h in (.18,.94,2.4,3.07):
            panel(.04,y,h,.49,.279,.155,'slate',.017)
            shaft(.291,y,h,.033,.019,'steel','x',6)
        for h in (.54,2.84):
            panel(.268,y,h,.025,.057,.34,'ochre')
    panel(0,0,3.145,.47,4.41,.088,'steel',.012)
    panel(.248,0,3.164,.047,3.94,.076,'graphite',.01)
    finish('briefing-jamb')
