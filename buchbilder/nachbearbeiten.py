# Aufhellen, Farbe halten, Buch freistellen, WebP speichern. Aufruf: nachbearbeiten.py <Ordner> <Namen...>
import numpy as np,sys,os
from PIL import Image
O=os.path.dirname(os.path.abspath(__file__))+'/../quelle/bild/';D=sys.argv[1]
G={'m_sockel':.62,'m_turm':.66,'m_titel':.86,'m_stapel':.86,'m_alles':.7,'m_detail':.88,'m_offen':.86}
W={'m_sockel':1.04,'m_turm':1.05}
for n in sys.argv[2:]:
    a=Image.open(f'{D}/{n}.png').convert('RGB');v=np.asarray(a).astype('float32')/255;s=(v.max(2)-v.min(2))[...,None];s=np.clip(s*1.6,0,1)
    v=np.clip(v*W.get(n,1.02),0,1)**(1-(1-G.get(n,.9))*(1-s));b=Image.fromarray((v.clip(0,1)*255).astype('uint8'))
    if b.width<1000:b=b.resize((2200,1320) if n not in('m_detail','m_offen') else (2000,1300))
    b.save(O+n+'.webp',quality=86,method=5);p=f'{D}/{n}_maske.png'
    if os.path.exists(p):
        m=Image.open(p).convert('L').resize(b.size);b.putalpha(m);b.save(O+n+'_frei.webp',quality=88,alpha_quality=95,method=5)
    print(n,os.path.getsize(O+n+'.webp')//1024,'KB')
