// Leseprobe-Formular: ohne Seitenwechsel abschicken. Ohne JavaScript geht es über worker/index.js genauso.
document.addEventListener('submit', async e => {
  const f = e.target.closest('.lp'); if (!f) return;
  e.preventDefault();
  const m = f.querySelector('.meldung'), k = f.querySelector('button');
  if (!location.protocol.startsWith('http')) { m.textContent = 'Vorschau: Auf der echten Seite ginge jetzt eine Bestätigungsmail an ' + f.email.value + '.'; return; }
  k.disabled = true; m.textContent = 'Wird gesendet.';
  try {
    const r = await fetch(f.action, {method: 'POST', headers: {accept: 'application/json'}, body: new URLSearchParams(new FormData(f))});
    const d = await r.json(); m.textContent = d.text; if (d.ok) f.reset();
  } catch { m.textContent = 'Keine Verbindung. Bitte versuchen Sie es noch einmal.'; }
  k.disabled = false;
});
// Sprungmarken selbst ansteuern, damit sie auch in der gebündelten Datei funktionieren
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault();
  const ziel = a.hash.length > 1 && document.getElementById(a.hash.slice(1));
  if (ziel) ziel.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
});
// Alles, was nach dem Laden einer Seite verdrahtet wird
function bereit(){
  // Bilderbahn auf der Startseite
  const b=document.querySelector('.bahn');
  if(b)document.querySelectorAll('.pf button').forEach(k=>k.addEventListener('click',()=>{
    const f=[...b.children],l=parseFloat(getComputedStyle(b).paddingLeft),x=b.scrollLeft+l;let i=0;
    f.forEach((e,j)=>{if(e.offsetLeft-b.offsetLeft<=x+8)i=j});i=Math.max(0,Math.min(f.length-1,i+ +k.dataset.d));
    b.scrollTo({left:f[i].offsetLeft-b.offsetLeft-l,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}));
  // Rechnungen nach Thema filtern
  const K=[...document.querySelectorAll('.filter button')],Z=[...document.querySelectorAll('.rliste li')];
  K.forEach(k=>k.addEventListener('click',()=>{K.forEach(o=>o.setAttribute('aria-pressed',o===k));
    let n=0;Z.forEach(z=>{z.hidden=!!k.dataset.f&&z.dataset.t!==k.dataset.f;z.classList.toggle('erste',!z.hidden&&!n++)});
    document.querySelector('.filter [role=status]').textContent=n===1?'Eine Rechnung':n+' Rechnungen'}));
  if(Z[0])Z[0].classList.add('erste');
  // Tankrechner
  const t=document.getElementById('tk');
  if(t){const q=+t.dataset.q,z=()=>{const s=Math.round(t.value*q);document.getElementById('tb').textContent=t.value+'\u00a0€';
    document.getElementById('ts').textContent=s+'\u00a0€';document.getElementById('tr').textContent=(t.value-s)+'\u00a0€'};t.addEventListener('input',z);z()}
  // Link kopieren
  document.querySelectorAll('[data-kopie]').forEach(k=>k.addEventListener('click',async()=>{let ok=true;
    try{await navigator.clipboard.writeText(k.dataset.kopie)}catch{ok=false}
    k.textContent=ok?'Link kopiert':'Kopieren nicht möglich';setTimeout(()=>k.textContent='Link kopieren',2500)}));
}
if(document.querySelector('main'))bereit();
