async function badge() {
  const { activo } = await chrome.storage.local.get('activo');
  if (!activo) return chrome.action.setBadgeText({ text: '' });
  const falta = activo.pausa ? activo.resto : activo.fin - Date.now();
  const min = Math.max(0, Math.ceil(falta / 60000));
  chrome.action.setBadgeBackgroundColor({ color: activo.pausa ? '#777' : activo.color });
  chrome.action.setBadgeText({ text: activo.pausa ? '❚❚' : min + 'm' });
}

async function terminar() {
  const { activo, historial = [] } = await chrome.storage.local.get(['activo', 'historial']);
  if (!activo) return;
  historial.unshift({ tarea: activo.tarea, min: activo.min, cuando: Date.now() });
  await chrome.storage.local.set({ activo: null, historial: historial.slice(0, 200) });
  chrome.alarms.clear('tick');
  chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon128.png', title: '⏰ ¡Se terminó el tiempo!', message: `${activo.tarea || 'Tu timebox'} · ${activo.min} minutos. ¡Bien ahí!`, priority: 2, requireInteraction: true });
  badge();
}

chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name === 'fin') terminar();
  if (a.name === 'tick') badge();
});
chrome.storage.onChanged.addListener((c) => { if (c.activo) badge(); });
chrome.runtime.onStartup.addListener(badge);
