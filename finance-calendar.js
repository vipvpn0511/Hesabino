/* Hesabino financial calendar: daily totals from the real transaction ledger. */
(()=>{'use strict';
if(typeof S==='undefined'||!Array.isArray(S.tx))return;
const fa=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const persianParts=d=>{const p=new Intl.DateTimeFormat('en-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d);return {y:+p.find(x=>x.type==='year').value,m:+p.find(x=>x.type==='month').value,d:+p.find(x=>x.type==='day').value}};
const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const parse=s=>{const a=String(s||'').slice(0,10).split('-').map(Number);return a.length===3&&a.every(Number.isFinite)?new Date(a[0],a[1]-1,a[2],12):null};
const monthStart=seed=>{const p=persianParts(seed);for(let n=-40;n<=10;n++){const d=new Date(seed.getFullYear(),seed.getMonth(),seed.getDate()+n,12),q=persianParts(d);if(q.y===p.y&&q.m===p.m&&q.d===1)return d}return new Date(seed.getFullYear(),seed.getMonth(),1,12)};
const shiftMonth=(seed,delta)=>{const first=monthStart(seed),probe=new Date(first.getFullYear(),first.getMonth()+delta,15,12);return monthStart(probe)};
const monthLabel=d=>d.toLocaleDateString('fa-IR-u-ca-persian',{year:'numeric',month:'long'});
const weekday=d=>(d.getDay()+1)%7;
let shown=monthStart(parse(typeof D==='function'?D():iso(new Date()))||new Date());
const totals=()=>{const map=new Map();for(const x of S.tx){if(!x||!['inc','exp'].includes(x.k))continue;const key=String(x.d||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(key))continue;const z=map.get(key)||{inc:0,exp:0};z[x.k]+=Number(x.a)||0;map.set(key,z)}return map};
function openCalendar(){
 const sh=document.querySelector('#sh'),ov=document.querySelector('#ov');if(!sh||!ov)return;
 const data=totals(),first=monthStart(shown),p=persianParts(first),days=[];
 for(let n=0;n<40;n++){const d=new Date(first.getFullYear(),first.getMonth(),first.getDate()+n,12),q=persianParts(d);if(q.y!==p.y||q.m!==p.m)break;days.push(d)}
 const offset=weekday(first),today=typeof D==='function'?D():iso(new Date());
 const cells=Array.from({length:offset},()=>'<div class="cal-day empty"></div>');
 for(const d of days){const key=iso(d),v=data.get(key)||{inc:0,exp:0},q=persianParts(d);cells.push('<button type="button" class="cal-day'+(key===today?' today':'')+'" data-hes-cal-day="'+key+'"><span class="num">'+q.d.toLocaleString('fa-IR')+'</span>'+(v.inc?'<span class="inc">＋'+fa(v.inc)+'</span>':'<span class="inc">&nbsp;</span>')+(v.exp?'<span class="exp">−'+fa(v.exp)+'</span>':'<span class="exp">&nbsp;</span>')+'</button>')}
 const monthDays=days.map(iso),monthInc=monthDays.reduce((s,k)=>s+(data.get(k)?.inc||0),0),monthExp=monthDays.reduce((s,k)=>s+(data.get(k)?.exp||0),0);
 sh.innerHTML='<div class="hes-cal-head"><button type="button" data-hes-cal-nav="-1">›</button><b>'+monthLabel(first)+'</b><button type="button" data-hes-cal-nav="1">‹</button></div><div class="cal-legend"><span><i style="background:var(--gr)"></i>درآمد</span><span><i style="background:var(--rd)"></i>هزینه</span></div><div class="cal-grid">'+['ش','ی','د','س','چ','پ','ج'].map(x=>'<div class="cal-week">'+x+'</div>').join('')+cells.join('')+'</div><div class="hes-cal-summary"><span>درآمد ماه <b style="color:var(--gr)">'+fa(monthInc)+'</b></span><span>هزینه ماه <b style="color:var(--rd)">'+fa(monthExp)+'</b></span></div><p class="hes-cal-hint">برای دیدن ریز تراکنش‌ها، روی روز موردنظر بزن.</p>';
 sh.classList.add('o');ov.classList.add('o');
}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('.hes-date-trigger,[data-a="calendar"]');if(trigger){e.preventDefault();e.stopImmediatePropagation();openCalendar();return}
 const nav=e.target.closest('[data-hes-cal-nav]');if(nav){e.preventDefault();shown=shiftMonth(shown,Number(nav.dataset.hesCalNav)||0);openCalendar();return}
 const day=e.target.closest('[data-hes-cal-day]');if(day){e.preventDefault();const date=day.dataset.hesCalDay;if(typeof daySheet==='function')daySheet(date);else{const sh=document.querySelector('#sh');if(sh){sh.classList.remove('o')}if(typeof open==='function')open('<h2>تراکنش‌های روز</h2><p>'+date+'</p>')}return}
},true);
const style=document.createElement('style');style.textContent='.hes-cal-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px}.hes-cal-head button{width:36px;height:36px;border-radius:12px;background:var(--g);border:1px solid var(--gl);color:var(--tx);font-size:20px}.hes-cal-summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px;border:1px solid var(--gl);border-radius:14px;background:var(--g);font-size:11px}.hes-cal-summary span{display:grid;gap:5px}.hes-cal-summary b{font-size:13px}.hes-cal-hint{text-align:center;color:var(--mu);font-size:10px;margin:12px 0 2px}.cal-day{cursor:pointer}';document.head.appendChild(style);
})();