// @capacitor/background-runner — حسابینو: ارسال گزارش شبانه وقتی برنامه بسته است
const lt = (off) => { const d = new Date(Date.now() - (off || 0) * 60000), p = (n) => String(n).padStart(2, '0'); return { date: d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };

addEventListener('saveReport', (resolve, reject, args) => {
  try { CapacitorKV.set('cfg', JSON.stringify(args || {})); resolve(); } catch (e) { reject(String(e)); }
});

addEventListener('getSent', (resolve) => {
  try { const r = CapacitorKV.get('sent'); resolve({ sent: (r && r.value) || '' }); } catch (e) { resolve({ sent: '' }); }
});

addEventListener('checkReport', async (resolve, reject) => {
  try {
    const r = CapacitorKV.get('cfg');
    const c = r && r.value ? JSON.parse(r.value) : null;
    if (!c || !c.on || !c.token || !c.chat) return resolve();
    const now = lt(c.off), m = /^(\d{1,2}):(\d{2})$/.exec(c.time || '22:00') || [0, 22, 0];
    const sent = CapacitorKV.get('sent');
    // فقط وقتی گزارشِ امروز آماده است (برنامه امروز باز شده) و هنوز نرفته
    if (c.date !== now.date || now.min < (+m[1]) * 60 + (+m[2]) || (sent && sent.value === now.date)) return resolve();
    const res = await fetch('https://api.telegram.org/bot' + c.token + '/sendMessage', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: c.chat, text: c.text })
    });
    const j = await res.json();
    if (j && j.ok) CapacitorKV.set('sent', now.date);
    resolve();
  } catch (e) { reject(String(e)); }
});
