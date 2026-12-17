/* Hesabino Telegram Cloud bridge v13
   Cloudflare Worker webhook is the only Telegram update receiver.
   The app pairs once, pulls approved transactions, saves locally, then ACKs.
*/
(()=>{'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
const TAG='[Hesabino Telegram Cloud v13]';
const API='https://hesabino-telegram-cloud.aliboysad2021.workers.dev';
const $=s=>document.querySelector(s);
const cfg=()=>{S.tg=S.tg||{};const c=S.tg;if(c.incoming===undefined)c.incoming=true;if(c.daily===undefined)c.daily=true;if(!Array.isArray(c.cloudDone))c.cloudDone=[];return c};
const fa=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>typeof D==='function'?D():new Date().toISOString().slice(0,10);
const month=()=>typeof mk==='function'?mk(today()):today().slice(0,7);
const validPair=s=>String(s||'').trim().length>=6;
function isPersisted(p){
 const id=String(p&&p.id||'');if(!id)return false;
 let stored;try{stored=JSON.parse(localStorage.getItem('hesabino-v1')||'{}')}catch(_){stored={}}
 const tx=Array.isArray(stored.tx)?stored.tx:[];
 if(p.vpnSale){
  const names=Array.isArray(p.usernames)&&p.usernames.length?p.usernames:['فروش تلگرامی'];
  return names.every((name,index)=>(stored.vs||[]).some(x=>String(x.telegramCloudId||'')===id&&String(x.cn)===String(name).slice(0,64)))&&names.every((_,index)=>tx.some(x=>String(x.telegramCloudId||'')===id+':'+index));
 }
 if(p.vpn){
  const moduleRows=p.kind==='inc'?(stored.vs||[]):(stored.vx||[]);
  return moduleRows.some(x=>String(x.telegramCloudId||'')===id)&&tx.some(x=>String(x.telegramCloudId||'')===id);
 }
 return tx.some(x=>String(x.telegramCloudId||'')===id);
}
let busy=false,timer=0,lastErr='',retryCount=0;
const RETRY_BASE=12000,RETRY_MAX=300000,SNAPSHOT_INTERVAL=60000;
const retryDelay=()=>Math.min(RETRY_MAX,RETRY_BASE*Math.pow(2,Math.min(5,retryCount)));
async function call(path,method='GET',body){
 const c=cfg();if(!c.cloudToken)throw new Error('ابتدا حسابینو را با کد اتصال ابری جفت‌سازی کن.');
 const r=await fetch(API+path,{method,headers:{'Authorization':'Bearer '+c.cloudToken,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 let j={};try{j=await r.json()}catch(_){}
 if(!r.ok||j.error)throw new Error(j.error||('خطای سرور '+r.status));
 return j;
}
function addApproved(p){
 const c=cfg(),id=String(p.id||'');if(!id)throw new Error('شناسه تراکنش ابری نامعتبر است.');
 if(c.cloudDone.includes(id)&&isPersisted(p))return false;
 if(c.cloudDone.includes(id))c.cloudDone=c.cloudDone.filter(x=>x!==id);
 const amount=Math.round(Number(p.amount)||0);if(!(amount>0))throw new Error('مبلغ تراکنش ابری نامعتبر است.');
 const kind=p.kind==='inc'?'inc':p.kind==='exp'?'exp':'';
 if(!kind)throw new Error('نوع تراکنش ابری نامعتبر است.');
 const createdAt=Date.parse(p.created_at||'');
 const stamp=Number.isFinite(createdAt)?new Date(createdAt):new Date();
 const date=[stamp.getFullYear(),String(stamp.getMonth()+1).padStart(2,'0'),String(stamp.getDate()).padStart(2,'0')].join('-'),desc=String(p.description||'ثبت از تلگرام').slice(0,160);
 if(p.vpnSale&&kind==='inc'){
  S.vc=S.vc||[];S.vp=S.vp||[];S.vs=S.vs||[];S.tx=S.tx||[];
  const names=Array.isArray(p.usernames)&&p.usernames.length?p.usernames:['فروش تلگرامی'];
  const service=p.service==='tunnelino'||p.service==='saronet'?p.service:'other';
  const days=Math.max(1,Number(p.durationDays)||30),months=Math.max(1,Math.round(days/30));
  const unitPrice=Math.max(1,Number(p.unitPrice)||Math.round(amount/names.length));
  names.forEach((username,index)=>{
   const customerName=String(username).slice(0,64);
   let customer=S.vc.find(x=>String(x.n)===customerName);
   if(!customer){customer={id:Date.now()+index+Math.floor(Math.random()*10000),n:customerName,ph:'',tg:''};S.vc.push(customer);}
   const planName=(service==='tunnelino'?'تونلینو':service==='saronet'?'سارونت':'VPN')+' · '+days+' روز · '+String(p.platform||'نامشخص');
   let plan=S.vp.find(x=>x.n===planName&&x.service===service&&Number(x.s)===unitPrice);
   if(!plan){plan={id:Date.now()+100+index+Math.floor(Math.random()*10000),n:planName,mo:months,s:unitPrice,c:0,service};S.vp.push(plan);}
   const saleId=Date.now()+200+index+Math.floor(Math.random()*10000);
   if(!S.vs.some(x=>String(x.telegramCloudId||'')===id&&String(x.cn)===customerName)){
    const end=typeof endOf==='function'?endOf(date,months):date;
    S.vs.push({id:saleId,ci:customer.id,cn:customerName,pi:plan.id,pn:planName,service,sale:unitPrice,cost:0,d:date,e:end,paid:unitPrice,telegram:true,telegramCloudId:id,platform:p.platform||'نامشخص',durationDays:days});
   }
   if(!S.tx.some(x=>String(x.telegramCloudId||'')===id+':'+index)){
    const tx=typeof T==='function'?T('inc','فروش VPN: '+customerName+' · '+planName,unitPrice,date):{id:saleId,k:'inc',t:'فروش VPN: '+customerName+' · '+planName,a:unitPrice,d:date};
    tx.telegram=true;tx.telegramCloudId=id+':'+index;tx.vpnSale=true;S.tx.push(tx);
   }
  });
 }else if(p.vpn){
  if(kind==='inc'){
   S.vs=S.vs||[];
   if(!S.vs.some(x=>String(x.telegramCloudId||'')===id))S.vs.push({id:Date.now()+Math.floor(Math.random()*10000),ci:null,cn:'ثبت تلگرامی',pi:null,pn:desc,service:'other',sale:amount,cost:0,d:date,e:date,paid:amount,telegram:true,telegramCloudId:id});
  }else{
   S.vx=S.vx||[];
   if(!S.vx.some(x=>String(x.telegramCloudId||'')===id))S.vx.push({id:Date.now()+Math.floor(Math.random()*10000),t:desc,a:amount,d:date,service:'other',telegram:true,telegramCloudId:id});
  }
  // VPN-category transactions must also appear in the main accounting ledger.
  S.tx=S.tx||[];
  if(!S.tx.some(x=>String(x.telegramCloudId||'')===id)){
   const tx=typeof T==='function'?T(kind,desc,amount,date):{id:Date.now(),k:kind,t:desc,a:amount,d:date};
   tx.telegram=true;tx.telegramCloudId=id;tx.vpn=true;S.tx.push(tx);
  }
 }else{
  S.tx=S.tx||[];
  const x=typeof T==='function'?T(kind,desc,amount,date):{id:Date.now(),k:kind,t:desc,a:amount,d:date};
  x.telegram=true;x.telegramCloudId=id;
  if(!S.tx.some(row=>String(row.telegramCloudId||'')===id))S.tx.push(x);
 }
 c.cloudDone.push(id);c.cloudDone=c.cloudDone.slice(-500);
 if(save()===false)throw new Error('ذخیره محلی حسابینو ناموفق بود؛ تراکنش ابری تأیید نمی‌شود.');
 if(!isPersisted(p))throw new Error('ثبت تراکنش در حافظه دستگاه تأیید نشد؛ تراکنش ابری در صف باقی می‌ماند.');
 return true;
}
async function pushSnapshot(){
 const c=cfg();if(!c.cloudToken)return;
 const t=today(),m=month(),tx=S.tx||[];
 const total=(kind,p)=>tx.filter(x=>x.k===kind&&p(x)).reduce((a,x)=>a+(Number(x.a)||0),0);
 const income_today=total('inc',x=>x.d===t),expense_today=total('exp',x=>x.d===t);
 const income_month=total('inc',x=>typeof mk==='function'?mk(x.d)===m:String(x.d||'').slice(0,7)===m);
 const expense_month=total('exp',x=>typeof mk==='function'?mk(x.d)===m:String(x.d||'').slice(0,7)===m);
 const balance=total('inc',()=>true)-total('exp',()=>true)+(S.ba||[]).reduce((a,x)=>a+(Number(x.open)||0),0);
 await call('/api/snapshot','POST',{income_today,expense_today,income_month,expense_month,balance});
}
async function syncNow(silent=false){
 const c=cfg();if(!c.cloudToken||busy||!c.incoming)return;
 busy=true;
 try{
  const result=await call('/api/pull');
  const items=Array.isArray(result.items)?result.items:[];
  const ack=[];let localChanged=false;
  for(const item of items){
   const id=String(item.id||'');if(!id)continue;
   if(isPersisted(item)){
    if(!c.cloudDone.includes(id)){c.cloudDone.push(id);c.cloudDone=c.cloudDone.slice(-500);localChanged=true}
    ack.push(id);continue;
   }
   addApproved(item);
   if(!isPersisted(item))throw new Error('تراکنش '+id+' هنوز در دفتر مالی ذخیره نشده است؛ تأیید ابری انجام نشد.');
   ack.push(id);localChanged=true;
  }
  if(ack.length)await call('/api/ack','POST',{ids:ack});
  if(localChanged&&typeof save==='function')save();
  const snapshotAt=Date.parse(c.lastSnapshotPushAt||'')||0;
  const snapshotDue=Date.now()-snapshotAt>=SNAPSHOT_INTERVAL;
  if(ack.length||snapshotDue){
   await pushSnapshot();
   c.lastSnapshotPushAt=new Date().toISOString();
   c.lastCloudSync=c.lastSnapshotPushAt;
   c.lastCloudError='';lastErr='';
   save();
  }else if(c.lastCloudError){
   c.lastCloudError='';lastErr='';save();
  }
  retryCount=0;
  if(ack.length&&typeof render==='function')render();
  if(!silent&&typeof toast==='function')toast(ack.length?'همگام‌سازی موفق؛ '+fa(ack.length)+' تراکنش وارد حسابینو شد.':'حسابینو به‌روز است؛ تراکنش تأییدنشده‌ای در صف نیست.');
 }catch(e){
  c.lastCloudError=String(e&&e.message||e).slice(0,200);
  retryCount=Math.min(8,retryCount+1);
  if(!silent&&typeof toast==='function')toast('همگام‌سازی: '+c.lastCloudError);
  if(c.lastCloudError!==lastErr){console.warn(TAG,e);lastErr=c.lastCloudError;save()}
 }finally{busy=false}
}
function start(){clearTimeout(timer);const tick=async()=>{if(!document.hidden&&cfg().cloudToken&&cfg().incoming){await syncNow(true);timer=setTimeout(tick,retryCount?retryDelay():RETRY_BASE);return}timer=setTimeout(tick,RETRY_BASE)};timer=setTimeout(tick,1500)}
async function pair(){
 const c=cfg(),code=String(($('#hes-tg-pair')||{}).value||'').trim();
 if(!validPair(code))throw new Error('کد اتصال ابری را وارد کن.');
 const r=await fetch(API+'/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
 let j={};try{j=await r.json()}catch(_){}
 if(!r.ok||!j.token)throw new Error(j.error||'جفت‌سازی انجام نشد؛ کد اتصال را بررسی کن.');
 c.cloudToken=j.token;c.cloudPairedAt=new Date().toISOString();c.lastCloudError='';
 save();await syncNow(true);start();
}
async function showDevices(){
 const result=await call('/api/devices');
 const rows=Array.isArray(result.devices)?result.devices:[];
 const body=rows.length?rows.map(d=>'<div class="item g" style="display:flex;align-items:center;gap:8px;margin:8px 0"><div style="flex:1;min-width:0"><b>'+(d.current?'این دستگاه':'دستگاه متصل')+'</b><small style="display:block;color:var(--mu);direction:ltr;text-align:right">'+esc(d.created_at||'')+'</small></div>'+(d.current?'<span class="tag">فعلی</span>':'<button class="btn s" data-hes-tg-revoke="'+esc(d.id)+'">قطع دسترسی</button>')+'</div>').join(''):'<div class="empty">دستگاه فعالی متصل نیست.</div>';
 if(typeof open==='function')open('<h2>مدیریت دستگاه‌های متصل</h2><p class="empty">با قطع دسترسی، دستگاه انتخاب‌شده دیگر نمی‌تواند اطلاعات حسابینو را همگام کند.</p>'+body);
}
function panel(){
 const c=cfg(),paired=!!c.cloudToken;
 return '<section class="item g" style="display:block;margin-top:12px"><b>🤖 اتصال ابری تلگرام حسابینو</b>'+
 '<p class="empty" style="font-size:12px;padding:5px 0">پیام‌ها از طریق Webhook دریافت می‌شوند؛ پس از تأیید در تلگرام، تراکنش به‌صورت خودکار وارد دفتر حسابینو می‌شود. توکن ربات در برنامه ذخیره نمی‌شود.</p>'+
 (paired?'<div class="tag" style="display:inline-block;margin:7px 0">اتصال ابری جفت‌سازی شده</div>':'<input class="f" id="hes-tg-pair" type="password" autocomplete="off" placeholder="کد اتصال ابری (PAIR_CODE)" style="direction:ltr;margin:6px 0">')+
 '<label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="hes-tg-in" '+(c.incoming?'checked':'')+'> دریافت و ثبت تراکنش‌های تأییدشده</label>'+
 '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">'+
 (paired?'<button class="btn s" data-hes-tg="sync">همگام‌سازی همین حالا</button><button class="btn s" data-hes-tg="devices">مدیریت دستگاه‌ها</button><button class="btn s" data-hes-tg="unlink">قطع اتصال این دستگاه</button>':'<button class="btn s" data-hes-tg="pair">اتصال حسابینو</button>')+
 '</div>'+
 '<small style="display:block;color:var(--mu);margin-top:8px">وضعیت: '+(c.lastCloudError?'<span style="color:var(--rd)">'+esc(c.lastCloudError)+'</span>':c.lastCloudSync?'متصل · آخرین همگام‌سازی '+esc(c.lastCloudSync):paired?'اتصال برقرار است؛ در انتظار همگام‌سازی':'هنوز جفت‌سازی نشده')+'</small>'+
 '<small style="display:block;color:var(--mu);margin-top:5px">گزارش روزانه ابری طبق زمان‌بندی سرور ارسال می‌شود. حسابینو برای دریافت تراکنش‌ها باید گاهی باز باشد.</small></section>';
}
window.HesabinoTelegramCloud={syncNow:(silent=false)=>syncNow(silent),isPersisted};
window.tgHTML=panel;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-hes-tg]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 const c=cfg(),action=b.dataset.hesTg;
 try{
  if(action==='pair'){b.disabled=true;await pair();if(typeof toast==='function')toast('اتصال ابری حسابینو برقرار شد.');if(typeof render==='function')render();return}
  if(action==='devices'){b.disabled=true;await showDevices();return}
  if(action==='sync'){b.disabled=true;await syncNow(false);return}
  if(action==='unlink'){
   if(!confirm('اتصال ابری این دستگاه قطع شود؟ اطلاعات مالی محلی حذف نمی‌شود.'))return;
   c.cloudToken='';c.cloudPairedAt='';c.lastCloudError='';save();if(typeof render==='function')render();if(typeof toast==='function')toast('اتصال این دستگاه قطع شد.');return;
  }
 }catch(err){c.lastCloudError=String(err&&err.message||err);save();if(typeof toast==='function')toast(c.lastCloudError);console.warn(TAG,err)}
 finally{b.disabled=false}
},true);
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-hes-tg-revoke]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 const id=b.dataset.hesTgRevoke;
 if(!confirm('دسترسی این دستگاه به حسابینو قطع شود؟'))return;
 b.disabled=true;
 try{await call('/api/devices/revoke','POST',{id});if(typeof toast==='function')toast('دسترسی دستگاه قطع شد.');await showDevices()}
 catch(err){if(typeof toast==='function')toast(String(err&&err.message||err))}
 finally{b.disabled=false}
},true);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='hes-tg-in'){const c=cfg();c.incoming=!!e.target.checked;save();if(c.incoming){start();syncNow(true)}else clearTimeout(timer);if(typeof toast==='function')toast(c.incoming?'دریافت تراکنش‌های تأییدشده فعال شد.':'دریافت خودکار متوقف شد.')}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){start();syncNow(true)}});
window.addEventListener('online',()=>{start();syncNow(true)});
start();
console.info(TAG,'cloud bridge ready; webhook mode (no getUpdates polling)');
})();