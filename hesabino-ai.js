/* Hesabino AI v1 — real server-side Workers AI assistant. Financial data is aggregated locally. */
(()=>{'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
const API='https://hesabino-telegram-cloud.aliboysad2021.workers.dev';
const $=q=>document.querySelector(q);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Math.round(Number(n)||0).toLocaleString('fa-IR')+' تومان';
const cfg=()=>{S.ai=S.ai||{};return S.ai};
const month=()=>typeof mk==='function'?mk(D()):String(D()).slice(0,7);
function summary(){
 const tx=Array.isArray(S.tx)?S.tx:[],today=typeof D==='function'?D():new Date().toISOString().slice(0,10),cur=month();
 const rows=tx.filter(x=>x&&['inc','exp'].includes(x.k)&&Number(x.a)>0);
 const total=(kind,p)=>rows.filter(x=>x.k===kind&&p(x)).reduce((n,x)=>n+(Number(x.a)||0),0);
 const cats={};rows.filter(x=>x.k==='exp'&&(typeof mk==='function'?mk(x.d)===cur:String(x.d||'').slice(0,7)===cur)).forEach(x=>{const c=String(x.cat||'سایر هزینه‌ها').slice(0,40);cats[c]=(cats[c]||0)+(Number(x.a)||0)});
 const daily={};rows.filter(x=>{const d=String(x.d||'');return /^\d{4}-\d{2}-\d{2}$/.test(d)&&Math.floor((Date.parse(today+'T12:00:00')-Date.parse(d+'T12:00:00'))/86400000)<=30&&d<=today}).forEach(x=>{const d=String(x.d);daily[d]=daily[d]||{income:0,expense:0};daily[d][x.k==='inc'?'income':'expense']+=Number(x.a)||0});
 const balance=total('inc',()=>true)-total('exp',()=>true)+(Array.isArray(S.ba)?S.ba.reduce((n,x)=>n+(Number(x.open)||0),0):0);
 return {currency:'تومان',today,month:cur,transactionsCount:rows.length,incomeToday:total('inc',x=>x.d===today),expenseToday:total('exp',x=>x.d===today),incomeMonth:total('inc',x=>(typeof mk==='function'?mk(x.d):String(x.d||'').slice(0,7))===cur),expenseMonth:total('exp',x=>(typeof mk==='function'?mk(x.d):String(x.d||'').slice(0,7))===cur),estimatedBalance:balance,expenseCategories:Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([category,amount])=>({category,amount})),dailyTrend:Object.entries(daily).sort((a,b)=>a[0].localeCompare(b[0])).slice(-31).map(([date,v])=>({date,...v})),upcomingInstallments:(Array.isArray(S.tx)?S.tx:[]).filter(x=>x.k==='ins'&&x.d>=today).slice(0,8).map(x=>({date:String(x.d),amount:Number(x.a)||0})),debtsCount:(Array.isArray(S.tx)?S.tx:[]).filter(x=>x.k==='debt').length};
}
async function request(path,question=''){
 const token=cfg().cloudToken||S.tg?.cloudToken;
 if(!token)throw new Error('برای استفاده از هوش مصنوعی، ابتدا حسابینو را از تنظیمات به فضای ابری جفت‌سازی کن.');
 const r=await fetch(API+path,{method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({question:String(question||'').slice(0,1200),summary:summary()})});
 let j={};try{j=await r.json()}catch(_){}
 if(!r.ok||j.error)throw new Error(j.error||('خطای سرور '+r.status));
 if(!j.answer)throw new Error('پاسخ هوش مصنوعی خالی بود.');
 return j.answer;
}
const history=[];
function panel(){
 const c=cfg();
 open('<h2>🤖 هوش مصنوعی حسابینو</h2><p class="empty">تحلیل واقعی با مدل هوش مصنوعی ابری؛ فقط جمع مبالغ، دسته‌بندی هزینه‌ها و روند روزانه ارسال می‌شود، نه شرح تراکنش‌ها یا اطلاعات بانکی.</p>'+
 '<div id="hes-ai-chat" class="item g" style="display:block;max-height:42vh;overflow:auto;min-height:110px">'+(cfg().lastDailyText?'<div style="margin:8px 0"><b>آخرین تحلیل روزانه</b><div style="white-space:pre-wrap;line-height:1.9">'+esc(cfg().lastDailyText)+'</div></div>':'')+(history.length?history.map(x=>'<div style="margin:9px 0"><small>'+esc(x.role)+'</small><div style="white-space:pre-wrap;line-height:1.9">'+esc(x.text)+'</div></div>').join(''):'<div class="empty">می‌توانی درباره هزینه‌ها، درآمد، روند ماهانه و پیشنهادهای بهبود مالی سؤال کنی.</div>')+'</div>'+
 '<textarea class="f" id="hes-ai-question" rows="2" placeholder="مثلاً چرا هزینه‌هایم این ماه بیشتر شده؟"></textarea>'+
 '<div class="row" style="gap:8px"><button class="btn" data-hes-ai="ask" style="flex:1">ارسال سؤال</button><button class="btn s" data-hes-ai="daily">تحلیل امروز</button></div>'+
 '<label style="display:flex;align-items:center;gap:8px;margin:12px 2px;font-size:12px"><input type="checkbox" id="hes-ai-auto" '+(c.dailyAuto?'checked':'')+'> اجرای تحلیل روزانه خودکار هنگام باز کردن برنامه</label>'+
 '<small style="color:var(--mu)">اجرای خودکار فقط پس از فعال‌سازی این گزینه انجام می‌شود و به اتصال اینترنت و جفت‌سازی ابری نیاز دارد.</small>');
}
function showResult(role,text){history.push({role,text});if(history.length>24)history.splice(0,2);panel()}
async function ask(){
 const q=$('#hes-ai-question')?.value?.trim();if(!q)return toast('سؤال را بنویس');
 const b=document.querySelector('[data-hes-ai="ask"]');if(b)b.disabled=true;
 history.push({role:'شما',text:q});panel();
 try{const a=await request('/api/ai/chat',q);showResult('حسابینو AI',a)}
 catch(e){showResult('خطا',String(e.message||e))}
 finally{const x=document.querySelector('[data-hes-ai="ask"]');if(x)x.disabled=false}
}
async function daily(silent=false){
 const b=document.querySelector('[data-hes-ai="daily"]');if(b)b.disabled=true;
 try{const a=await request('/api/ai/analyze','گزارش تحلیلی روزانه بساز. درآمد و هزینه امروز، مقایسه روند ۳۰ روزه، دسته‌های پرهزینه، موارد غیرعادی و سه پیشنهاد عملی را بررسی کن. اگر داده کافی نیست، صریح بگو و چیزی حدس نزن.');if(silent){cfg().lastDailyText=a;cfg().lastDailyAnalysis=typeof D==='function'?D():new Date().toISOString().slice(0,10);save();if(typeof toast==='function')toast('تحلیل روزانه هوشمند آماده شد؛ در بخش هوش مصنوعی قابل مشاهده است.')}else showResult('تحلیل روزانه حسابینو',a);cfg().lastDailyAnalysis=typeof D==='function'?D():new Date().toISOString().slice(0,10);save()}
 catch(e){if(!silent)showResult('خطا',String(e.message||e));else console.warn('[Hesabino AI]',e)}
 finally{const x=document.querySelector('[data-hes-ai="daily"]');if(x)x.disabled=false}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hes-ai]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(b.dataset.hesAi==='ask')ask();if(b.dataset.hesAi==='daily')daily(false)},true);
document.addEventListener('change',e=>{if(e.target?.id==='hes-ai-auto'){cfg().dailyAuto=!!e.target.checked;save();toast(e.target.checked?'تحلیل خودکار روزانه فعال شد':'تحلیل خودکار روزانه غیرفعال شد')}});
if(typeof window.settingsTilesHTML==='function'){const old=window.settingsTilesHTML;window.settingsTilesHTML=function(){return old()+'<div class="set g"><span>🤖 هوش مصنوعی واقعی حسابینو</span><button class="btn s" data-hes-ai-open>گفت‌وگو و تحلیل</button></div>'}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-hes-ai-open]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();panel()},true);
let autoTimer=0;
function maybeDaily(){const c=cfg(),today=typeof D==='function'?D():new Date().toISOString().slice(0,10);if(!c.dailyAuto||!(c.cloudToken||S.tg?.cloudToken)||c.lastDailyAnalysis===today||document.hidden)return;clearTimeout(autoTimer);autoTimer=setTimeout(()=>{if(!document.hidden)daily(true)},5000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)maybeDaily()});window.addEventListener('online',maybeDaily);maybeDaily();
window.HesabinoAI={summary,analyze:()=>daily(false)};
})();