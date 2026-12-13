"""Deterministic 4x4 PBR trim atlas. Colours authored as sRGB bytes, data maps linear."""
import bpy
import numpy as np
from pathlib import Path

# paint, roughness, exposed metal fraction
swatches = {
    'cement': ((109,107,102), .85, 0), 'tar': ((71,76,78), .4, 0),
    'petrol': ((44,75,76), .59, 0), 'steel': ((151,154,153), .41, .93),
    'oxide': ((117,72,50), .78, .06), 'glass': ((22,48,56), .12, .24),
    'rubber': ((29,32,33), .89, 0), 'poly': ((180,178,153), .54, 0),
    'graphite': ((65,73,80), .48, .57), 'ochre': ((213,131,43), .57, 0),
    'hazard': ((230,160,56), .59, 0), 'vermilion': ((154,49,29), .46, 0),
    'amber': ((254,187,104), .32, 0), 'ice': ((154,238,251), .3, 0),
    'moss': ((118,131,99), .5, 0), 'slate': ((95,104,109), .8, 0)
}


def bake(folder, tile=256):
    rng=np.random.default_rng(1224)
    y,x=np.mgrid[:tile,:tile]/tile

    def noise(grid,rows=None):
        rows=rows or grid
        z=rng.standard_normal((rows+1,grid+1))
        u,v=x*grid,y*rows
        i,j=u.astype(int),v.astype(int)
        a,b=u-i,v-j
        a=a*a*(3-2*a)
        b=b*b*(3-2*b)
        return ((1-a)*z[j,i]+a*z[j,i+1])*(1-b)+((1-a)*z[j+1,i]+a*z[j+1,i+1])*b

    maps={key:np.zeros((4*tile,4*tile,3)) for key in ['base','normal','mr','light']}
    for idx,(name,(colour,rough,metal)) in enumerate(swatches.items()):
        a,b=divmod(idx,4)
        region=np.s_[a*tile:(a+1)*tile,b*tile:(b+1)*tile,:]
        grain=noise(tile)
        cloud=noise(4)*.5+noise(9)*.27+noise(32)*.18+noise(87)*.12
        runs=noise(62,4)*.44+noise(170,6)*.27
        pits=grain<-1.7
        grit=cloud*.55+grain*.23+runs*.19
        base=np.ones((*x.shape,3))*colour
        height=grit*.18
        if name in ('cement','slate','tar'):
            grit=cloud+grain*.45+runs*.34-pits*1.5
            height=grit*.26+noise(70)*.14
            if name=='slate':
                height*=.25
                grit*=.56
            if name=='tar':
                pools=np.clip(.55+noise(5)*.8+cloud*.4,0,1)
                rough=.76-.56*pools
                height*=1-pools*.87
                base*=1-pools[:,:,None]*.36
                cracks=np.abs(noise(6)+noise(33)*.16+noise(120)*.042)<.024
                height-=cracks*.4
                grit-=cracks*1.6
        elif name=='steel':
            brush=noise(4,tile)
            grit+=brush*.35
            height+=brush*.045
        elif name=='glass':
            height*=.04
        elif name in ('amber','ice'):
            maps['light'][region]=base/255
            # A switched-off diffuser is grey. Only the separate light map carries lamp colour.
            base[:]=[127,127,127]
            height*=.03
        elif name!='rubber':
            if name=='hazard':
                base[(x*5-y*1.3)%1<.51]=[30,35,39]
            chipped=(cloud+runs*.21+grain*.16)>(.37 if name=='oxide' else .92)
            scratches=np.zeros_like(x,dtype=bool)
            for _ in range(17):
                u,v=rng.random(2)
                scratches|=(np.abs(y-v-rng.normal()*(x-u))<.00135)&(np.abs(x-u)<rng.uniform(.005,.1))
            base[chipped]=[98,66,49]
            base[scratches]=[137,135,126]
            height-=chipped*.18+scratches*.26
            metal=np.where(scratches,.8,metal)
        grime=np.clip(.16*grit-.09*runs-.16*(1-y)**6,-.65,.6)
        maps['base'][region]=base*(1+grime[:,:,None])/255
        dy,dx=np.gradient(height)
        norm=np.stack([-dx,-dy,np.ones_like(x)*.62],-1)
        maps['normal'][region]=.5+.5*norm/np.linalg.norm(norm,axis=2,keepdims=True)
        maps['mr'][region]=np.stack([np.ones_like(x),np.clip(rough+grit*.08,.09,.99),metal+0*x],-1)

    mat=bpy.data.materials.new('District | shared trim')
    mat.use_nodes=True
    tree=mat.node_tree
    shader=tree.nodes.get('Principled BSDF')
    link=tree.links.new
    for key,data in maps.items():
        img=bpy.data.images.new('district-'+key,width=tile*4,height=tile*4,alpha=False)
        if key in ('normal','mr'):
            img.colorspace_settings.name='Non-Color'
        # 4 px gutters also protect oblique UVs on the first mip levels.
        for a in range(4):
            for b in range(4):
                block=data[a*tile:(a+1)*tile,b*tile:(b+1)*tile]
                block[:]=np.pad(block[4:-4,4:-4],((4,4),(4,4),(0,0)),mode='edge')
        pixels=np.ones((*data.shape[:2],4),np.float32)
        pixels[:,:,:3]=np.clip(data,0,1)
        img.pixels.foreach_set(pixels.ravel())
        img.filepath_raw=str(folder/(key+'.png'))
        img.file_format='PNG'
        img.save()
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=img
        col=tex.outputs['Color']
        if key=='base':
            link(col,shader.inputs['Base Color'])
        if key=='normal':
            bump=tree.nodes.new('ShaderNodeNormalMap')
            link(col,bump.inputs['Color'])
            link(bump.outputs[0],shader.inputs['Normal'])
        if key=='mr':
            split=tree.nodes.new('ShaderNodeSeparateColor')
            link(col,split.inputs[0])
            link(split.outputs[1],shader.inputs['Roughness'])
            link(split.outputs[2],shader.inputs['Metallic'])
        if key=='light':
            link(col,shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=1.65
    return mat
