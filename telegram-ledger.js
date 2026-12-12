/* Hesabino Telegram-to-ledger bridge.
   Runs only while the app is open. Incoming messages are previewed in Telegram
   and require an explicit confirmation before touching any ledger. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
const TAG='[hesabino-telegram-ledger]';
const cfg=()=>{S.tg=S.tg||{};return S.tg};
const digits=s=>String(s||'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const validToken=s=>/^\d{5,}:[\w-]{20,}$/.test(String(s||''));
const validChat=s=>/^-?\d{5,}$/.test(String(s||''));
const api=(method,body)=>fetch('https://api.telegram.org/bot'+cfg().token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})}).then(r=>r.json()).then(j=>{if(!j.ok)throw new Error(j.description||'خطای تلگرام');return j});
const send=(chat,text,markup)=>api('sendMessage',{chat_id:chat,text,reply_markup:markup});
const norm=s=>digits(s).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim();
function amountFrom(text){
 const s=norm(text),re=/(\d[\d,٬.]*)(?:\s*(میلیارد|میلیون|هزار))?(?:\s*(تومان|تومن|ریال))?/g;
 let m;
 while((m=re.exec(s))){
  const raw=m[1],d=raw.replace(/[,.٬]/g,'');
  const before=s.slice(Math.max(0,m.index-1),m.index),after=s.slice(re.lastIndex,re.lastIndex+1);
  if(before==='/'||before==='-'||after==='/'||after==='-')continue;
  if(!d||d.length>13)continue;
  if(/^(?:0?9\d{9}|98\d{10})$/.test(d))continue;
  let n=Number(d),scale=m[2]==='میلیارد'?1e9:m[2]==='میلیون'?1e6:m[2]==='هزار'?1e3:1;
  n=Math.round(n*scale);
  if(m[3]==='ریال')n=Math.round(n/10);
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
 if(!amount)return {error:'مبلغ قابل تشخیص نیست. مبلغ را با عدد بنویس؛ مثلاً «درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی».'};
 let date=typeof D==='function'?D():new Date().toISOString().slice(0,10);
 if(/پریروز/.test(s)&&typeof D==='function')date=D(-2);else if(/دیروز/.test(s)&&typeof D==='function')date=D(-1);
 const vpn=/(vpn|وی\s*پی\s*ان|فیلترشکن|اشتراک\s*وی\s*پی)/i.test(s);
 let desc=String(text||'').trim().replace(/[\r\n]+/g,' ').slice(0,100);
 desc=desc.replace(/^(?:درآمد|هزینه|خرج|فروش|پرداخت)\s*/,'').trim()|| (vpn?'تراکنش VPN از تلگرام':'ثبت تلگرامی');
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
 const money=Number(p.amount).toLocaleString('fa-IR');
 const target=p.vpn?'پنل مستقل VPN':'دفتر درآمد و هزینه';
 const title=p.kind==='inc'?'درآمد':'هزینه';
 return send(cfg().chat,'تراکنش شناسایی شد؛ برای ثبت، تأیید کن:\n\nنوع: '+title+'\nمبلغ: '+money+' تومان\nشرح: '+p.desc+'\nتاریخ: '+p.date+'\nمحل ثبت: '+target,mark);
}
function help(chat){
 return send(chat,'برای ثبت از این نمونه‌ها استفاده کن:\n\nدرآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی\nهزینه ۱۵۰۰۰۰ تومان خرید قطعه\n\nمی‌توانی «دیروز» یا «پریروز» هم بنویسی. هر تراکنش قبل از ثبت از تو تأیید می‌گیرد.');
}
async function handleMessage(m,u){
 const c=cfg(),chat=m.chat;
 if(!chat||chat.type!=='private'||String(chat.id)!==String(c.chat)||!m.from||String(m.from.id)!==String(c.chat))return;
 const text=String(m.text||'').trim();
 if(!text)return;
 if(/^\/(?:start|help)(?:@\w+)?$/i.test(text)){await help(chat.id);return}
 const p=parseMessage(text);
 if(p.error){await send(chat.id,p.error+'\n\nبرای راهنما /start را بفرست.');return}
 p.id=String(u.update_id);
 p.updateId=u.update_id;
 p.created=Date.now();
 pendingList().push(p);
 cfg().pending= pendingList().slice(-20);
 save();
 await updatePreview(p);
}
async function handleCallback(q){
 const c=cfg(),msg=q.message,chat=msg&&msg.chat;
 if(!chat||chat.type!=='private'||String(chat.id)!==String(c.chat)||!q.from||String(q.from.id)!==String(c.chat))return;
 const data=String(q.data||''),match=/^hes_(ok|no)_(\d+)$/.exec(data);
 if(!match)return;
 const id=match[2],list=pendingList(),idx=list.findIndex(x=>String(x.id)===id),p=idx>=0?list[idx]:null;
 await api('answerCallbackQuery',{callback_query_id:q.id,text:p?'در حال بررسی':'این درخواست قبلاً بررسی شده'});
 if(!p){return}
 list.splice(idx,1);
 if(match[1]==='no'){
  save();
  await send(chat.id,'ثبت این تراکنش لغو شد.');
  return;
 }
 const txid=Date.now()+Math.floor(Math.random()*1000);
 if(p.vpn){
  S.vs=S.vs||[];S.vx=S.vx||[];
  if(p.kind==='inc'){
   S.vs.push({id:txid,ci:null,cn:'ثبت تلگرامی',pi:null,pn:p.desc,service:'other',sale:p.amount,cost:0,d:p.date,e:p.date,paid:p.amount,telegram:true});
  }else{
   S.vx.push({id:txid,t:p.desc,a:p.amount,d:p.date,service:'other',telegram:true});
  }
 }else{
  const x=typeof T==='function'?T(p.kind,p.desc,p.amount,p.date):{id:txid,k:p.kind,t:p.desc,a:p.amount,d:p.date};
  x.telegram=true;
  if(p.kind==='exp'&&p.cat)x.cat=p.cat;
  S.tx.push(x);
 }
 save();
 if(typeof render==='function')render();
 if(typeof toast==='function')toast('تراکنش تلگرامی ثبت شد');
 await send(chat.id,'✅ ثبت شد: '+(p.kind==='inc'?'درآمد':'هزینه')+' '+Number(p.amount).toLocaleString('fa-IR')+' تومان\n'+p.desc+(p.vpn?'\nدر پنل مستقل VPN':''));
}
let busy=false,failShown=false;
async function poll(){
 const c=cfg();
 if(!c.incoming||!validToken(c.token)||!validChat(c.chat)||document.hidden||busy)return;
 busy=true;
 try{
  if(!c.inReady||!Number.isFinite(Number(c.inOffset))){
   const first=await api('getUpdates',{limit:100,allowed_updates:['message','callback_query']});
   const last=(first.result||[]).reduce((n,x)=>Math.max(n,Number(x.update_id)||0),0);
   c.inOffset=last?last+1:0;c.inReady=true;save();
   await send(c.chat,'✅ دریافت پیام‌های مالی فعال شد.\nاز این به بعد پیام‌های جدید را بررسی می‌کنم؛ هیچ تراکنشی بدون تأیید تو ثبت نمی‌شود.\nبرای نمونه /start را بفرست.');
   failShown=false;
   return;
  }
  const j=await api('getUpdates',{offset:Number(c.inOffset),limit:50,timeout:0,allowed_updates:['message','callback_query']});
  for(const u of (j.result||[])){
   try{if(u.message)await handleMessage(u.message,u);else if(u.callback_query)await handleCallback(u.callback_query)}
   catch(err){console.warn(TAG,err)}
   c.inOffset=Number(u.update_id)+1;
  }
  if(j.result&&j.result.length)save();
  failShown=false;
 }catch(err){
  console.warn(TAG,err);
  c.inError=String(err&&err.message||'اتصال برقرار نشد').slice(0,120);
  if(!failShown&&typeof toast==='function'){toast('دریافت تلگرام: '+c.inError);failShown=true}
 }finally{busy=false}
}
const oldHTML=window.tgHTML;
window.tgHTML=function(){
 const c=cfg(),base=oldHTML?oldHTML():'';
 if(base.includes('id="tgin"'))return base;
 const status=c.incoming?'<span style="color:var(--gr)">فعال · فقط هنگام باز بودن حسابینو</span>':'غیرفعال';
 return base+'<div class="item g" style="display:block;margin-top:12px"><b>📥 ثبت درآمد و هزینه از پیام تلگرام</b><p class="empty" style="padding:5px 0 8px;font-size:12px">وضعیت: '+status+'. پیام مالی را به ربات بفرست؛ حسابینو مبلغ و نوع را تشخیص می‌دهد و برای تأیید به تلگرام برمی‌گرداند. پیام‌های VPN در پنل مستقل VPN ثبت می‌شوند.</p><label style="display:flex;align-items:center;gap:8px;margin:8px 0"><input type="checkbox" id="tgin" '+(c.incoming?'checked':'')+'> دریافت و ثبت پیام‌های مالی</label><p class="empty" style="padding:2px 0;font-size:11px">ابتدا توکن و Chat ID را در بخش بالای همین صفحه ذخیره کن. برای دریافت پیام، Chat ID باید عددی و گفت‌وگو خصوصی با ربات باشد. حسابینو هنگام بسته بودن برنامه پیام‌ها را دریافت نمی‌کند.</p>'+(c.inError?'<small style="color:var(--rd)">آخرین خطا: '+esc(c.inError)+'</small>':'')+'<small style="display:block;color:var(--mu);font-size:10px;margin-top:6px">توکن روی همین دستگاه در حافظه محلی نگهداری می‌شود؛ آن را در اختیار دیگران قرار نده.</small></div>';
};
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-v="tgsave"]');
 if(!b)return;
 const box=document.querySelector('#tgin'),enabled=!!(box&&box.checked),c=cfg();
 const token=String((document.querySelector('#tgt')||{}).value||'').trim();
 const chat=String((document.querySelector('#tgc')||{}).value||'').trim();
 if(enabled){
  if(!validToken(token)){e.preventDefault();e.stopImmediatePropagation();if(typeof toast==='function')toast('توکن ربات معتبر نیست؛ توکن را کامل وارد کن');return}
  if(!validChat(chat)){e.preventDefault();e.stopImmediatePropagation();if(typeof toast==='function')toast('Chat ID عددی معتبر لازم است؛ ابتدا از ربات Chat ID را دریافت کن');return}
 }
 const changed=c.token!==token||c.chat!==chat;
 c.token=token;c.chat=chat;c.incoming=enabled;
 if(changed){c.inReady=false;delete c.inOffset;delete c.inError}
 if(!enabled){c.inReady=false;delete c.inOffset;delete c.inError}
 save();
},true);
setInterval(poll,12000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
setTimeout(poll,3500);
console.info(TAG,'loaded');
})();