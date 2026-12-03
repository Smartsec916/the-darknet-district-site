"""Build the NULL and Low Quay counters in an isolated Blender process."""
import math
from pathlib import Path
import bpy

out = Path(__file__).resolve().parents[2] / "void-runner/assets/models/bars"
out.mkdir(exist_ok=True, parents=True)

def material(name, color, metal=0, rough=.45, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    if glow:
        bs.inputs["Emission Color"].default_value = (*color, 1)
        bs.inputs["Emission Strength"].default_value = glow
    return m

def finish(name, mat, bevel=0):
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    if bevel:
        b = o.modifiers.new("Machined edges", "BEVEL")
        b.width, b.segments = bevel, 2
        bpy.ops.object.modifier_apply(modifier=b.name)
    return o

def box(name, xyz, size, mat, bevel=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    bpy.context.object.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, mat, bevel)

def tube(name, xyz, radius, height, mat, horizontal=False):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=height, location=xyz)
    o=finish(name, mat, .004)
    if horizontal:
        o.rotation_euler.y=math.pi/2

for venue, width in [("null",6.8),("low-quay",5.4)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    frame=material("Brushed graphite",(.065,.068,.083),.73)
    top=material("Honed basalt",(.115,.105,.128),.18,.27)
    brass=material("Worn brass",(.43,.24,.095),.72)
    face=material("Oxblood enamel" if venue=="null" else "Aubergine enamel",
                  (.17,.044,.065) if venue=="null" else (.14,.054,.18),.34)
    violet=material("Violet diffuser",(.24,.018,.92),0,.31,2)
    glass=material("Bottle glass",(.038,.19,.155),.24,.19)
    label=material("Paper labels",(.64,.56,.39),0,.77)
    box("Kick plate",(0,0,.09),(width-.13,.61,.18),frame)
    box("Service cabinet",(0,0,.54),(width-.08,.65,.87),frame)
    box("Bullnose bartop",(0,0,1.055),(width,.84,.105),top,.035)
    for i in range(6):
        x=(i-2.5)*(width-.16)/6
        box("Pressed enamel fascia",(x,-.338,.56),((width-.24)/6-.035,.045,.69),face)
        for j in range(3):
            box("Stamped louvre",(x,-.368,.34+j*.065),((width-.24)/12,.025,.016),frame,.003)
    box("Recessed channel",(0,-.347,.945),(width-.12,.06,.09),frame)
    box("Under-counter violet strip",(0,-.382,.945),(width-.25,.018,.031),violet,.004)
    tube("Guest footrail",(0,-.46,.18),.03,width-.32,brass,True)
    for x in [-width*.38,0,width*.38]:
        box("Rail bracket",(x,-.38,.18),(.05,.19,.045),brass)
    for x in [-width*.31,width*.30]:
        box("Service tray",(x,.08,1.12),(.70,.37,.026),brass)
        for j in range(3):
            bx=x+(j-1)*.17
            tube("Bottle",(bx,.1,1.24),.05,.22,glass)
            tube("Bottle shoulder",(bx,.1,1.354),.04,.025,glass)
            tube("Bottle neck",(bx,.1,1.395),.021,.08,glass)
            tube("Bottle seal",(bx,.1,1.44),.024,.022,brass)
            tube("Bottle label",(bx,.1,1.23),.051,.074,label)
    for x in [-.19,.19]:
        tube("Tap column",(x,.19,1.28),.036,.35,brass)
        box("Tap spout",(x,.13,1.39),(.05,.15,.044),brass)
        box("Ceramic handle",(x,.19,1.49),(.053,.048,.14),face)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.join()
    bpy.context.object.name=venue+"-service-bar"
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(venue+".glb")),export_format='GLB')
