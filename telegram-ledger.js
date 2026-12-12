/* Hesabino Telegram bridge — reliable foreground long polling */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
const TAG='[hesabino-telegram-ledger]';
const cfg=()=>{S.tg=S.tg||{};return S.tg};
const digits=s=>String(s||'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const validToken=s=>/^\d{5,}:[\w-]{20,}$/.test(String(s||''));
const validChat=s=>/^-?\d{5,}$/.test(String(s||''));
const norm=s=>digits(s).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim();
const apiBase=()=> 'https://api.telegram.org/bot'+cfg().token+'/';

function apiError(j,status){
 const d=String(j&&j.description||'');
 if(status===409||/Conflict:|terminated by other getUpdates|webhook/i.test(d))
  return new Error(/webhook/i.test(d)?'برای این ربات Webhook فعال است؛ دریافت مستقیم پیام با getUpdates تا زمان حذف Webhook ممکن نیست.':'هم‌زمان یک دریافت‌کننده دیگر با همین توکن فعال است. برنامه یا سرور دیگری را که همین ربات را می‌خواند متوقف کن.');
 if(status===401||/Unauthorized/i.test(d))return new Error('توکن ربات اشتباه یا باطل شده است؛ توکن کامل را دوباره ذخیره کن.');
 if(/chat not found/i.test(d))return new Error('Chat ID پیدا نشد؛ ابتدا از همان حساب به ربات /start بفرست و Chat ID خصوصی را بررسی کن.');
 if(/bot was blocked/i.test(d))return new Error('ربات توسط حساب شما مسدود شده است؛ در تلگرام آن را از حالت مسدود خارج کن.');
 return new Error(d||('پاسخ نامعتبر از تلگرام'+(status?' ('+status+')':'')));
}
async function api(method,body){
 const url=apiBase()+method;
 let response,data;
 try{
  response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})});
  data=await response.json();
 }catch(err){
  const cap=window.Capacitor,plug=cap&&cap.Plugins&&cap.Plugins.CapacitorHttp;
  if(cap&&typeof cap.isNativePlatform==='function'&&cap.isNativePlatform()&&plug&&typeof plug.request==='function'){
   try{
    const r=await plug.request({url,method:'POST',headers:{'Content-Type':'application/json'},data:body||{}});
    data=r&&r.data;response={status:r&&r.status,ok:(r&&r.status>=200&&r.status<300)};
   }catch(nativeErr){throw new Error('ارتباط با تلگرام برقرار نشد: '+String(nativeErr&&nativeErr.message||nativeErr).slice(0,100))}
  }else{
   throw new Error('ارتباط شبکه برقرار نشد. در نسخه وب ممکن است محدودیت CORS مرورگر مانع اتصال مستقیم شود؛ نسخه APK با CapacitorHttp را امتحان کن.');
  }
 }
 if(!data||data.ok!==true)throw apiError(data,response&&response.status);
 return data;
}
const send=(chat,text,markup)=>api('sendMessage',{chat_id:chat,text,reply_markup:markup});
function amountFrom(text){
 const s=norm(text),re=/(\d[\d,٬.]*)(?:\s*(میلیارد|میلیون|هزار))?(?:\s*(تومان|تومن|ریال))?/g;
 let m;
 while((m=re.exec(s))){
  const d=m[1].replace(/[,.٬]/g,'');
  const before=s.slice(Math.max(0,m.index-1),m.index),after=s.slice(re.lastIndex,re.lastIndex+1);
  if(/^\d{4}[./]\d{1,2}[./]\d{1,2}$/.test(m[1])||before==='/'||before==='-'||after==='/'||after==='-')continue;
  if(!d||d.length>13||/^(?:0?9\d{9}|98\d{10})$/.test(d))continue;
  let n=Number(d)*(m[2]==='میلیارد'?1e9:m[2]==='میلیون'?1e6:m[2]==='هزار'?1e3:1);
  if(m[3]==='ریال')n=Math.round(n/10);
  n=Math.round(n);
  if(Number.isFinite(n)&&n>0&&n<=5e12)return {value:n,raw:m[0],unit:m[3]||''};
 }
 return null;
}
function parseMessage(text){
 const s=norm(text);
 if(/انتقال|کارت\s*به\s*کارت|جابجایی|حواله|پایا|ساتنا/.test(s))return {error:'انتقال وجه را برای جلوگیری از ثبت اشتباه، خودکار وارد درآمد یا هزینه نمی‌کنم.'};
 const inc=/(درآمد|واریز|دریافت|گرفتم|گرفته‌ام|فروختم|فروش|رسید|بستانکار|وصول)/.test(s);
 const exp=/(هزینه|خرج|پرداخت|خریدم|خرید|برداشت|دادم|پرداختم|صرف کردم|کسر شد)/.test(s);
 if(inc===exp)return {error:'نوع تراکنش مشخص نیست. ابتدای پیام «درآمد» یا «هزینه» بنویس.'};
 const amount=amountFrom(s);
 if(!amount)return {error:'مبلغ قابل تشخیص نیست. نمونه: «درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی».'};
 let date=typeof D==='function'?D():new Date().toISOString().slice(0,10);
 if(/پریروز/.test(s)&&typeof D==='function')date=D(-2);else if(/دیروز/.test(s)&&typeof D==='function')date=D(-1);
 const vpn=/(vpn|وی\s*پی\s*ان|فیلترشکن|اشتراک\s*وی\s*پی)/i.test(s);
 let desc=String(text||'').trim().replace(/[\r\n]+/g,' ').slice(0,100);
 desc=desc.replace(/^(?:درآمد|هزینه|خرج|فروش|پرداخت)\s*/,'').trim()||(vpn?'تراکنش VPN از تلگرام':'ثبت تلگرامی');
 let cat='';
 if(exp){
  if(/قطعه|لوازم|تجهیزات|ابزار/.test(s))cat='قطعه و تجهیزات';
  else if(/اجاره/.test(s))cat='اجاره';
  else if(/بنزین|تاکسی|اسنپ|حمل|پیک/.test(s))cat='حمل و نقل';
  else if(/حقوق|دستمزد/.test(s))cat='حقوق';
  else if(/غذا|ناهار|شام|خوراک/.test(s))cat='غذا و خوراک';
  else cat='سایر';
 }
 return {kind:inc?'inc':'exp',amount:amount.value,desc,date,vpn,cat};
}
function pendingList(){const c=cfg();c.pending=Array.isArray(c.pending)?c.pending:[];return c.pending}
function updatePreview(p){
 const mark={inline_keyboard:[[{text:'✅ تأیید و ثبت',callback_data:'hes_ok_'+p.id},{text:'لغو',callback_data:'hes_no_'+p.id}]]};
 const money=Number(p.amount).toLocaleString('fa-IR'),target=p.vpn?'پنل مستقل VPN':'دفتر درآمد و هزینه';
 return send(cfg().chat,'تراکنش شناسایی شد؛ برای ثبت، تأیید کن:\n\nنوع: '+(p.kind==='inc'?'درآمد':'هزینه')+'\nمبلغ: '+money+' تومان\nشرح: '+p.desc+'\nتاریخ: '+p.date+'\nمحل ثبت: '+target,mark);
}
function help(chat){return send(chat,'برای ثبت از این نمونه‌ها استفاده کن:\n\nدرآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی\nهزینه ۱۵۰۰۰۰ تومان خرید قطعه\n\nهر تراکنش قبل از ثبت از تو تأیید می‌گیرد.');}
async function handleMessage(m,u){
 const c=cfg(),chat=m.chat;
 if(!chat||chat.type!=='private'||String(chat.id)!==String(c.chat)||!m.from||String(m.from.id)!==String(c.chat))return;
 const text=String(m.text||'').trim();if(!text)return;
 if(/^\/(?:start|help)(?:@\w+)?$/i.test(text)){await help(chat.id);return}
 const p=parseMessage(text);
 if(p.error){await send(chat.id,p.error+'\n\nبرای راهنما /start را بفرست.');return}
 p.id=String(u.update_id);p.updateId=Number(u.update_id);p.created=Date.now();
 const list=pendingList(),existing=list.find(x=>String(x.updateId)===String(p.updateId));
 if(existing){await updatePreview(existing);return}
 list.push(p);c.pending=list.slice(-20);save();await updatePreview(p);
}
async function handleCallback(q){
 const c=cfg(),msg=q.message,chat=msg&&msg.chat;
 if(!chat||chat.type!=='private'||String(chat.id)!==String(c.chat)||!q.from||String(q.from.id)!==String(c.chat))return;
 const match=/^hes_(ok|no)_(\d+)$/.exec(String(q.data||''));if(!match)return;
 const list=pendingList(),idx=list.findIndex(x=>String(x.id)===match[2]),p=idx>=0?list[idx]:null;
 await api('answerCallbackQuery',{callback_query_id:q.id,text:p?'در حال بررسی':'این درخواست قبلاً بررسی شده'});
 if(!p)return;
 if(match[1]==='no'){list.splice(idx,1);save();await send(chat.id,'ثبت این تراکنش لغو شد.');return}
 const txid=Date.now()+Math.floor(Math.random()*1000);
 if(p.vpn){
  S.vs=S.vs||[];S.vx=S.vx||[];
  if(p.kind==='inc')S.vs.push({id:txid,ci:null,cn:'ثبت تلگرامی',pi:null,pn:p.desc,service:'other',sale:p.amount,cost:0,d:p.date,e:p.date,paid:p.amount,telegram:true});
  else S.vx.push({id:txid,t:p.desc,a:p.amount,d:p.date,service:'other',telegram:true});
 }else{
  S.tx=S.tx||[];
  const x=typeof T==='function'?T(p.kind,p.desc,p.amount,p.date):{id:txid,k:p.kind,t:p.desc,a:p.amount,d:p.date};
  x.telegram=true;if(p.kind==='exp'&&p.cat)x.cat=p.cat;S.tx.push(x);
 }
 list.splice(idx,1);save();
 if(typeof render==='function')render();
 if(typeof toast==='function')toast('تراکنش تلگرامی ثبت شد');
 await send(chat.id,'✅ ثبت شد: '+(p.kind==='inc'?'درآمد':'هزینه')+' '+Number(p.amount).toLocaleString('fa-IR')+' تومان\n'+p.desc+(p.vpn?'\nدر پنل مستقل VPN':''));
}
let busy=false,failShown=false,identityChecked=false,retryAfter=0;
async function verifyBot(){
 const c=cfg();
 const me=await api('getMe',{});
 const wh=await api('getWebhookInfo',{});
 if(wh.result&&wh.result.url)throw new Error('برای این ربات Webhook فعال است. ابتدا باید Webhook قبلی را از سرویس قبلی حذف کنی؛ هم‌زمان getUpdates و Webhook کار نمی‌کنند.');
 c.botName=me.result&&me.result.username||'';identityChecked=true;
}
async function poll(){
 const c=cfg();
 if(!c.incoming||!validToken(c.token)||!validChat(c.chat)||document.hidden||busy||Date.now()<retryAfter)return;
 busy=true;
 try{
  if(!c.inReady||!identityChecked){
   const firstActivation=!c.inReady;
   await verifyBot();
   await api('getChat',{chat_id:c.chat});
   c.inReady=true;c.inError='';save();
   if(firstActivation)await send(c.chat,'✅ اتصال ربات حسابینو تأیید شد.\nاز این پس پیام‌های جدید را بررسی می‌کنم؛ هیچ تراکنشی بدون تأیید تو ثبت نمی‌شود.\nبرای راهنما /start را بفرست.');
  }
  const body={limit:50,timeout:15,allowed_updates:['message','callback_query']};
  if(Number.isFinite(Number(c.inOffset)))body.offset=Number(c.inOffset);
  const j=await api('getUpdates',body);
  for(const u of (j.result||[])){
   try{
    if(u.message)await handleMessage(u.message,u);
    else if(u.callback_query)await handleCallback(u.callback_query);
    c.inOffset=Number(u.update_id)+1;save();
   }catch(err){
    console.warn(TAG,'update kept for retry',u.update_id,err);
    throw new Error('پردازش پیام '+u.update_id+' کامل نشد؛ دوباره تلاش می‌کنم. '+String(err&&err.message||err).slice(0,90));
   }
  }
  c.inError='';failShown=false;retryAfter=0;
 }catch(err){
  console.warn(TAG,err);retryAfter=Date.now()+15000;c.inError=String(err&&err.message||'اتصال برقرار نشد').slice(0,180);
  if(!failShown&&typeof toast==='function'){toast('تلگرام: '+c.inError);failShown=true}
 }finally{busy=false}
}
const oldHTML=window.tgHTML;
window.tgHTML=function(){
 const base=oldHTML?oldHTML():'';
 if(base.includes('id="tgin"'))return base;
 const c=cfg(),status=c.incoming?'فعال · فقط هنگام باز بودن حسابینو':'غیرفعال';
 return base+'<div class="item g" style="display:block;margin-top:12px"><b>📥 ثبت درآمد و هزینه از پیام تلگرام</b><p class="empty" style="padding:5px 0 8px;font-size:12px">وضعیت: '+status+'. پیام مالی را به ربات بفرست؛ حسابینو مبلغ و نوع را تشخیص می‌دهد و برای تأیید به تلگرام برمی‌گرداند. پیام‌های VPN در پنل مستقل VPN ثبت می‌شوند.</p><label style="display:flex;align-items:center;gap:8px;margin:8px 0"><input type="checkbox" id="tgin" '+(c.incoming?'checked':'')+'> دریافت و ثبت پیام‌های مالی</label><small style="display:block;color:var(--mu);font-size:10px;margin-top:6px">توکن فقط روی همین دستگاه ذخیره می‌شود؛ آن را در اختیار دیگران قرار نده.</small></div>';
};
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-v="tgsave"]');if(!b)return;
 const box=document.querySelector('#tgin'),enabled=!!(box&&box.checked),c=cfg();
 const token=String((document.querySelector('#tgt')||{}).value||'').trim(),chat=String((document.querySelector('#tgc')||{}).value||'').trim();
 if(enabled&&(!validToken(token)||!validChat(chat))){
  e.preventDefault();e.stopImmediatePropagation();
  if(typeof toast==='function')toast(!validToken(token)?'توکن ربات معتبر نیست؛ توکن کامل را وارد کن':'Chat ID عددی معتبر لازم است؛ ابتدا Chat ID خصوصی را پیدا کن');
  return;
 }
 const changed=c.token!==token||c.chat!==chat;
 c.token=token;c.chat=chat;c.incoming=enabled;
 if(changed||!enabled){c.inReady=false;identityChecked=false;retryAfter=0;delete c.inOffset;delete c.inError}
 try{save();const stored=JSON.parse(localStorage.getItem('hesabino-v1')||'{}');if(stored.tg&&stored.tg.token===token&&stored.tg.chat===chat&&stored.tg.incoming===enabled){if(typeof toast==='function')toast('تنظیمات تلگرام روی همین دستگاه ذخیره شد')}else if(typeof toast==='function')toast('ذخیره تنظیمات تلگرام تأیید نشد؛ دوباره ذخیره کن')}
 catch(err){console.warn(TAG,'settings save verification failed',err)}
},true);
setInterval(poll,2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){identityChecked=false;retryAfter=0;poll()}});
setTimeout(poll,1800);
console.info(TAG,'loaded');
})();