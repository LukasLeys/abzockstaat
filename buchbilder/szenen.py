EXP=[-.38]
def halb(k='a',rz=-28,mm=112):
    boden();welt(.55);buch(k,(0,0,0),(0,0,rz));studio()
    kamera((.55,-9.5,1.9),(.55,0,.99),mm)
def regal():
    # weiße Bücher, dazwischen das eine rote
    welt(.55);weiss=mat('wand',(.86,.86,.85),rough=.8);box('Brett',(-14,-.2,-.12),(14,2.2,0),weiss,.01);box('Wand',(-14,2.2,-3),(14,2.3,8),weiss);box('Brett2',(-14,-.2,2.62),(14,2.2,2.74),weiss,.01)
    x=-8.5
    while x<8.5:
        if -.1<x+.0<.25 and 'da' not in M:
            buch('a',(x+T/2,.12,0),(0,0,90));M['da']=1;x+=T+.012;continue
        t=random.uniform(.12,.42);h=random.uniform(1.72,2.32);w=random.uniform(1.2,1.5);g=random.uniform(.74,.9)
        buch(loc=(x+t/2,random.uniform(.1,.2),0),rot=(0,0,90),w=w,h=h,t=t,plain=(g,g*random.uniform(.985,1),g*random.uniform(.96,.995)));x+=t+random.uniform(.004,.016)
    EXP[0]=-.28;flaeche(3,(-9,-5,5),(0,0,1),900);kamera((0,-10.5,1.45),(0,0,1.22),74)
def stapel():
    # Turm aus Papier, das Buch steckt mittendrin
    boden();welt(.6);pm=seitenmat((.93,.93,.92),2);z=0;i=0
    while z<4.6:
        d=random.uniform(.05,.2)
        if 1.9<z and 'x' not in M:
            e=buch('a',(-1.0,-1.62,z+T/2),(-90,0,0));e.rotation_euler=(math.radians(-90),0,math.radians(93));e.location=(1.08,-1.62,z+T/2);M['x']=1;z+=T+.003;continue
        o=box('P',(-1.05,-1.485,0),(1.05,1.485,d),pm,.002,1);o.location=(random.uniform(-.05,.05),random.uniform(-.05,.05),z);o.rotation_euler=(0,0,math.radians(random.gauss(0,2.6)));z+=d+.0015
    flaeche(4,(-6,-5,7),(0,0,2.4),800);flaeche(3,(6,-3,3),(0,0,2.4),190);flaeche(4,(1,6,7),(0,0,2.4),300)
    EXP[0]=-.55;kamera((3.9,-11.2,4.3),(0,-.1,2.28),68)
def muenzen():
    # 100 Plätze, 53 Scheiben noch da
    welt(.42);por=mat('Porzellan',(.88,.88,.87),rough=.35,coat=.3);pl=mat('Platte',(.86,.86,.85),rough=.6)
    me=box('Platte',(-9,-9,-.3),(9,9,0),pl)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.40,depth=.16);c=bpy.context.object
    cut=[]
    for i in range(100):
        x=(i%10-4.5)*1.0;y=(4.5-i//10)*1.0
        if i<53:
            o=c.copy();o.data=c.data;col.objects.link(o);o.location=(x,y,.08+.0);o.data.materials.clear() if 0 else None
        k=c.copy();k.data=c.data.copy();col.objects.link(k);k.location=(x,y,.0 if i>=53 else -5);cut.append(k)
    c.data.materials.append(por);q=c.modifiers.new('b','BEVEL');q.width=.03;q.segments=4
    for o in list(col.objects):
        if o.type=='MESH' and o.data==c.data and o!=c:
            q=o.modifiers.new('b','BEVEL');q.width=.03;q.segments=4
    bpy.ops.object.select_all(action='DESELECT')
    for k in cut:k.select_set(True)
    bpy.context.view_layer.objects.active=cut[0];bpy.ops.object.join();j=bpy.context.object
    q=me.modifiers.new('x','BOOLEAN');q.object=j;q.operation='DIFFERENCE';j.hide_render=True;c.location=(0,0,-9)
    EXP[0]=.02;sonne((58,0,-52),3.0,2.5);kamera((0,-9,17.5),(0,-.25,0),58)
def offen():
    boden();welt(.6);W2=1.33;n=40;tx=mat('Seiten',tex=D+'cov/seiten.png',rough=.8)
    def prof(x,o=0):
        a=abs(x)/W2;return .17*(1-math.exp(-a*13))*(1-.32*a**1.6)+.045+o
    for s in (-1,1):
        v=[];f=[]
        for i in range(n+1):
            x=s*W2*(i/n)**1.5
            v+=[(x,-1.03,prof(x)),(x,1.03,prof(x)),(x,-1.03,.02),(x,1.03,.02)]
        top=[(4*i,4*i+4,4*i+5,4*i+1) for i in range(n)]
        o=mesh('S',v,top,tx,True);uv=o.data.uv_layers.new()
        for p in o.data.polygons:
            for li in p.loop_indices:
                q=v[o.data.loops[li].vertex_index];uv.data[li].uv=(.5+q[0]/W2/2,(q[1]+1.03)/2.06)
        mesh('R',v,[(4*i,4*i+2,4*i+6,4*i+4) for i in range(n)]+[(4*i+1,4*i+5,4*i+7,4*i+3) for i in range(n)]+[(4*n,4*n+1,4*n+3,4*n+2)],seitenmat(achse=2))
    rt=mat('Decke',(.565,.005,.01),rough=.45,coat=.15);box('D',(-1.385,-1.06,0),(1.385,1.06,.022),rt,.006)
    flaeche(4,(-5,3,6),(0,0,0),620);flaeche(4,(5,-4,6),(0,0,0),160);kamera((1.1,-5.4,5.1),(0,-.06,.05),76)
def makro():
    welt(.5);boden(False,(.88,.88,.87));e=buch('a',(0,0,T/2),(90,0,0));e.rotation_euler=(math.radians(-90),0,math.radians(0));e.location=(0,0,T/2)
    flaeche(3,(-4,3,3.2),(.4,1,0),330);flaeche(3,(3,-3,4),(.4,1,0),110);EXP[0]=-.42;kamera((-2.1,-1.9,1.35),(.42,.9,.16),70,4.5,2.6)
def turm():
    boden();welt(.6);z=0
    for i,k in enumerate('aaaaa'):
        e=buch(k,(0,0,0),(0,0,0));e.rotation_euler=(math.radians(-90),0,0);p=bpy.data.objects.new('p',None);col.objects.link(p);e.parent=p;e.location=(-W/2,-H/2,T/2);p.rotation_euler=(0,0,math.radians(118+[0,-7,5,-3,9][i]));p.location=(0,0,z);z+=T+.002
    flaeche(4,(-5,-5,6),(0,0,.7),560);flaeche(3,(5,-3,3),(0,0,.7),140);flaeche(4,(1,5,6),(0,0,.7),240);kamera((0,-8.6,3.5),(0,0,.66),96)
def fenster():
    # Buch lehnt an weißer Wand, Fensterlicht fällt schräg ein
    welt(.34,(.93,.96,1));w=mat('Wand',(.84,.835,.82),rough=.9,bump=60,bs=.12);box('Boden',(-20,-20,-.1),(20,1,0),mat('Tisch',(.86,.855,.84),rough=.5));box('Wand',(-20,1,-1),(20,1.1,20),w)
    e=buch('b',(.0,.50,0),(0,0,0));e.rotation_euler=(math.radians(-9),0,math.radians(0));e.location=(-.67,.56,.03)
    d=Vector((-.62,.72,-.52)).normalized();o=sonne((0,0,0),5.2,.5);o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    m=mat('R',(.1,.1,.1));base=Vector((0,.9,1.3))-d*7;q=d.to_track_quat('-Z','Y').to_matrix().to_4x4()
    def leiste(x0,y0,x1,y1):
        b=box('g',(x0,y0,-.02),(x1,y1,.02),m);b.matrix_world=q;b.location=base;b.visible_camera=False
    EXP[0]=-.35;leiste(-30,-30,-4.2,30);leiste(4.2,-30,30,30);leiste(-2.2,-3,-2.07,3);leiste(2.07,-3,2.2,3);leiste(-30,2.6,30,30);leiste(-30,-30,30,-2.6);leiste(-.07,-3,.07,3);leiste(-3,.55,3,.69);leiste(-3,-1.1,3,-.96)
    kamera((.3,-10.5,1.6),(.3,0,1.35),74)
def sockel():
    welt(.42);w=mat('W',(.87,.87,.865),rough=.85);box('Boden',(-30,-30,-6.1),(30,12,-6),w);box('Wand',(-30,8,-7),(30,8.1,30),w);box('S',(-1.25,-1.0,-6),(1.25,1.0,0),mat('Sockel',(.9,.9,.895),rough=.6),.012,3)
    e=buch('a',(-.56,-.2,0),(0,0,-24));EXP[0]=-.12;flaeche(2.5,(-7,-5,6),(0,0,.5),1300);kamera((0,-15,1.3),(0,0,.55),92)
def sonnig():
    EXP[0]=-.2
    # Aufsicht, hartes Licht, langer Schatten
    boden();welt(.45);e=buch('c',(0,0,0));e.rotation_euler=(math.radians(-90),0,math.radians(0));e.location=(-W/2,-H/2,T/2)
    sonne((0,-56,-32),4,.7);kamera((0,-.0001,13),(0,0,0),135)
def aufsicht():
    boden();welt(.6);e=buch('a',(0,0,0));e.rotation_euler=(math.radians(-90),0,0);e.location=(-W/2,-H/2,T/2)
    flaeche(5,(-5,4,6),(0,0,0),620);flaeche(4,(5,-3,6),(0,0,0),150);kamera((0,-.0001,13),(0,0,0),135)
def paar():
    boden();welt(.6);buch('c',(-1.95,.9,0),(0,0,-20));buch('a',(-.15,0,0),(0,0,-20));buch('b',(1.7,.9,0),(0,0,-20))
    flaeche(5,(-6,-6,7),(.6,0,1),760);flaeche(4,(6,-4,4),(.6,0,1),190);flaeche(4,(1,6,6),(.6,0,1),260);kamera((.75,-13,2.3),(.75,0,1.02),88)

MASKE=[]
def raum(y=1,boden_z=0,glanz=.5):
    w=mat('Wand',(.90,.898,.89),rough=.9,bump=60,bs=.10);box('Boden',(-40,-40,boden_z-.1),(40,y,boden_z),mat('Tisch',(.9,.898,.89),rough=glanz));box('Wand',(-40,y,boden_z-1),(40,y+.1,40),w)
def licht(P=(0,.9,1.3),s=1,d=(-.62,.72,-.52),st=4.6,quer=True):
    d=Vector(d).normalized();o=sonne((0,0,0),st,.5,(1,.975,.94));o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    m=mat('R',(.1,.1,.1));base=Vector(P)-d*7*s;q=d.to_track_quat('-Z','Y').to_matrix().to_4x4()
    L=[(-60,-60,-4.2,60),(4.2,-60,60,60),(-60,2.6,60,60),(-60,-60,60,-2.6),(-2.2,-3,-2.07,3),(2.07,-3,2.2,3),(-.07,-3,.07,3)]
    if quer:L+=[(-5,.55,5,.69),(-5,-1.1,5,-.96)]
    for x0,y0,x1,y1 in L:
        b=box('g',(x0*s,y0*s,-.02),(x1*s,y1*s,.02),m);b.matrix_world=q;b.location=base;b.visible_camera=False
def papier(x,y,z0,hoch,k='a',bei=.42,sc_=1,rot=93):
    pm=seitenmat((.93,.93,.92),2);z=z0;da=False
    while z<z0+hoch:
        d=random.uniform(.05,.2)
        if k and z>z0+hoch*bei and not da:
            e=buch(k,(0,0,0));e.rotation_euler=(math.radians(-90),0,math.radians(rot));e.location=(x+1.08,y-1.62,z+T/2);da=True;z+=T+.003;continue
        o=box('P',(-1.05,-1.485,0),(1.05,1.485,d),pm,.002,1);o.location=(x+random.uniform(-.05,.05),y+random.uniform(-.05,.05),z);o.rotation_euler=(0,0,math.radians(random.gauss(0,2.6)));z+=d+.0015
    return z
def m_titel():
    welt(.42,(.97,.98,1));raum();e=buch('a');e.rotation_euler=(math.radians(-9),0,0);e.location=(-.3,.56,.03);MASKE.append('Umschlag');MASKE.append('Block')
    licht((.2,.9,1.5),1.12);EXP[0]=-.36;kamera((.3,-11,1.75),(.3,0,1.55),72)
def m_stapel():
    welt(.42,(.97,.98,1));raum(2.6);papier(2.5,.3,0,4.5);licht((1.2,2.4,3.0),2.1);EXP[0]=-.4;kamera((-.6,-17.5,3.3),(-.3,0,2.62),54)
def m_sockel():
    welt(.44);raum(5,-6,.8);box('Sockel',(-1.35,-1.0,-6),(1.35,1.0,0),mat('So',(.93,.93,.925),rough=.6),.012,3);buch('a',(-.56,-.2,0),(0,0,-24));MASKE.extend(['Umschlag','Block','Sockel'])
    EXP[0]=-.32;flaeche(2.5,(-7,-6,6),(0,0,.8),1150);flaeche(4,(7,-6,4),(0,0,.8),60);kamera((0,-15,1.35),(0,0,1.12),66)
def m_turm():
    welt(.42);raum(6,-6,.8);box('Sockel',(-1.75,-2.0,-6),(1.75,2.0,0),mat('So',(.93,.93,.925),rough=.6),.012,3);papier(0,0,0,3.3,bei=.40)
    for o in list(col.objects):
        if o.name.startswith('Sockel') or o.name.startswith('P'):pass
    EXP[0]=-.34;flaeche(3,(-8,-6,7),(0,0,1.2),1250);flaeche(4,(8,-6,4),(0,0,1),90);kamera((4.2,-16.5,3.4),(1.7,0,1.1),62)
def m_alles():
    welt(.42,(.97,.98,1));raum(2.4,-6,.8);box('Sockel',(-1.35,-1.0,-6),(1.35,1.0,0),mat('So',(.93,.93,.925),rough=.6),.012,3);buch('c',(-.56,-.2,0),(0,0,-22));MASKE.extend(['Umschlag','Block','Sockel'])
    licht((.6,2.2,1.5),1.5);EXP[0]=-.3;kamera((0,-15,1.35),(0,0,1.02),70)
def m_offen():
    offen();EXP[0]=-.45
    for o in list(col.objects):
        if o.type in('LIGHT','CAMERA') or o.name.startswith('Boden'):bpy.data.objects.remove(o,do_unlink=True)
    sc.render.film_transparent=False;welt(.42,(.97,.98,1));boden(False,(.9,.898,.89));licht((0,0,0),.72,(.55,-.42,-.62));kamera((1.1,-5.4,5.1),(-.1,-.02,.05),58)
def m_detail():
    welt(.42,(.97,.98,1));raum(3);papier(0,0,0,3.2,bei=.45);licht((0,-1,1.6),1.05,(.62,.72,-.46));EXP[0]=-.42;kamera((-2.6,-8.4,2.5),(-.1,-1.4,1.62),92,5,7.4)

def gips():return mat('Gips',(.92,.918,.91),rough=.62,bump=90,bs=.05)
def torte(teile,r=1.5,h=.55,loch=0):
    """teile: (Start%, Ende%, Versatz, Höhe) als Tortenstück aus Gips"""
    m=gips()
    for a,b,v,hh in teile:
        n=max(8,int((b-a)*1.6));mid=math.radians(90-3.6*(a+b)/2);ox,oy=v*math.cos(mid),v*math.sin(mid)
        P=[(ox,oy)]+[(ox+r*math.cos(math.radians(90-3.6*(a+(b-a)*k/n))),oy+r*math.sin(math.radians(90-3.6*(a+(b-a)*k/n)))) for k in range(n+1)]
        N=len(P);V=[(x,y,0) for x,y in P]+[(x,y,hh) for x,y in P];F=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(k,k+N,(k+1)%N+N,(k+1)%N) for k in range(N)]
        o=mesh('T',V,F,m);q=o.modifiers.new('b','BEVEL');q.width=.02;q.segments=3;q.limit_method='ANGLE';q.angle_limit=.7
def saeule(unten,x=0):
    # Zylinder, in Höhe des Steueranteils durchgeschnitten, oberes Stück versetzt
    m=gips();H=3.0
    for z0,z1,dx in((0,H*unten,0),(H*unten,H,.34)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=160,radius=.62,depth=z1-z0-.012,location=(x+dx,0,(z0+z1)/2));o=bpy.context.object;o.data.materials.append(m)
        for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
        q=o.modifiers.new('b','BEVEL');q.width=.018;q.segments=3;q.limit_method='ANGLE';q.angle_limit=.7
def buehne2(k=(.0,-13.5,2.1),z=(0,0,1.45),mm=62,l=(0,1.9,1.9),s=1.4):
    welt(.42,(.97,.98,1));raum(2);licht(l,s);EXP[0]=-.36;kamera(k,z,mm)
def s_benzin():saeule(.58,.9);buehne2()
def s_diesel():saeule(.53,-.9);buehne2((0,-13.5,2.1),(0,0,1.45),62,(.8,1.9,1.9))
def s_vignette():
    m=gips()
    for x,h in((-.62,2.136),(.72,2.178)):box('V',(x-.55,-.4,0),(x+.55,.4,h),m,.015,3)
    buehne2((1.5,-12.5,2.2),(.35,0,1.15),66,s=.95);EXP[0]=-.5
def s_ausgaben():
    torte([(0,41.3,.1,.8),(41.3,59.1,.12,.52),(59.1,100,.1,.26)]);welt(.42,(.97,.98,1));boden(False,(.9,.898,.89));licht((0,0,0),.95,(.55,-.42,-.62));EXP[0]=-.42;kamera((1.0,-7.6,6.0),(0,-.05,.1),62)
def s_quote():
    torte([(0,43.9,.34,.62),(43.9,100,0,.3)]);welt(.42,(.97,.98,1));boden(False,(.9,.898,.89));licht((0,0,0),.95,(-.55,-.42,-.62));EXP[0]=-.42;kamera((-1.2,-7.6,6.0),(.05,0,.1),62)
SZ=dict(halb=halb,halbb=lambda:halb('b',-30),halbc=lambda:halb('c',-24),regal=regal,stapel=stapel,muenzen=muenzen,offen=offen,makro=makro,turm=turm,fenster=fenster,sockel=sockel,sonnig=sonnig,aufsicht=aufsicht,paar=paar,**{k:v for k,v in globals().items() if k[:2] in("m_","s_")})
