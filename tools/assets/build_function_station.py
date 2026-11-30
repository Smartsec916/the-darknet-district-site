"""Build the Function inspection station in Blender 5.3 with exterior and cutaway scenes."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


OUT = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
empty_scene=bpy.context.scene


def material(name, color, metallic, roughness=.45, glow=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = glow
    return mat


steel = material("Gunmetal structural steel", (.095, .108, .12), .67)
armor = material("Charcoal ceramic armor", (.043, .052, .057), .42)
rib = material("Weathered steel trim", (.18, .19, .182), .72)
deck = material("Graphite deck plate", (.067, .076, .083), .27, .66)
olive = material("Patrol olive paint", (.12, .139, .09), .38)
ivory = material("Ivory institutional enamel", (.65, .65, .55), .17)
glass = material("Smoked blue glazing", (.019, .069, .093), .62, .21)
amber = material("Amber floor markings", (.49, .25, .044), .27)
lamp = material("White strip luminaire", (.86, .9, 1), .05, glow=3)
beacon = material("Amber approach beacon", (1, .21, .025), .06, glow=3)
screen = material("Blue terminal display", (.06, .31, .43), .1, glow=1.5)
fabric = material("Bunk upholstery", (.13, .16, .16), 0, .85)


def collection(name):
    return bpy.data.collections.new(name)


def block(group, name, p, dimensions, mat, bevel=.1):
    x, y, z = (d / 2 for d in dimensions)
    points = [(-x,-y,-z), (x,-y,-z), (x,y,-z), (-x,y,-z),
              (-x,-y,z), (x,-y,z), (x,y,z), (-x,y,z)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = p
    group.objects.link(obj)
    mesh.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("Machined corners", "BEVEL")
        edge.width, edge.segments = bevel, 2
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


def sign(group, label, p, size, mat=ivory, flat=False):
    curve = bpy.data.curves.new(label, "FONT")
    curve.body, curve.size, curve.align_x = label, size, "CENTER"
    curve.extrude = .012
    obj = bpy.data.objects.new(label, curve)
    group.objects.link(obj)
    obj.location = p
    if not flat:
        obj.rotation_euler.x = math.pi / 2
    curve.materials.append(mat)


def space(group, x, width, z, title, mat=steel):
    block(group, title + " floor", (x,1,z-.3),(width,14,.6),deck)
    block(group, title + " rear wall", (x,8,z+1.75),(width,.42,3.5),mat)
    block(group, title + " partition", (x-width/2,3,z+1.75),(.42,10,3.5),mat)
    sign(group,title,(x,-6.06,z-.04),.7)
    for side in (-1,1):
        block(group,"Wall light",(x+side*width*.29,7.73,z+2.9),(2.5,.1,.14),lamp,.025)


def terminal(group, x, y, z):
    block(group,"Terminal plinth",(x,y,z+.5),(1.35,.85,1),armor,.05)
    block(group,"Terminal display",(x,y-.45,z+1.13),(1.10,.08,.40),screen,.025)
    block(group,"Terminal work surface",(x,y,z+.98),(1.46,1,.14),rib,.04)


def crates(group, x, y, z, n):
    for i in range(n):
        a,b=x+i%3*1.45,y+i//3*1.3
        block(group,"Sealed cargo case",(a,b,z+.48),(1.25,1.05,.96),olive,.065)
        for dx in (-.45,.45):
            block(group,"Case band",(a+dx,b,z+.49),(.08,1.075,1),rib,.012)


def ship(group, x, y, z, patrol):
    paint = olive if patrol else rib
    body=block(group,"Patrol cutter" if patrol else "Player courier",(x,y,z+1.05),(4.6,8.8,1.75),paint,.48)
    body["display_only"]=True
    block(group,"Cockpit canopy",(x,y-1.45,z+2.15),(2.65,3.3,.72),glass,.28)
    for side in (-1,1):
        p=x+side*2.7
        block(group,"Engine nacelle",(p,y+.65,z+1),(1.32,6,1.23),armor,.28)
        block(group,"Thruster inset",(p,y+3.66,z+1),(.78,.09,.54),screen,.11)
        block(group,"Landing strut",(p,y-1.4,z+.35),(.23,.35,.72),rib,.035)


def bay(group, x, title, patrol):
    """Maintain the Meridian kit's 36 × 30 × 9 m bay and 20 × 7 m opening."""
    z=0
    slab=block(group,title+" | datum floor",(x,0,-.31),(36,30,.62),deck)
    slab["clear_bay_m"]=[36,30,9]
    slab["opening_m"]=[20,7]
    for side in (-1,1):
        block(group,"Mouth jamb",(x+side*14,-15.3,4.5),(8,.6,9),armor,.08)
        block(group,"Bay sidewall",(x+side*18,0,4.5),(.55,30,9),steel)
        block(group,"Guide strip",(x+side*6.3,-1,.013),(.15,22,.025),amber,.006)
        for y in (-11,-4,3,10):
            block(group,"Hangar rib",(x+side*17.62,y,4.5),(.22,.55,8.95),rib,.04)
            block(group,"Work light",(x+side*17.47,y,6.8),(.1,1.7,.16),lamp,.025)
        block(group,"Approach lamp",(x+side*10.7,-15.68,6.65),(.64,.17,.36),beacon,.03)
    block(group,"Mouth header",(x,-15.3,8),(20,.6,2),armor,.08)
    for side in (-1,1):
        block(group,"Rear wall around 3.2 m passage",(x+side*9.8,15.2,4.5),(16.4,.42,9),steel)
    block(group,"Personnel door lintel",(x,15.2,6.2),(3.2,.42,5.6),steel)
    sign(group,title,(x,-15.63,7.55),.86)
    sign(group,"PATROL" if patrol else "INSPECTION",(x,-10,.022),.95,amber,flat=True)
    ship(group,x,0,z,patrol)
    crates(group,x+11,7,0,4)
    terminal(group,x-12,10,0)
    if not patrol:
        for side in (-1,1):
            block(group,"Inspection gantry leg",(x+side*7.1,2,3.65),(.53,.74,7.3),amber)
        block(group,"Inspection gantry bridge",(x,2,7.25),(14.6,1.1,.52),amber)
        block(group,"Overhead ship scanner",(x,2,6.75),(3.5,1.2,.4),rib)
        block(group,"Inspection gantry status",(x,1.39,6.77),(2.9,.08,.11),screen,.015)


interior=collection("01 | Freight and patrol decks")
processing=collection("02 | Passenger inspection and holding")
crew=collection("03 | Staff and engineering")
control=collection("04 | Control and administration")
hull=collection("05 | Exterior armor, command tower and radiator stacks")

for x,title,patrol in [(-38,"H01  PLAYER PAD",False),(0,"H02  PATROL BERTH",True),(38,"H03  PATROL BERTH",True)]:
    bay(interior,x,title,patrol)
block(interior,"Inspection bays deck tie", (0,1,-.85),(114,32,.43),rib)
block(interior,"Personnel transfer landing",(0,18,-.2),(114,4.4,.4),deck)

for x,width,title in [(-44,25,"MANIFEST"),(-17,24,"PERSONNEL SCAN"),(8,23,"INTERVIEW / HOLDING"),
                      (31,21,"EVIDENCE / IMPOUND"),(49,15,"MEDICAL")]:
    space(processing,x,width,-5,title)
for x in (-50,-43,-36,4,10,49):
    terminal(processing,x,3,-5)
for x in (-22,-14):
    for dx in (-1.05,1.05):
        block(processing,"Walk-through scan standard",(x+dx,.9,-3.73),(.27,.55,2.54),rib)
    block(processing,"Walk-through scanner header",(x,.9,-2.55),(2.35,.55,.22),screen)
block(processing,"Bag inspection conveyor",(-17,4.7,-4.22),(8,.95,.58),armor)
for i in range(10):
    block(processing,"Bag conveyor roller",(-20.6+i*.79,4.7,-3.90),(.25,.88,.1),rib,.02)
for x in (13,16,34,38):
    for i in range(5):
        block(processing,"Holding or evidence cage upright",(x,1+i*.88,-3.52),(.08,.08,2.95),rib,.015)
    block(processing,"Secure bench",(x-1,5,-4.52),(1.7,.68,.24),rib)
crates(processing,25,4,-5,9)
block(processing,"Medical exam bed",(52,3,-4.34),(1.2,2.8,.3),ivory)

for x,width,title in [(-44,25,"CREW QUARTERS"),(-18,24,"MESS / LOCKERS"),(9,27,"MAINTENANCE"),(40,34,"POWER / LIFE SUPPORT")]:
    space(crew,x,width,-10,title)
for x in (-52,-47,-42,-37):
    for z in (-9.55,-8.45):
        block(crew,"Bunk frame",(x,4,z),(1.35,2.7,.29),steel)
        block(crew,"Bunk mattress",(x,4,z+.22),(1.25,2.45,.2),fabric)
    for dx in (-.63,.63):
        block(crew,"Bunk upright",(x+dx,5,-8.57),(.13,.13,2.7),rib)
for x in (-27,-23,-19,-15,-11):
    block(crew,"Mess table",(x,-.5,-9.08),(2.3,1.1,.17),rib)
    block(crew,"Crew locker",(x,6,-8.78),(1.5,.72,2.44),olive)
for x in (1,6,11,16):
    terminal(crew,x,3,-10)
crates(crew,-1,5,-10,9)
for x in (27,33,39,45,51):
    block(crew,"Life support unit",(x,3,-8.56),(4.4,4,2.88),rib,.45)
    block(crew,"Life support readout",(x,.96,-8.2),(1.5,.08,.5),screen)
for x in (-33,-30):
    block(crew,"Washroom stall divider",(x,6,-8.75),(.13,2.1,2.5),rib)
    block(crew,"Wash basin",(x+.7,6.7,-9.05),(1.15,.75,.25),ivory)
for group in (processing,crew):
    for obj in group.objects:
        obj.location.y -= 9.8
for z in (-10,-5,0,10):
    block(interior,"Lift landing plate",(55,-11,z-.14),(4.4,4.4,.28),deck)
    for side in (-1,1):
        block(interior,"Lift jamb",(55+side*1.72,-10.3,z+1.7),(.24,.38,3.4),rib)
    block(interior,"Lift header",(55,-10.3,z+3.5),(3.68,.38,.20),armor)
    block(interior,"Lift floor indicator",(55,-10.51,z+3.5),(.45,.07,.13),screen)

for x,width,title in [(-31,25,"ADMIN OFFICES"),(0,36,"FLIGHT CONTROL"),(32,26,"BRIEFING / WATCH")]:
    space(control,x,width,10,title)
    for dx in (-width*.29,-width*.10,width*.10,width*.29):
        terminal(control,x+dx,1.5,10)
for x in range(-14,15,4):
    block(control,"Traffic control display",(x,7.74,12),(3.5,.08,1.5),screen,.03)

block(hull,"Dorsal deck armor",(0,1,9.52),(117,34,1),armor,.28)
block(hull,"Ventral keel",(0,2,-12.1),(124,39,3.2),armor,.5)
block(hull,"Aft pressure hull",(0,17.5,0),(117,5,22.8),steel,.4)
block(hull,"Command riser",(0,4,14.45),(97,22,1.9),armor,.35)
block(hull,"Command tower roof",(0,6,16.3),(74,14,2.2),armor,.4)
block(hull,"Command tower identity face",(0,-7.23,14.68),(57,.4,4.1),steel,.2)
sign(hull,"THE FUNCTION",(0,-7.45,14.4),2.8)
sign(hull,"ORBITAL INSPECTION",(0,-7.45,13.15),.87)
for side in (-1,1):
    x=side*59
    block(hull,"Side armored buttress",(x,1,0),(7,36,23),armor,.48)
    block(hull,"Lower enclosed service deck",(side*30,-10.2,-5.77),(59,5.7,11.4),armor,.36)
    for i in range(7):
        panel=block(hull,"Sloped bumper armor",(side*(9+i*7.2),-13.9,-3.9),(5.4,7.5,.85),steel,.18)
        panel.rotation_euler.x=math.radians(53)
    for i in range(6):
        block(hull,"Radiator fin",(side*64,5+i*2,-4),(5.6,.38,9.2),rib,.065)
    for j in range(2):
        block(hull,"Antenna mast",(side*(24+j*6),6,19+j*1.2),(.38,.38,5+j*2),rib,.065)
        block(hull,"Mast signal light",(side*(24+j*6),6,21.5+j*2.2),(.34,.34,.32),beacon,.045)
    block(hull,"Upper façade windows",(side*39,-3,13.3),(14,.21,1.28),glass,.09)
    for i in range(5):
        x=side*(32+i*4.8)
        block(hull,"Raised hull service plate",(x,-8.2,10.1),(3.8,7.8,.16),steel,.055)
        block(hull,"Hull plate seam",(x,-10.6,10.2),(2.9,.13,.08),rib,.022)
    for y in (-10,-4,2,8,14):
        block(hull,"Buttress reinforcement",(side*62.5,y,0),(.49,1.45,16),steel,.18)
    block(hull,"Hull number plate",(side*54,-15.4,5.7),(4.2,.22,4.1),rib,.15)
    sign(hull,"01" if side<0 else "03",(side*54,-15.54,4.85),1.5)


def scene_view(name, groups, camera_location, light_energy):
    scene=bpy.data.scenes.new(name)
    for group in groups:
        scene.collection.children.link(group)
    scene.unit_settings.system="METRIC"
    world=bpy.data.worlds.new(name+" orbit")
    world.use_nodes=True
    world.node_tree.nodes.get("Background").inputs[0].default_value=(.019,.031,.052,1)
    world.node_tree.nodes.get("Background").inputs[1].default_value=.32
    scene.world=world
    studio=collection(name+" lighting")
    scene.collection.children.link(studio)
    camera=bpy.data.objects.new(name+" camera",bpy.data.cameras.new(name))
    studio.objects.link(camera)
    camera.location=camera_location
    camera.rotation_euler=(Vector((0,0,2))-camera.location).to_track_quat("-Z","Y").to_euler()
    camera.data.type="ORTHO"
    camera.data.ortho_scale=150
    camera.data.clip_end=500
    scene.camera=camera
    for label, position, energy, color, size in [
        ("Cool key",(-38,-76,59),light_energy,(.73,.83,1),55),
        ("Warm rim",(44,10,55),light_energy*.8,(1,.77,.51),40),
        ("Dock fill",(5,-65,3),light_energy*.55,(1,.92,.8),42),
    ]:
        light=bpy.data.lights.new(label,"AREA")
        light.energy,light.color,light.size=energy,color,size
        obj=bpy.data.objects.new(label,light)
        studio.objects.link(obj)
        obj.location=position
        obj.rotation_euler=(-obj.location).to_track_quat("-Z","Y").to_euler()
    scene.render.engine="CYCLES"
    scene.cycles.samples=14
    scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=1440,840
    scene.render.resolution_percentage=100
    return scene


def exploded(group, z):
    duplicate=collection("Exploded | "+group.name)
    for obj in group.objects:
        view=obj.copy()
        duplicate.objects.link(view)
        view.location.z+=z
    return duplicate


decks=(interior,processing,crew,control)
exterior=scene_view("01 · Function exterior",(*decks,hull),(83,-142,69),175000)
cutaway_decks=[exploded(group,z) for group,z in zip(decks,(0,-10,-17,9))]
cutaway=scene_view("02 · Exploded inspection cutaway",cutaway_decks,(38,-162,58),180000)
bpy.context.window.scene=exterior
bpy.data.scenes.remove(empty_scene)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"function-inspection-station.blend"))
for geometry,stem in [
    ((interior,hull),"function-patrol-station-exterior"),
    ((*decks,hull),"function-patrol-station-assembled"),
]:
    bpy.ops.object.select_all(action="DESELECT")
    for part in geometry:
        for obj in part.objects:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/(stem+".glb")),export_format="GLB",
                              use_selection=True,export_apply=True,export_extras=True,
                              export_animations=False,export_cameras=False,export_lights=False)
for scene,stem in [(exterior,"function-exterior"),(cutaway,"function-cutaway")]:
    bpy.context.window.scene=scene
    scene.render.filepath=str(OUT/(stem+".png"))
    bpy.ops.render.render(write_still=True)
