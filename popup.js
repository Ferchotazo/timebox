const $ = (id) => document.getElementById(id);
// 32 colores para ir variando
const COLORES = ['#e8664a', '#f08c3a', '#f2b134', '#c9c23a', '#8cc63f', '#4cb86b', '#2fae8f', '#26a6a6', '#2a9dc4', '#3b86d6', '#5571e0', '#6e5fe0', '#8a55d8', '#a54fc9', '#c04ab0', '#d4478f', '#e04a6e', '#d9534f', '#b5654a', '#9c7a4a', '#7d8c4a', '#5c9a5c', '#3f9a7c', '#33879a', '#3f6fae', '#5a5fb8', '#7454b0', '#8e4fa0', '#a8508a', '#bf5470', '#c86a5a', '#8f8f8f'];
const CIRC = 527.8;
let st = {}, timer;

const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const hoy = (t) => new Date(t).toDateString() === new Date().toDateString();

function pintar() {
  const a = st.activo;
  const color = a ? a.color : COLORES[st.colorIdx % 32];
  $('arco').style.stroke = color; $('go').style.background = color;
  document.body.style.background = `linear-gradient(180deg, ${color}33, transparent 220px) no-repeat, var(--bg)`;
  $('config').hidden = !!a; $('extras').hidden = !a;
  if (a) {
    const falta = a.pausa ? a.resto : a.fin - Date.now();
    $('tiempo').textContent = fmt(falta); $('tareaVer').textContent = a.tarea;
    $('arco').style.strokeDashoffset = CIRC * (1 - falta / (a.min * 60000));
    $('go').textContent = 'Parar'; $('pausa').textContent = a.pausa ? '▶ Seguir' : '❚❚ Pausa';
  } else {
    const m = +$('min').value || 25;
    $('tiempo').textContent = fmt(m * 60000); $('tareaVer').textContent = ''; $('arco').style.strokeDashoffset = 0;
    $('go').textContent = 'Empezar';
  }
  document.querySelectorAll('#presets button').forEach(b => b.classList.toggle('on', +b.dataset.m === +$('min').value));
  document.querySelectorAll('[data-e]').forEach(b => b.classList.toggle('on', b.dataset.e === st.estilo));
  const deHoy = (st.historial || []).filter(h => hoy(h.cuando));
  $('hist').innerHTML = deHoy.map(h => `<li><span>✔ ${h.tarea ? h.tarea.replace(/</g, '&lt;') : 'Sin nombre'}</span><span class="muted">${h.min} min</span></li>`).join('') || '<li class="muted">Todavía nada. ¡Arrancá con uno!</li>';
  const tot = deHoy.reduce((s, h) => s + h.min, 0);
  $('hoyTotal').textContent = tot ? `Hoy: ${tot >= 60 ? Math.floor(tot / 60) + 'h ' : ''}${tot % 60}m enfocado` : '';
}

async function guardar(p) { Object.assign(st, p); await chrome.storage.local.set(p); pintar(); }

$('go').onclick = async () => {
  if (st.activo) { await chrome.alarms.clearAll(); return guardar({ activo: null }); }
  const min = Math.max(1, +$('min').value || 25);
  const idx = st.estilo === 'azar' ? Math.floor(Math.random() * 32) : (st.colorIdx + 1) % 32;
  const activo = { tarea: $('tarea').value.trim(), min, fin: Date.now() + min * 60000, color: COLORES[idx] };
  chrome.alarms.create('fin', { when: activo.fin }); chrome.alarms.create('tick', { periodInMinutes: 0.5 });
  guardar({ activo, colorIdx: idx, ultimaTarea: activo.tarea, ultimoMin: min });
};
$('pausa').onclick = async () => {
  const a = { ...st.activo };
  if (a.pausa) { a.fin = Date.now() + a.resto; a.pausa = false; chrome.alarms.create('fin', { when: a.fin }); }
  else { a.resto = a.fin - Date.now(); a.pausa = true; chrome.alarms.clear('fin'); }
  guardar({ activo: a });
};
$('mas5').onclick = () => {
  const a = { ...st.activo }; a.min += 5;
  if (a.pausa) a.resto += 300000; else { a.fin += 300000; chrome.alarms.create('fin', { when: a.fin }); }
  guardar({ activo: a });
};
$('presets').onclick = (e) => { if (e.target.dataset.m) { $('min').value = e.target.dataset.m; pintar(); } };
$('min').oninput = pintar;
$('tarea').onkeydown = (e) => { if (e.key === 'Enter') $('go').click(); };
document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => guardar({ estilo: b.dataset.e }));

(async () => {
  st = await chrome.storage.local.get({ activo: null, historial: [], estilo: 'secuencial', colorIdx: 0, ultimaTarea: '', ultimoMin: 25 });
  $('tarea').value = st.ultimaTarea; $('min').value = st.ultimoMin;
  pintar(); timer = setInterval(() => { if (st.activo && !st.activo.pausa) { if (st.activo.fin <= Date.now()) chrome.storage.local.get(null).then(s => { st = s; pintar(); }); else pintar(); } }, 1000);
  $('tarea').focus();
})();
chrome.storage.onChanged.addListener((c) => { for (const [k, v] of Object.entries(c)) st[k] = v.newValue; pintar(); });
