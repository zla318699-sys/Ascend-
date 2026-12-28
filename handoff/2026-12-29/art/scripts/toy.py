import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
STYLE='clay'
def srgb(h,a=1):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(a,)
def reset(style):
    global STYLE; STYLE=style; _M.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'
    sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.max_bounces=6; sc.cycles.diffuse_bounces=3; sc.cycles.glossy_bounces=3; sc.cycles.transmission_bounces=4; sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False
    sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.look='None'
    sc.render.film_transparent=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); sc.world=w
    return sc
_M={}
def world(top,bot,s=1.0):
    w=bpy.context.scene.world
    try: w.use_nodes=True
    except Exception: pass
    nt=w.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputWorld'); b=nt.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value=s
    tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=srgb(bot); r.color_ramp.elements[1].color=srgb(top)
    nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs[0]); nt.links.new(b.outputs[0],o.inputs[0])
def mat(c,rough=None,coat=None,em=0,kind=None,sss=None):
    k=(c,rough,coat,em,kind,sss,STYLE)
    if k in _M: return _M[k]
    m=bpy.data.materials.new(str(k)); 
    try: m.use_nodes=True
    except Exception: pass
    nt=m.node_tree; b=nt.nodes.get('Principled BSDF'); I=b.inputs
    I['Base Color'].default_value=srgb(c)
    clay=STYLE=='clay' and kind!='gloss'
    I['Roughness'].default_value=rough if rough is not None else (.72 if clay else .3)
    I['Subsurface Weight'].default_value=sss if sss is not None else (.12 if clay else .22)
    I['Subsurface Radius'].default_value=(.35,.2,.15); I['Subsurface Scale'].default_value=.25
    if clay:
        I['Specular IOR Level'].default_value=.35
        tc=nt.nodes.new('ShaderNodeTexCoord'); n1=nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=2.4; n1.inputs['Detail'].default_value=2
        n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=14; n2.inputs['Detail'].default_value=3
        wv=nt.nodes.new('ShaderNodeTexWave'); wv.wave_type='RINGS'; wv.inputs['Scale'].default_value=5; wv.inputs['Distortion'].default_value=6; wv.inputs['Detail'].default_value=1; wv.inputs['Detail Scale'].default_value=.6
        geo=nt.nodes.new('ShaderNodeNewGeometry')
        def mth(op,a,bv):
            x=nt.nodes.new('ShaderNodeMath'); x.operation=op
            for i,v in enumerate((a,bv)):
                if hasattr(v,'default_value'): nt.links.new(v,x.inputs[i])
                else: x.inputs[i].default_value=v
            return x.outputs[0]
        for n in (n1,n2,wv): nt.links.new(geo.outputs['Position'],n.inputs['Vector'])
        gate=mth('GREATER_THAN',n1.outputs[0],.56)
        h=mth('ADD',mth('MULTIPLY',n1.outputs[0],1.0),mth('ADD',mth('MULTIPLY',n2.outputs[0],.22),mth('MULTIPLY',mth('MULTIPLY',wv.outputs[1],gate),.035)))
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.12
        nt.links.new(h,bp.inputs['Height']); nt.links.new(bp.outputs[0],I['Normal'])
    else:
        I['Coat Weight'].default_value=coat if coat is not None else .55; I['Coat Roughness'].default_value=.12
    if em: I['Emission Color'].default_value=srgb(c); I['Emission Strength'].default_value=em
    _M[k]=m; return m
def _add(me,name,m,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1),smooth=True,parent=None):
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=sc
    if m: me.materials.append(m if not isinstance(m,str) else mat(m))
    if smooth and hasattr(me,'polygons'):
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if parent: o.parent=parent
    return o
def grp(loc=(0,0,0),rot=(0,0,0),s=1):
    e=bpy.data.objects.new('g',None); bpy.context.collection.objects.link(e); e.location=loc; e.rotation_euler=rot; e.scale=(s,s,s); return e
def box(w,d,h,r,c,loc=(0,0,0),rot=(0,0,0),p=None,puff=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
    r=min(r,min(w,d,h)*.499); bmesh.ops.bevel(bm,geom=list(bm.edges),offset=r,offset_type='OFFSET',segments=8,profile=.5,affect='EDGES')
    if puff:
        bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>min(w,d,h)*.3],cuts=12,use_grid_fill=True)
        for v in bm.verts:
            x,y,z=v.co.x/(w/2),v.co.y/(d/2),v.co.z/(h/2)
            if h<=min(w,d)*1.01: v.co.z+=math.copysign(puff*max(0,(1-x*x))*max(0,(1-y*y)),z)*(abs(z)>.6)
            elif d<=min(w,h): v.co.y+=math.copysign(puff*max(0,(1-x*x))*max(0,(1-z*z)),y)*(abs(y)>.6)
    me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return _add(me,'box',c,loc,rot,parent=p)
def cyl(r,h,b,c,loc=(0,0,0),rot=(0,0,0),p=None,r2=None,dome=0,seg=72):
    # lathe profile with rounded edges
    r2=r if r2 is None else r2; b=min(b,h*.499,min(r,r2)*.99); P=[(0,-h/2)]
    for i in range(9): a=-math.pi/2+i*math.pi/16; P.append((r-b+b*math.cos(a),-h/2+b+b*math.sin(a)))
    for i in range(9): a=i*math.pi/16; P.append((r2-b+b*math.cos(a),h/2-b+b*math.sin(a)))
    for i in range(1,8): t=1-i/8; P.append(((r2-b)*t,h/2+dome*(1-t*t)))
    P.append((0,h/2+dome)); return lathe(P,c,loc,rot,p,seg)
def lathe(P,c,loc=(0,0,0),rot=(0,0,0),p=None,seg=72):
    V=[];F=[]
    for (r,z) in P:
        for i in range(seg): a=2*math.pi*i/seg; V.append((max(r,1e-4)*math.cos(a),max(r,1e-4)*math.sin(a),z))
    for j in range(len(P)-1):
        for i in range(seg): F.append((j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i))
    me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); me.update(); return _add(me,'lathe',c,loc,rot,parent=p)
def ball(r,c,loc=(0,0,0),sc=(1,1,1),rot=(0,0,0),p=None):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=48,v_segments=28,radius=r); me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); return _add(me,'ball',c,loc,rot,sc,parent=p)
def tube(pts,r,c,p=None,closed=False,loc=(0,0,0),res=16,taper=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=8; cu.resolution_u=res; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=closed
    for i,(b,q) in enumerate(zip(sp.bezier_points,pts)):
        b.co=q; b.handle_left_type=b.handle_right_type='AUTO'
        if taper: b.radius=taper[i]
    o=_add(cu,'tube',c,loc,smooth=False,parent=p)
    if not closed:
        for i in (0,-1): ball(r*(taper[i] if taper else 1),c,Vector(pts[i])+Vector(loc),p=p)
    return o
def blob(balls,c,loc=(0,0,0),p=None,res=.08,flat=None):
    mb=bpy.data.metaballs.new('m'); mb.resolution=res; mb.render_resolution=res; mb.threshold=.35
    for (x,y,z,r) in balls: e=mb.elements.new(); e.co=(x,y,z); e.radius=r*1.45; e.stiffness=2
    o=bpy.data.objects.new('mb'+str(random.random()),mb); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    if flat is not None:
        for v in me.vertices: v.co.z=max(v.co.z,flat)
    me.materials.clear(); return _add(me,'blob',c,loc,parent=p)
def extr(pts,h,b,c,loc=(0,0,0),rot=(0,0,0),p=None,holes=()):
    """2D outline (list of (x,y)) extruded and rounded"""
    cu=bpy.data.curves.new('e','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(h/2-b,0.001); cu.bevel_depth=b; cu.bevel_resolution=6; cu.offset=-b
    for P in (pts,)+tuple(holes):
        sp=cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.use_cyclic_u=True
        for q,(x,y) in zip(sp.points,P): q.co=(x,y,0,1)
    o=bpy.data.objects.new('e',cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear()
    r=_add(me,'extr',c,loc,rot,parent=p)
    try: me.set_sharp_from_angle(angle=math.radians(40))
    except Exception: pass
    return r
def rpoly(P,r,n=8):
    """round the corners of a polygon"""
    out=[];N=len(P)
    for i in range(N):
        a,b,c=Vector(P[i-1]),Vector(P[i]),Vector(P[(i+1)%N]); u=(a-b).normalized(); v=(c-b).normalized(); ang=u.angle(v); t=min(r/math.tan(ang/2),(a-b).length*.48,(c-b).length*.48); s=b+u*t; e=b+v*t
        for k in range(n+1): q=k/n; out.append(tuple((1-q)**2*s+2*q*(1-q)*b+q*q*e))
    return out
def star(R,r,n=5,rot=math.pi/2): return [((R if i%2==0 else r)*math.cos(rot+i*math.pi/n),(R if i%2==0 else r)*math.sin(rot+i*math.pi/n)) for i in range(2*n)]
def sun(elev,az,s,c='#fff2df',ang=18):
    l=bpy.data.lights.new('sun','SUN'); l.energy=s; l.angle=math.radians(ang); l.color=srgb(c)[:3]; o=bpy.data.objects.new('sun',l); bpy.context.collection.objects.link(o); o.rotation_euler=(math.radians(90-elev),0,math.radians(az)); return o
def area(loc,to,size,e,c='#ffffff'):
    l=bpy.data.lights.new('a','AREA'); l.shape='DISK'; l.size=size; l.energy=e; l.color=srgb(c)[:3]; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
class Cam:
    """orthographic camera; px coordinates of a phone picture of w x h points"""
    def __init__(s,w,h,elev=50,u=50,k=3):
        s.w,s.h,s.u=w,h,u; s.e=math.radians(elev); c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='HORIZONTAL'; c.ortho_scale=w/u; c.clip_end=500; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
        d=60; o.location=(0,-d*math.cos(s.e),d*math.sin(s.e)); o.rotation_euler=(math.pi/2-s.e,0,0); sc=bpy.context.scene; sc.camera=o; sc.render.resolution_x=round(w*k); sc.render.resolution_y=round(h*k); sc.render.resolution_percentage=100
    def at(s,px,py,z=0): return Vector(((px-s.w/2)/s.u,((s.h/2-py)/s.u-z*math.cos(s.e))/math.sin(s.e),z))
    def px(s,v): return (v[0]*s.u+s.w/2, s.h/2-(v[1]*math.sin(s.e)+v[2]*math.cos(s.e))*s.u)
def shot(path,spp=64):
    sc=bpy.context.scene; sc.cycles.samples=spp; sc.render.filepath=path; B=os.environ.get('BORDER')
    if B: sc.render.use_border=True; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=[float(v) for v in B.split(',')]
    bpy.ops.render.render(write_still=True)
def catcher(z=0):
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,z)); o=bpy.context.object; o.is_shadow_catcher=True; return o
