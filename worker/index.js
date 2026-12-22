// Anmeldung zur Leseprobe: eintragen, per E-Mail bestätigen, abmelden.
// Die Adressen liegen in einer kleinen Datenbank, die auf die EU beschränkt ist.
// Den Versand übernimmt Brevo. Fehlt der Schlüssel, wird nichts gespeichert.
import {DurableObject} from 'cloudflare:workers';

const TAG=864e5, FRIST=7*TAG, TAGESGRENZE=250;   // Brevo gratis: 300 E-Mails pro Tag
const EINWILLIGUNG='Erstes Kapitel und neue Rechnungen per E-Mail, Abmeldung jederzeit. Fassung 2026-12';

export class Liste extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS anmeldung(email TEXT PRIMARY KEY,status TEXT NOT NULL,schluessel TEXT UNIQUE,abmelden TEXT UNIQUE NOT NULL,einwilligung TEXT NOT NULL,erstellt INTEGER NOT NULL,gesendet INTEGER NOT NULL,bestaetigt INTEGER);
      CREATE TABLE IF NOT EXISTS versand(tag TEXT PRIMARY KEY,n INTEGER NOT NULL)`)}
  eine(q,...w){return this.sql.exec(q,...w).toArray()[0]}
  // Gibt zurück, welche E-Mail zu schicken ist: 'neu', 'schon', 'still' (gerade erst geschickt) oder 'voll'
  async anmelden(email,schluessel,abmelden,jetzt=Date.now()){
    const z=this.eine('SELECT * FROM anmeldung WHERE email=?',email);
    if(z&&jetzt-z.gesendet<(z.status==='bestaetigt'?TAG:6e5))return {art:'still'};
    const tag=new Date(jetzt).toISOString().slice(0,10);
    if((this.eine('SELECT n FROM versand WHERE tag=?',tag)?.n??0)>=TAGESGRENZE)return {art:'voll'};
    this.sql.exec('INSERT INTO versand VALUES(?,1) ON CONFLICT(tag) DO UPDATE SET n=n+1',tag);
    if(z?.status==='bestaetigt'){this.sql.exec('UPDATE anmeldung SET gesendet=? WHERE email=?',jetzt,email);return {art:'schon',abmelden:z.abmelden}}
    this.sql.exec(`INSERT INTO anmeldung VALUES(?,'offen',?,?,?,?,?,NULL) ON CONFLICT(email) DO UPDATE SET schluessel=excluded.schluessel,einwilligung=excluded.einwilligung,erstellt=excluded.erstellt,gesendet=excluded.gesendet`,email,schluessel,abmelden,EINWILLIGUNG,jetzt,jetzt);
    if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(jetzt+TAG);
    return {art:'neu',abmelden:this.eine('SELECT abmelden FROM anmeldung WHERE email=?',email).abmelden}}
  // Versand gescheitert: offene Anmeldung wieder löschen, damit ein neuer Versuch sofort möglich ist
  zurueck(email){this.sql.exec("DELETE FROM anmeldung WHERE email=? AND status='offen'",email);this.sql.exec('UPDATE anmeldung SET gesendet=0 WHERE email=?',email)}
  bestaetigen(schluessel,jetzt=Date.now()){
    const z=this.eine('SELECT email,status,erstellt FROM anmeldung WHERE schluessel=?',schluessel);
    if(!z||(z.status==='offen'&&jetzt-z.erstellt>FRIST))return false;
    if(z.status==='offen')this.sql.exec("UPDATE anmeldung SET status='bestaetigt',bestaetigt=? WHERE email=?",jetzt,z.email);
    return true}
  abmelden(k){this.sql.exec('DELETE FROM anmeldung WHERE abmelden=?',k)}
  aufraeumen(jetzt=Date.now()){this.sql.exec("DELETE FROM anmeldung WHERE status='offen' AND erstellt<?",jetzt-FRIST);this.sql.exec('DELETE FROM versand WHERE tag<?',new Date(jetzt-FRIST).toISOString().slice(0,10));
    return this.eine("SELECT count(*) n FROM anmeldung WHERE status='offen'").n}
  async alarm(){if(this.aufraeumen())await this.ctx.storage.setAlarm(Date.now()+TAG)}
}

const zufall=()=>[...crypto.getRandomValues(new Uint8Array(24))].map(b=>b.toString(16).padStart(2,'0')).join('');
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const TOKEN=/^[0-9a-f]{48}$/,MAIL=/^[^\s@<>"(),:;\\[\]]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

function brief(titel,absatz,knopf,link,ende,start,ab){
  const p='margin:0 0 20px;font:400 18px/1.55 Arial,Helvetica,sans-serif;color:#111';
  return {textContent:`${titel}\n\n${absatz}\n\n${knopf}:\n${link}\n\n${ende}\n\nDer Abzockstaat, ein Buch von Lukas Leys\nImpressum: ${start}/rechtliches\n${ab?`Abmelden: ${ab}\n`:''}`,
  htmlContent:`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titel}</title></head><body style="margin:0;background:#fff"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:40px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td>
<p style="margin:0 0 36px;font:700 18px/1.3 Arial,Helvetica,sans-serif;color:#111">Der Abzockstaat</p><h1 style="margin:0 0 20px;font:700 34px/1.1 Arial,Helvetica,sans-serif;letter-spacing:-.02em;color:#111">${titel}</h1><p style="${p}">${absatz}</p>
<p style="margin:28px 0 32px"><a href="${link}" style="display:inline-block;background:#111;color:#fff;font:700 17px/1 Arial,Helvetica,sans-serif;text-decoration:none;padding:19px 28px">${knopf}</a></p><p style="${p}">${ende}</p>
<p style="margin:44px 0 0;padding-top:18px;border-top:1px solid #dcdcda;font:400 16px/1.5 Arial,Helvetica,sans-serif;color:#5b5b59">Ein Buch von Lukas Leys. <a href="${start}/rechtliches" style="color:#5b5b59">Impressum und Datenschutz</a>${ab?`. <a href="${ab}" style="color:#5b5b59">Abmelden</a>`:''}</p></td></tr></table></td></tr></table></body></html>`}}

async function schicken(env,an,betreff,inhalt){
  const r=await fetch(env.BREVO_URL||'https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_SCHLUESSEL,'content-type':'application/json',accept:'application/json'},
    body:JSON.stringify({sender:{name:'Der Abzockstaat',email:env.ABSENDER||'leseprobe@abzockstaat.at'},to:[{email:an}],subject:betreff,...inhalt}),signal:AbortSignal.timeout(10000)});
  if(!r.ok){console.error('Versand abgelehnt, Status',r.status);throw new Error('versand')}}

const TEXT={ok:'Fast geschafft: Wir haben Ihnen eine E-Mail geschickt. Bitte bestätigen Sie dort Ihre Adresse.',adresse:'Diese E-Mail-Adresse sieht nicht richtig aus. Bitte prüfen Sie sie noch einmal.',
  oft:'Das waren zu viele Versuche. Bitte warten Sie eine Minute.',voll:'Heute haben sich schon sehr viele angemeldet. Bitte versuchen Sie es morgen wieder.',
  zu:'Die Anmeldung öffnet in Kürze. Ihre Adresse wurde nicht gespeichert.',fehler:'Die E-Mail ließ sich gerade nicht verschicken. Bitte versuchen Sie es später noch einmal.'};
const STATUS={ok:200,adresse:400,oft:429,voll:503,zu:503,fehler:502},ZIEL={ok:'/fast-geschafft'};

async function anmelden(req,env,start,liste){
  const f=await req.formData();
  if(f.get('webseite'))return 'ok';                       // unsichtbares Feld, nur Programme füllen es aus
  const email=String(f.get('email')||'').trim().toLowerCase();
  if(email.length>254||!MAIL.test(email))return 'adresse';
  if(!env.BREVO_SCHLUESSEL)return 'zu';
  if(!(await env.BREMSE.limit({key:req.headers.get('cf-connecting-ip')||'ohne'})).success)return 'oft';
  const t=zufall(),r=await liste.anmelden(email,await hash(t),zufall());
  if(r.art==='voll')return 'voll';
  try{
    if(r.art==='neu')await schicken(env,email,'Bitte bestätigen Sie Ihre Anmeldung',brief('Nur noch ein Klick','Sie möchten das erste Kapitel von „Der Abzockstaat“ lesen, sobald es fertig ist, und neue Rechnungen per E-Mail bekommen. Bitte bestätigen Sie das hier.','Anmeldung bestätigen',`${start}/bestaetigen?t=${t}`,'Der Link gilt sieben Tage. Wenn Sie sich nicht angemeldet haben, müssen Sie nichts tun. Ihre Adresse wird dann gelöscht.',start,`${start}/abmelden?t=${r.abmelden}`));
    if(r.art==='schon')await schicken(env,email,'Sie sind schon angemeldet',brief('Sie stehen schon auf der Liste','Ihre Adresse ist bereits bestätigt. Das erste Kapitel kommt per E-Mail, sobald es fertig ist.','Abmelden',`${start}/abmelden?t=${r.abmelden}`,'Wenn Sie angemeldet bleiben möchten, müssen Sie nichts tun.',start));
  }catch{await liste.zurueck(email);return 'fehler'}
  return 'ok'}

export default{async fetch(req,env){
  const u=new URL(req.url),start=u.origin,weiter=p=>new Response(null,{status:303,headers:{location:p,'cache-control':'no-store'}});
  // Bestätigen und Abmelden zeigen erst eine Seite mit Knopf: Virenscanner öffnen Links in E-Mails von selbst
  if(u.pathname==='/bestaetigen'||u.pathname==='/abmelden'){
    if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
    const t=u.searchParams.get('t')||'';if(!TOKEN.test(t))return weiter('/link-abgelaufen');
    const s=await env.ASSETS.fetch(new Request(start+u.pathname));
    const h=new Headers(s.headers);h.set('cache-control','no-store');h.set('referrer-policy','no-referrer');h.delete('etag');
    return new HTMLRewriter().on('input[name="t"]',{element(e){e.setAttribute('value',t)}}).transform(new Response(s.body,{status:s.status,headers:h}))}
  if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  if(req.method!=='POST')return new Response(null,{status:405,headers:{allow:'POST'}});
  const o=req.headers.get('origin');if(o&&o!=='null'&&o!==start)return new Response(null,{status:403});
  if(+(req.headers.get('content-length')||0)>4000)return new Response(null,{status:413});
  // LOKAL gibt es nur beim Testen am eigenen Rechner, dort fehlt die EU-Beschränkung
  const liste=(env.LOKAL?env.LISTE:env.LISTE.jurisdiction('eu')).getByName('leseprobe');
  try{
    if(u.pathname==='/api/leseprobe'){
      const e=await anmelden(req,env,start,liste);
      if((req.headers.get('accept')||'').includes('application/json'))return Response.json({ok:e==='ok',text:TEXT[e]},{status:STATUS[e],headers:{'cache-control':'no-store'}});
      return weiter(ZIEL[e]||'/nicht-angemeldet')}
    const t=String((await req.formData()).get('t')||'');
    if(u.pathname==='/api/bestaetigen')return weiter(TOKEN.test(t)&&await liste.bestaetigen(await hash(t))?'/angemeldet':'/link-abgelaufen');
    if(u.pathname==='/api/abmelden'){if(TOKEN.test(t))await liste.abmelden(t);return weiter('/abgemeldet')}
  }catch(x){if(x instanceof TypeError)return new Response(null,{status:400});throw x}
  return new Response(null,{status:404})
}};
