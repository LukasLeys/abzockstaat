# Baut die ganze Website: Ordner website/ (echte Einzelseiten) und vorschau.html (alles in einer Datei).
# Aufruf: python3 quelle/bau.py
TESTBETRIEB=True   # Solange True, dürfen Suchmaschinen die Seite nicht aufnehmen. Zum Start auf False stellen.
ADRESSE='https://abzockstaat.at'
import re,os,json,base64,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from helfer import B,L,PLUS,F,lp
from beitraege import ART,PROBE,GEPRUEFT
start=open('startseite.html').read().replace('{{LESEPROBE}}',lp())
PF='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="{}"/></svg>'
RE,LI=PF.format('M2 10h16M11 3l7 7-7 7'),PF.format('M18 10H2M9 3l-7 7 7 7')
nb=lambda s:re.sub(r'(?<=[\d.]) (?=(€|%|Euro|Cent|Mrd|Milliarden|Prozent|Liter))','\u00a0',s)
def nav(k):
    M=[('buch','Das Buch'),('rechnungen','Rechnungen'),('autor','Autor')]
    cur=lambda p:' aria-current="page"' if k==p else ''
    return f'<header class="r k kopf"><a href="index.html"{cur("index")}><strong>Der Abzockstaat</strong></a><nav aria-label="Hauptmenü"><ul>'+''.join(f'<li><a href="{p}.html"{cur(p)}>{t}</a></li>' for p,t in M)+'<li><a href="#leseprobe">Leseprobe</a></li></ul></nav></header>'
FUSS='''<footer class="gfuss"><div class="r"><div><strong>Der Abzockstaat</strong><p>Ein Buch von Lukas Leys über Steuern, Ausgaben und Vorschriften in Österreich. In Arbeit.</p></div><ul><li><a href="buch.html">Das Buch</a></li><li><a href="rechnungen.html">Rechnungen</a></li><li><a href="autor.html">Autor</a></li></ul><ul><li><a href="index.html#leseprobe">Leseprobe</a></li><li><a href="buch.html#fragen">Fragen</a></li><li><a href="autor.html#fehler">Fehler melden</a></li></ul><ul><li><a href="rechtliches.html#impressum">Impressum</a></li><li><a href="rechtliches.html#datenschutz">Datenschutz</a></li><li><a href="rechtliches.html#offenlegung">Offenlegung</a></li></ul></div></footer>'''
ENDE=start[start.index('<section class="ende"'):start.index('</main>')]
ENDK=f'<section class="endk" id="leseprobe"><div class="r"><h2>Das erste Kapitel lesen</h2>{lp()}</div></section>'
def faq(ix): return '<div class="faq">'+''.join(f'<details{" open" if n==0 else ""}><summary>{F[i][0]}{PLUS}</summary><p>{F[i][1]}</p></details>' for n,i in enumerate(ix))+'</div>'
S={}
def seite(k,titel,desc,body,cls=''): S[k]=(titel,desc,nb(body),cls)

# Startseite: freigegebener Entwurf, nur die Verweise führen jetzt weiter ------------------------
b=start[start.index('<main>'):start.index('</main>')+7]
b=re.sub(r'<header class="r k kopf">.*?</header>',lambda m:nav('index'),b,flags=re.S)
for a in ART: b=b.replace(f'<a href="#">{a["titel"]}</a>',f'<a href="{a["url"]}.html">{a["titel"]}</a>').replace(f'<a href="#rechnungen">{a["titel"]}</a>',f'<a href="{a["url"]}.html">{a["titel"]}</a>')
b=b.replace('</table></section>','</table><p class="mehr"><a href="rechnungen.html">Zur Übersicht mit Bildern</a></p></section>')
assert 'href="#"' not in b and b.count('rechnung-')>=9,(b.count('href="#"'),b.count('rechnung-'))
seite('index','Der Abzockstaat. Ein Buch von Lukas Leys','Lukas Leys rechnet nach, was der österreichische Staat nimmt, wofür er es ausgibt und was er vorschreibt.',b)

# Das Buch ---------------------------------------------------------------------------------------
A={a['id']:a for a in ART};lk=lambda i,t=None:f'<a href="{A[i]["url"]}.html">{t or A[i]["titel"]}</a>'
TEIL=[('Steuern und Abgaben','Vom Lohnzettel über die Zapfsäule bis zur Kassa: Der erste Teil sammelt alle Stellen, an denen abgezogen wird, und schreibt sie auf eine einzige Rechnung.',['lohn','benzin','quote'],'muenzen',2000,1486,'Hundert runde Plätze, 53 davon belegt'),
('Verschwendung und Politik','Der zweite Teil folgt dem Geld, nachdem es eingezahlt wurde. Wegweiser sind die Berichte des Rechnungshofs und die Zahlen der Statistik Austria.',['ausgaben'],'s_ausgaben',2000,1200,'Eine runde Scheibe aus Gips, in drei Stücke geschnitten'),
('Bürokratie und Gebühren','Der dritte Teil misst, was Formulare, Fristen und Pflichten kosten. In Euro, wo es einen Tarif gibt, und in Stunden, wo keiner ausgewiesen ist.',['vignette'],'m_detail',2000,1300,'Das rote Buch zwischen weißen Papieren')]
seite('buch','Das Buch. Der Abzockstaat','Drei Teile über Steuern, Ausgaben und Vorschriften in Österreich. Mit Textprobe.',f'''<main><section class="bheld">{nav('buch')}<div class="r bh">{B('halb','Das Buch Der Abzockstaat, roter Umschlag mit durchgeschnittenem gelbem Kreis',1440,1780)}<div><h1>Eine Rechnung, die Ihnen niemand schickt</h1><p>„Der Abzockstaat“ rechnet zusammen, was der österreichische Staat nimmt, wofür er es ausgibt und was er vorschreibt.</p><a class="knopf" href="#leseprobe">Leseprobe anfordern</a><dl><div><dt>Autor</dt><dd><a href="autor.html">Lukas Leys</a></dd></div><div><dt>Stand</dt><dd>In Arbeit</dd></div><div><dt>Erscheint</dt><dd>Termin folgt</dd></div></dl></div></div></section>
<section class="teile"><h2 class="nur-vorlesen">Inhalt</h2>{''.join(f'<article class="r teil"><div><h3>{t}</h3><p>{p}</p><ul>{"".join(f"<li>{lk(i)}</li>" for i in ix)}</ul></div>{B(im,alt,w,h,L)}</article>' for t,p,ix,im,w,h,alt in TEIL)}</section>
<section class="probe">{B('m_offen','Das aufgeschlagene Buch im Fensterlicht',2000,1300,L+' class="voll"')}<div class="r lesen"><h2>So fängt es an</h2><div>{PROBE}<p class="weiter"><a class="knopf" href="#leseprobe">Weiterlesen, sobald das Kapitel fertig ist</a></p></div></div></section>
<section class="r fragen" id="fragen"><h2>Häufige Fragen</h2>{faq([0,1,2,3])}</section>
{ENDE}</main>''')

# Rechnungen -------------------------------------------------------------------------------------
TH=['Steuern und Abgaben','Verschwendung und Politik','Bürokratie und Gebühren'];an=lambda t:sum(a['thema']==t for a in ART)
seite('rechnungen','Rechnungen. Der Abzockstaat','Eine Zahl, die Quelle dazu und der Rechenweg: alle Rechnungen aus Österreich.',f'''<main>{nav('rechnungen')}<section class="r rkopf"><h1>Rechnungen</h1><p>Eine Zahl, die Quelle dazu und der Rechenweg. Jede Rechnung lässt sich Schritt für Schritt nachprüfen.</p></section>
<div class="r filter" role="group" aria-label="Nach Thema filtern"><button aria-pressed="true" data-f="">Alle</button>{''.join(f'<button aria-pressed="false" data-f="{t}">{t}</button>' for t in TH)}<span class="nur-vorlesen" role="status"></span></div>
<ol class="r rliste">{''.join(f'<li data-t="{a["thema"]}"><a href="{a["url"]}.html">{B(a["bild"],a["alt"],a["bw"],a["bh"],"" if n==0 else L)}<b>{a["zahl"]}</b><div><h2>{a["titel"]}</h2><p>{a["kurz"]}</p></div></a></li>' for n,a in enumerate(ART))}</ol>
<section class="eigene"><div class="r"><h2>Haben Sie selbst eine Rechnung?</h2><div><p>Ein Bescheid, eine Gebühr, eine Vorschreibung, die Sie nicht verstehen: Schicken Sie sie an die Redaktion. Bitte schwärzen Sie vorher Ihre persönlichen Daten.</p><a class="knopf" href="mailto:rechnung@abzockstaat.at">Rechnung einschicken</a></div></div></section>
{ENDE}</main>''')

# Beiträge ---------------------------------------------------------------------------------------
from urllib.parse import quote
for n,a in enumerate(ART):
    u=f'{ADRESSE}/{a["url"]}';nx=[ART[(n+1)%len(ART)],ART[(n+2)%len(ART)]]
    tab='<table class="rech"><caption>'+a['beleg_titel']+'</caption><tbody>'+''.join(f'<tr><td>{x}</td><td>{y}</td></tr>' for x,y in a['beleg'])+'</tbody></table>'
    seite(a['url'],a['titel'],a['kurz'],f'''<main>{nav('artikel')}<article><header class="r akopf"><a class="zur" href="rechnungen.html">{LI}Alle Rechnungen</a><p class="gross">{a['zahl']}</p><div><h1>{a['titel']}</h1><p>{a['vor']}</p></div></header>
<div class="abild">{B(a['bild'],a['alt'],a['bw'],a['bh'])}<p class="r">{a['bu']}</p></div>
<div class="r atext"><div class="lauf">{a['text1']}</div></div>
<div class="belegt"><div class="r"><div class="beleg">{tab}<small>{a['beleg_quelle']}</small></div>{a.get('extra','')}</div></div>
<div class="r atext"><div class="lauf">{a['text2']}<h2>Was die Zahl nicht zeigt</h2>{a['grenze']}</div>
<aside><h2>Quellen</h2><ul>{''.join(f'<li><a href="{h}" target="_blank" rel="noopener">{t}</a></li>' for t,h in a['quellen'])}</ul><p>{GEPRUEFT}</p><p><a href="autor.html#fehler">Fehler gefunden?</a></p><h2>Teilen</h2><ul class="teilen"><li><a href="https://x.com/intent/post?text={quote(a['titel'])}&amp;url={quote(u,'')}" target="_blank" rel="noopener">Auf X</a></li><li><a href="https://www.linkedin.com/sharing/share-offsite/?url={quote(u,'')}" target="_blank" rel="noopener">Auf LinkedIn</a></li><li><button data-kopie="{u}">Link kopieren</button></li></ul></aside></div></article>
<nav class="r weitere" aria-label="Weitere Rechnungen"><h2>Weitere Rechnungen</h2><ul>{''.join(f'<li><a href="{x["url"]}.html">{B(x["bild"],"",x["bw"],x["bh"],L)}<b>{x["zahl"]}</b><span>{x["titel"]}</span></a></li>' for x in nx)}</ul></nav>
{ENDK}</main>''')

# Autor ------------------------------------------------------------------------------------------
W=[('Quelle suchen','Am Anfang steht eine veröffentlichte Zahl: von Statistik Austria, Rechnungshof, OECD oder einem Ministerium.'),('Nachrechnen','Der Rechenweg wird aufgeschrieben, damit ihn jeder wiederholen kann.'),('Gegenprüfen','Eine zweite Prüfung vergleicht jede Zahl noch einmal mit der Quelle, bevor der Beitrag erscheint.'),('Offen korrigieren','Stimmt etwas nicht, wird es geändert. Die Korrektur bleibt am Ende des Beitrags sichtbar.')]
seite('autor','Lukas Leys. Der Abzockstaat','Wer das Buch schreibt und wie die Rechnungen entstehen.',f'''<main><section class="aheld">{B('m_turm','Papierstapel auf einem weißen Sockel, darin das rote Buch',2000,1200)}{nav('autor')}<div class="r"><div><h1>Lukas Leys</h1><p>Schreibt „Der Abzockstaat“ und prüft für jede Rechnung die Quelle.</p></div></div></section>
<section class="r vita"><div class="porträt"><p>Platz für Ihr Foto</p></div><div><h2>Wer hier rechnet</h2><p class="platz">[Hier stehen zwei bis drei Absätze über Sie: Beruf, Weg zum Thema, warum dieses Buch.]</p></div></section>
<section class="weg"><div class="r"><h2>So entsteht eine Rechnung</h2><ol>{''.join(f'<li><h3>{x}</h3><p>{y}</p></li>' for x,y in W)}</ol></div></section>
<section class="r zwei"><div><h2>Wo KI mitarbeitet</h2><p>Künstliche Intelligenz hilft beim Suchen der Quellen, beim Entwurf der Texte und beim Gegenprüfen der Zahlen. Vor dem Veröffentlichen liest Lukas Leys jeden Beitrag, gibt ihn frei und verantwortet ihn.</p></div><div id="fehler"><h2>Fehler melden</h2><p>Sie haben eine Zahl gefunden, die nicht stimmt? Schreiben Sie, welche es ist und wo die richtige steht.</p><a class="knopf" href="mailto:fehler@abzockstaat.at">Fehler melden</a></div></section>
{ENDE}</main>''')

# Rechtliches ------------------------------------------------------------------------------------
seite('rechtliches','Impressum, Datenschutz, Offenlegung. Der Abzockstaat','Impressum, Offenlegung und Datenschutz.',f'''<main>{nav('recht')}<div class="r recht"><h1>Rechtliches</h1>
<section id="impressum"><h2>Impressum</h2><div><p>[Vor- und Nachname]<br>[Straße und Hausnummer]<br>[PLZ und Ort], Österreich</p><p>E-Mail: [Adresse]<br>[Falls vorhanden: Unternehmensgegenstand, UID, Firmenbuchnummer, Gewerbebehörde]</p></div></section>
<section id="offenlegung"><h2>Offenlegung</h2><div><p>Medieninhaber: [Name, Wohnort oder Sitz]</p><p>Grundlegende Richtung: Diese Website informiert über Steuern, öffentliche Ausgaben und Vorschriften in Österreich und bewirbt das Buch „Der Abzockstaat“ von Lukas Leys.</p></div></section>
<section id="datenschutz"><h2>Datenschutz</h2><div><p>Verantwortlich: [Name und Kontakt]</p><p>Leseprobe: Wenn Sie sich anmelden, speichern wir Ihre E-Mail-Adresse, den Zeitpunkt der Anmeldung und der Bestätigung sowie den Wortlaut, dem Sie zugestimmt haben. Wir verwenden die Adresse nur, um Ihnen das erste Kapitel und neue Rechnungen zu schicken. Grundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).</p><p>Ohne Bestätigung wird Ihre Adresse nach etwa einer Woche gelöscht, nach einer Abmeldung sofort.</p><p>Dienste: Cloudflare liefert diese Website aus und speichert die Adressliste in der Europäischen Union. Dabei wird Ihre IP-Adresse verarbeitet, auch zum Schutz vor Missbrauch. Die E-Mails verschickt Brevo mit Sitz in Frankreich.</p><p>Cookies und Besucherstatistik gibt es auf dieser Website keine.</p><p>Sie können Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung Ihrer Daten verlangen und Ihre Einwilligung jederzeit widerrufen. Beschwerden nimmt die Österreichische Datenschutzbehörde entgegen.</p><p>[Vor dem Start prüfen lassen: Auftragsverarbeitungsverträge, Übermittlung in Drittländer durch Cloudflare, Speicherdauer beim Versanddienst.]</p></div></section></div>
{ENDK}</main>''')

# Fehlerseite ------------------------------------------------------------------------------------
seite('404','Seite nicht gefunden. Der Abzockstaat','Diese Seite gibt es nicht.',f'''<main>{nav('404')}<div class="r fehlt"><h1>Diese Seite gibt es nicht</h1><p>Vielleicht wurde sie verschoben. Alle Beiträge finden Sie in der Übersicht.</p><a class="knopf" href="rechnungen.html">Zu den Rechnungen</a></div>
{ENDK}</main>''')

# Seiten rund um die Anmeldung (worker/index.js leitet hierher) ----------------------------------
def kurz(k,h1,text,rest): seite(k,h1+'. Der Abzockstaat',text,f'''<main>{nav(k).replace('#leseprobe','index.html#leseprobe')}<div class="r fehlt"><h1>{h1}</h1><p>{text}</p>{rest}</div></main>''')
def frage(ziel,knopf): return f'<form action="/api/{ziel}" method="post"><input type="hidden" name="t" value=""><button class="knopf">{knopf}</button></form>'
LESEN='<a class="knopf" href="rechnungen.html">Rechnungen lesen</a>';NOCHMAL='<a class="knopf" href="index.html#leseprobe">Noch einmal anmelden</a>'
kurz('fast-geschafft','Fast geschafft','Wir haben Ihnen eine E-Mail geschickt. Bitte bestätigen Sie dort Ihre Adresse. Nichts angekommen? Schauen Sie auch im Spam-Ordner nach.',LESEN)
kurz('nicht-angemeldet','Das hat nicht geklappt','Ihre Anmeldung ist nicht angekommen und Ihre Adresse wurde nicht gespeichert. Bitte prüfen Sie die Adresse oder versuchen Sie es später noch einmal.',NOCHMAL)
kurz('bestaetigen','Anmeldung bestätigen','Sie bekommen das erste Kapitel, sobald es fertig ist, und neue Rechnungen per E-Mail.',frage('bestaetigen','Ja, bitte schicken'))
kurz('angemeldet','Sie sind angemeldet','Das erste Kapitel kommt per E-Mail, sobald es fertig ist. Bis dahin gibt es schon einiges zum Nachrechnen.',LESEN)
kurz('link-abgelaufen','Dieser Link gilt nicht mehr','Links zum Bestätigen gelten sieben Tage. Melden Sie sich einfach noch einmal an.',NOCHMAL)
kurz('abmelden','Abmelden','Ihre Adresse wird sofort gelöscht. Sie bekommen dann keine E-Mails mehr.',frage('abmelden','Jetzt abmelden'))
kurz('abgemeldet','Sie sind abgemeldet','Ihre Adresse ist gelöscht.',LESEN)

# Stil: Grundlage, Startseite, Unterseiten -------------------------------------------------------
css=open('basis.css').read()+'\n'+open('startseite.css').read()+open('unterseiten.css').read()
js=open('basis.js').read()+open('website.js').read()
schrift=open('schrift.css').read()
O='../website/';shutil.rmtree(O+'bild',ignore_errors=True);os.makedirs(O+'bild',exist_ok=True)
used=sorted({m for v in S.values() for m in re.findall(r'bild/(\w+)\.webp',v[2])})
for n in used: shutil.copy(f'bild/{n}.webp',O+'bild/')
for d in('schrift','teilen'): shutil.rmtree(O+d,ignore_errors=True);shutil.copytree(d,O+d)
# Im Netz ohne .html und von der Wurzel aus, damit Verweise auch auf der Fehlerseite stimmen
netz=lambda s:re.sub(r'(src|href)="(bild/)',r'\1="/\2',re.sub(r'href="([\w-]+)\.html(#[\w]+)?"',lambda m:f'href="/{"" if m[1]=="index" else m[1]}{m[2] or ""}"',s))
open(O+'stil.css','w').write(schrift+css);open(O+'seite.js','w').write(js)
for k,(t,d,body,c) in S.items():
    g=re.search(r'bild/(\w+)\.webp',body)[1] if 'bild/' in body else 'm_sockel'
    open(f'{O}{k}.html','w').write(f'''<!DOCTYPE html>
<html lang="de-AT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="{ADRESSE}/{'' if k=='index' else k}"><link rel="icon" href="/zeichen.svg" type="image/svg+xml">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:image" content="{ADRESSE}/teilen/{g}.jpg"><meta property="og:type" content="{'article' if k.startswith('rechnung-') else 'website'}"><meta property="og:url" content="{ADRESSE}/{'' if k=='index' else k}"><meta property="og:locale" content="de_AT"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/schrift/archivo-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/stil.css"></head>
<body id="oben">{netz(body)}
{netz(FUSS)}
<script src="/seite.js"></script></body></html>''')
open(O+'zeichen.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#c8202b"/><path d="M8 15a10 10 0 0 1 20 0zM4 17h20a10 10 0 0 1-20 0z" fill="#ffd21f"/></svg>')
open(O+'_headers','w').write('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n'+('  X-Robots-Tag: noindex\n' if TESTBETRIEB else '')+'\n/schrift/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/bild/*\n  Cache-Control: public, max-age=86400\n')
# Verweise prüfen
for k,v in S.items():
    for h in re.findall(r'href="([^"]*)"',v[2]+FUSS):
        if h.startswith(('http','mailto')):continue
        p,_,x=h.partition('#');q=p[:-5] if p else k
        assert q in S,(k,h)
        assert not x or f'id="{x}"' in S[q][2],(k,h)
# Vorschau: alle Seiten in einer Datei, Seitenwechsel über die Adresse hinter dem Rautezeichen
e=lambda o:json.dumps(o,ensure_ascii=False).replace('</','<\\/')
D={k:[v[0],v[2]] for k,v in S.items()};P={n:base64.b64encode(open(f'bild/{n}.webp','rb').read()).decode() for n in used}
einzel=re.sub(r'schrift/([\w-]+\.woff2)',lambda m:'data:font/woff2;base64,'+base64.b64encode(open('schrift/'+m[1],'rb').read()).decode(),schrift)
o='../vorschau.html'
open(o,'w').write(f'''<!DOCTYPE html><html lang="de-AT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Der Abzockstaat</title><style>{einzel}{css}</style></head><body><div id="oben"></div><div id="inhalt"></div>{FUSS}
<script>const S={e(D)},P={e(P)};</script><script>
const U={{}};for(const n in P){{const b=atob(P[n]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);U[n]=URL.createObjectURL(new Blob([a],{{type:'image/webp'}}))}}
{js}
let jetzt='';function zeig(k,x){{if(!S[k])k='index';if(k!==jetzt){{jetzt=k;document.title=S[k][0];document.getElementById('inhalt').innerHTML=S[k][1].replace(/bild\\/(\\w+)\\.webp/g,(_,n)=>U[n]);bereit();scrollTo({{top:0,behavior:'instant'}})}}
if(x)requestAnimationFrame(()=>{{const z=document.getElementById(x);z&&z.scrollIntoView({{behavior:'instant'}})}})}}
const lies=()=>{{const [k,x]=location.hash.slice(2).split('/');zeig(k||'index',x)}};
addEventListener('click',e=>{{const a=e.target.closest('a[href*=".html"]');if(!a||a.target||e.ctrlKey||e.metaKey)return;e.preventDefault();const [p,x]=a.getAttribute('href').split('#'),h='#/'+p.slice(0,-5)+(x?'/'+x:'');if(location.hash===h)lies();else location.hash=h}});
addEventListener('hashchange',lies);lies();
</script></body></html>''');print(len(S),'Seiten',os.path.getsize(o)//1024,'KB')
