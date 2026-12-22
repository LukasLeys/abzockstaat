// Leseprobe-Formular: im Entwurf wird nichts verschickt, die Seite sagt das auch.
document.addEventListener('submit', e => {
  const f = e.target.closest('.lp'); if (!f) return;
  e.preventDefault();
  f.querySelector('[role=status]').textContent =
    'Entwurf: Auf der echten Seite ginge jetzt eine Bestätigungsmail an ' + f.querySelector('input').value + '.';
});
// Sprungmarken selbst ansteuern, damit sie auch in der gebündelten Datei funktionieren
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault();
  const ziel = a.hash.length > 1 && document.getElementById(a.hash.slice(1));
  if (ziel) ziel.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
});
