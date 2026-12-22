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
