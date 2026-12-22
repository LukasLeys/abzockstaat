# Fotorealistische Buchaufnahmen. Aufruf: python buch.py <Szene> <Breite> <Höhe> <Samples>
import bpy,sys,math,random
from mathutils import Vector
import os;D=os.path.dirname(os.path.abspath(__file__))+'/'
os.makedirs(D+'ren',exist_ok=True)
name,RW,RH,SP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
W,H,T=1.35,2.10,.28   # Dezimeter
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;col=sc.collection
def mat(n,c=None,tex=None,rough=.5,coat=0,bump=None,bs=.0):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    b.inputs['Roughness'].default_value=rough
    if coat:b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.25
    if c:b.inputs['Base Color'].default_value=(*c,1)
    if tex:
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(tex,check_existing=True);L.new(i.outputs['Color'],b.inputs['Base Color'])
    if bump:
        t=N.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=bump;t.inputs['Detail'].default_value=4;q=N.new('ShaderNodeBump');q.inputs['Strength'].default_value=bs;q.inputs['Distance'].default_value=.004
        L.new(t.outputs[0],q.inputs['Height']);L.new(q.outputs['Normal'],b.inputs['Normal'])
    return m
def seitenmat(farbe=(.93,.90,.83),achse=1):
    m=mat('Schnitt',farbe,rough=.85);N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    c=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');s=[1.2,1.2,1.2];s[achse]=230;mp.inputs['Scale'].default_value=s
    t=N.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=1;t.inputs['Detail'].default_value=2;r=N.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position=.34;r.color_ramp.elements[0].color=(farbe[0]*.62,farbe[1]*.6,farbe[2]*.56,1);r.color_ramp.elements[1].position=.56;r.color_ramp.elements[1].color=(*farbe,1)
    L.new(c.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],t.inputs['Vector']);L.new(t.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color']);return m
def mesh(n,v,f,m,smooth=False):
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new(n,me);col.objects.link(o)
    if m:me.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def box(n,a,b,m,bev=0,seg=2):
    x0,y0,z0=a;x1,y1,z1=b
    o=mesh(n,[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=seg
    return o
M={}
def buch(k='a',loc=(0,0,0),rot=(0,0,0),w=W,h=H,t=T,plain=None):
    """steht aufrecht: x Breite (Rücken bei 0), y Dicke (Vorderseite bei -y), z Höhe"""
    key=plain and 'p'+str(plain) or k
    if key not in M:M[key]=mat(key,c=plain,rough=.55,bump=900,bs=.08) if plain else mat(key,tex=D+f'cov/wrap_{k}.png',rough=.5,coat=.08,bump=1400,bs=.05)
    if 's' not in M:M['s']=seitenmat()
    # Profil des Umschlags im Grundriss: Rückseite, runder Rücken, Vorderseite
    P=[];r=.035;n=10
    P.append((w,t/2));P.append((.09,t/2));P.append((.06,t/2-.006))
    P.append((r,t/2))
    for i in range(1,n):
        a=math.pi/2+math.pi/2*i/n;P.append((r+r*math.cos(a),t/2-r+r*math.sin(a)))
    for i in range(0,9):
        y=(t/2-r)*(1-i/4);P.append((-.012*(1-((i-4)/4)**2),y))
    for i in range(1,n):
        a=math.pi+math.pi/2*i/n;P.append((r+r*math.cos(a),-t/2+r+r*math.sin(a)))
    P.append((r,-t/2));P.append((.06,-t/2+.006));P.append((.09,-t/2));P.append((w,-t/2))
    s=[0]
    for i in range(1,len(P)):s.append(s[-1]+math.dist(P[i],P[i-1]))
    back=next(i for i,q in enumerate(P) if q==(r,t/2));front=len(P)-4
    # u: Rückseite 0..1350, Rücken 1350..1630, Vorderseite 1630..2980
    def u(i):
        if i<=back:return (1350/2980)*(s[i]/s[back])
        if i>=front:return (1630+1350*(s[i]-s[front])/(s[-1]-s[front]))/2980
        return (1350+280*(s[i]-s[back])/(s[front]-s[back]))/2980
    v=[(x,y,0) for x,y in P]+[(x,y,h) for x,y in P];n2=len(P);f=[(i,i+1,n2+i+1,n2+i) for i in range(n2-1)]
    o=mesh('Umschlag',v,f,M[key],True);uv=o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices:
            vi=o.data.loops[li].vertex_index;uv.data[li].uv=(u(vi%n2),0 if vi<n2 else 1)
    q=o.modifiers.new('s','SOLIDIFY');q.thickness=.026;q.offset=-1;q=o.modifiers.new('b','BEVEL');q.width=.006;q.segments=3;q.limit_method='ANGLE';q.angle_limit=.9
    b=box('Block',(.03,-t/2+.028,.03),(w-.035,t/2-.028,h-.03),M['s'])
    e=bpy.data.objects.new('Buch',None);col.objects.link(e);o.parent=e;b.parent=e;e.location=loc;e.rotation_euler=[math.radians(a) for a in rot];return e
def flaeche(size,loc,ziel,power,farbe=(1,1,1),sy=None):
    l=bpy.data.lights.new('L','AREA');l.energy=power;l.size=size;l.color=farbe
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('L',l);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(ziel)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def sonne(rot,st,ang=.6,farbe=(1,.96,.9)):
    l=bpy.data.lights.new('S','SUN');l.energy=st;l.angle=math.radians(ang);l.color=farbe;o=bpy.data.objects.new('S',l);col.objects.link(o);o.rotation_euler=[math.radians(a) for a in rot];return o
def kamera(loc,ziel,mm=70,f=None,fd=None,roll=0):
    c=bpy.data.cameras.new('K');c.lens=mm;o=bpy.data.objects.new('K',c);col.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(ziel)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if f:c.dof.use_dof=True;c.dof.aperture_fstop=f;c.dof.focus_distance=fd or (Vector(ziel)-Vector(loc)).length
    sc.camera=o;return c
def welt(s,c=(1,1,1)):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=s
def boden(catcher=True,c=(.9,.9,.89),z=0,size=60):
    o=box('Boden',(-size,-size,z-.1),(size,size,z),mat('Boden',c,rough=.75))
    if catcher:o.is_shadow_catcher=True;sc.render.film_transparent=True
    return o
random.seed(7)
def studio(k=1,ziel=(.6,0,1)):
    flaeche(4,(-5,-5,6),ziel,520*k);flaeche(3,(5.5,-3,3.5),ziel,130*k);flaeche(4,(1,5,6),ziel,240*k)
exec(open(D+'szenen.py').read())
SZ[name]()
r=sc.render;r.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=SP;sc.cycles.use_denoising=True;sc.cycles.max_bounces=8;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.02
r.resolution_x=RW;r.resolution_y=RH;r.resolution_percentage=100;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA' if r.film_transparent else 'RGB'
sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=EXP[0];r.filepath=D+f'ren/{name}.png';bpy.ops.render.render(write_still=True)

if MASKE and '--ohne' not in sys.argv:
    def em(n,c):
        m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;N.clear();e=N.new('ShaderNodeEmission');e.inputs[0].default_value=(c,c,c,1);o=N.new('ShaderNodeOutputMaterial');m.node_tree.links.new(e.outputs[0],o.inputs[0]);return m
    h,s=em('h',1),em('s',0)
    for o in list(col.objects):
        if o.type=='LIGHT':o.hide_render=True
        elif o.type=='MESH':
            z=h if any(o.name.startswith(k) for k in MASKE) else s
            o.data.materials.clear();o.data.materials.append(z)
    welt(0);sc.view_settings.exposure=0;sc.view_settings.view_transform='Raw';sc.cycles.samples=24;sc.cycles.use_adaptive_sampling=False;sc.cycles.use_denoising=False;sc.cycles.max_bounces=0
    r.filepath=D+f'ren/{name}_maske.png';bpy.ops.render.render(write_still=True)
