import { beispiele, Kern, type Entwurf } from './kern.ts'
import { entwurf as e01 } from './e01_kaliber.ts'
import { entwurf as e02 } from './e02_phillips.ts'
import { entwurf as e03 } from './e03_linien.ts'
import { entwurf as e04 } from './e04_tafel.ts'
import { entwurf as e05 } from './e05_partitur.ts'
import { entwurf as e06 } from './e06_bild.ts'
import { entwurf as e07 } from './e07_fluss.ts'
import { entwurf as e08 } from './e08_bericht.ts'
import { entwurf as e09 } from './e09_rad.ts'
import { entwurf as e10 } from './e10_stadt.ts'
declare const BILDER: Record<string, string>
const alle: Entwurf[] = [e01, e02, e03, e04, e05, e06, e07, e08, e09, e10], k = new Kern(), haupt = document.querySelector<HTMLElement>('#haupt')!, wahl = document.querySelector<HTMLElement>('#wahl')!
;(window as unknown as { kern: Kern }).kern = k
const stil = document.createElement('style'); stil.textContent = alle.map((e) => e.css).join('\n'); document.head.append(stil)
wahl.innerHTML = `<button type="button" class="titel" data-geh="">Zehn Entwürfe</button>${alle.map((e, i) => `<button type="button" class="nr" data-geh="${e.id}" title="${e.name}" aria-label="Entwurf ${i + 1}: ${e.name}">${i + 1}</button>`).join('')}<span class="akt" aria-live="polite"></span><select aria-label="Beispiel laden"><option value="">Beispiel laden</option>${beispiele.map((b, i) => `<option value="${i}">${b[0]}</option>`).join('')}</select><button type="button" class="btn">Zurücksetzen</button>`
let weg: (() => void) | null = null
const zeige = () => {
  const id = location.hash.slice(1), i = alle.findIndex((e) => e.id === id), e = alle[i]; weg?.(); weg = null; haupt.replaceChildren(); scrollTo(0, 0)
  wahl.querySelectorAll<HTMLElement>('.nr').forEach((b) => b.setAttribute('aria-current', String(b.dataset.geh === id))); wahl.querySelector('.akt')!.textContent = e ? e.name : ''; document.title = e ? `${e.name}: Räderwerk, Entwurf ${i + 1}` : 'Räderwerk: zehn Entwürfe'
  const d = document.createElement('div'); haupt.append(d)
  if (e) { d.className = `entwurf d-${e.id}`; weg = e.mount(d, k) }
  else { d.id = 'start'; d.innerHTML = `<h1>Zehn Entwürfe für das Räderwerk</h1><p>Jeder Entwurf rechnet mit dem echten Modell für Österreich. Regler, die Sie in einem stellen, bleiben beim Wechsel erhalten, so lassen sich alle mit derselben Frage vergleichen. Oben wechseln Sie, auch mit den Tasten 1 bis 0.</p><ol>${alle.map((x, n) => `<li><button type="button" data-geh="${x.id}"><img src="${BILDER[x.id] ?? ''}" alt="Bildschirmfoto ${x.name}" loading="lazy"><h2>${n + 1}. ${x.name}</h2></button><p>${x.satz}</p><dl><dt>Stärke</dt><dd>${x.stark}</dd><dt>Schwäche</dt><dd>${x.schwach}</dd></dl></li>`).join('')}</ol>`; d.querySelectorAll<HTMLElement>('[data-geh]').forEach((b) => b.addEventListener('click', () => { location.hash = b.dataset.geh! })) }
}
wahl.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-geh]'); if (b) location.hash = b.dataset.geh!; if ((e.target as Element).classList.contains('btn')) k.lade({}) })
wahl.querySelector('select')!.addEventListener('change', (e) => { const s = e.target as HTMLSelectElement; if (s.value) k.lade(beispiele[+s.value][1]); s.value = '' })
addEventListener('keydown', (e) => { if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as Element).closest('select')) location.hash = alle[(+e.key + 9) % 10].id })
addEventListener('hashchange', zeige); zeige()
