/* Hesabino unified Telegram engine v10
   One credential store, one poller, one transaction path, one daily report scheduler.
   Android uses CapacitorHttp to avoid WebView CORS/preflight failures.
*/
(()=>{'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
const TAG='[Hesabino Telegram v10]',$=s=>document.querySelector(s);
const cfg=()=>{S.tg=S.tg||{};const c=S.tg;if(!Array.isArray(c.pending))c.pending=[];return c};
const fa=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const dg=s=>String(s??'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
const norm=s=>dg(s).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\u066c/g,',').replace(/\s+/g,' ').trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validToken=s=>/^\d{5,}:[\w-]{20,}$/.test(String(s||'').trim());
const validChat=s=>/^-?\d{5,}$/.test(String(s||'').trim());
const today=()=>typeof D==='function'?D():new Date().toISOString().slice(0,10);
const apiUrl=m=>'https://api.telegram.org/bot'+cfg().token+'/'+m;
function apiErr(j,status){
 const d=String(j&&j.description||'');
 if(status===401||/Unauthorized/i.test(d))return new Error('توکن ربات اشتباه یا باطل شده است.');
 if(status===409||/Conflict|terminated by other getUpdates/i.test(d))return new Error('ربات هم‌زمان در جای دیگری در حال دریافت پیام است؛ دریافت‌کننده دیگر را متوقف کن.');
 if(/webhook/i.test(d))return new Error('برای ربات Webhook فعال است. از دکمه حذف Webhook در تنظیمات استفاده کن.');
 if(/chat not found/i.test(d))return new Error('گفت‌وگو پیدا نشد؛ در تلگرام به ربات /start بفرست.');
 if(/bot was blocked/i.test(d))return new Error('ربات را در تلگرام از حالت مسدود خارج کن.');
 return new Error(d||('خطای تلگرام '+(status||'')));
}
async function request(method,data){
 if(!validToken(cfg().token))throw new Error('ابتدا توکن معتبر ربات را ذخیره کن.');
 const url=apiUrl(method),cap=window.Capacitor,plugins=cap&&cap.Plugins||{};
 let r,j;
 if(cap&&typeof cap.isNativePlatform==='function'&&cap.isNativePlatform()){
  const http=plugins.CapacitorHttp;
  if(!http||typeof http.request!=='function')throw new Error('افزونه ارتباط بومی CapacitorHttp در APK فعال نیست؛ APK باید دوباره ساخته شود.');
  try{r=await http.request({url,method:'POST',headers:{'Content-Type':'application/json'},data:data||{},connectTimeout:20000,readTimeout:25000});j=r&&r.data;if(typeof j==='string')j=JSON.parse(j)}
  catch(e){throw new Error('ارتباط مستقیم اندروید با تلگرام ناموفق بود: '+String(e&&e.message||e).slice(0,120))}
 }else{
  try{r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data||{})});j=await r.json()}
  catch(e){throw new Error('مرورگر اجازه ارتباط مستقیم با تلگرام را نداد؛ برای دریافت مطمئن از APK استفاده کن.')}
 }
 if(!j||j.ok!==true)throw apiErr(j,r&&r.status);
 return j;
}
const send=(chat,text,markup)=>request('sendMessage',{chat_id:chat,text,reply_markup:markup,disable_web_page_preview:true});
const keyboard={keyboard:[[{text:'➕ ثبت درآمد'},{text:'➖ ثبت هزینه'}],[{text:'📊 گزارش روزانه'},{text:'❔ راهنما'}]],resize_keyboard:true};
function welcome(chat){return send(chat,'سلام! به ربات حسابینو خوش آمدی.\\n\\nبرای ثبت سریع، یکی از دکمه‌ها را بزن یا پیام را به این شکل بفرست:\\n\\nدرآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی\\nهزینه ۱۵۰۰۰۰ تومان بابت خرید قطعه\\n\\nقبل از ثبت، پیش‌نمایش می‌فرستم و فقط با تأیید تو در حسابینو ثبت می‌شود.',keyboard)}
function parseAmount(s){
 const re=/(\\d[\\d,٬.]*)(?:\\s*(میلیارد|میلیون|هزار))?(?:\\s*(تومان|تومن|ریال))?/g;let m;
 while((m=re.exec(s))){
  const raw=m[1],digits=raw.replace(/[,.٬]/g,'');
  if(!digits||digits.length>13)continue;
  const before=s.slice(Math.max(0,m.index-1),m.index),after=s.slice(re.lastIndex,re.lastIndex+1);
  if(before==='/'||before==='-'||after==='/'||after==='-')continue;
  if(/^\\d{4}[./]\\d{1,2}[./]\\d{1,2}$/.test(raw))continue;
  if(/^(?:0?9\\d{9}|98\\d{10})$/.test(digits))continue;
  let n=Number(digits)*(m[2]==='میلیارد'?1e9:m[2]==='میلیون'?1e6:m[2]==='هزار'?1e3:1);
  if(m[3]==='ریال')n=Math.round(n/10);
  n=Math.round(n);if(Number.isFinite(n)&&n>0&&n<=5e12)return n;
 }
 return 0;
}
function parse(text){
 const s=norm(text);
 if(/انتقال|کارت\\s*به\\s*کارت|جابجایی|حواله|پایا|ساتنا/.test(s))return {error:'انتقال وجه به‌صورت خودکار ثبت نمی‌شود تا درآمد یا هزینه اشتباه نشود.'};
 const inc=/(درآمد|واریز|دریافت|گرفتم|فروختم|فروش|رسید|بستانکار|وصول)/.test(s);
 const exp=/(هزینه|خرج|پرداخت|خریدم|خرید|برداشت|دادم|پرداختم|کسر شد)/.test(s);
 if(inc===exp)return {error:'نوع تراکنش مشخص نیست؛ پیام را با «درآمد» یا «هزینه» شروع کن.'};
 const amount=parseAmount(s);if(!amount)return {error:'مبلغ پیدا نشد. نمونه: درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی'};
 const vpn=/(vpn|وی\\s*پی\\s*ان|فیلترشکن|اشتراک)/i.test(s);
 let date=today();if(/پریروز/.test(s)&&typeof D==='function')date=D(-2);else if(/دیروز/.test(s)&&typeof D==='function')date=D(-1);
 let desc=String(text).replace(/[\\r\\n]+/g,' ').trim().slice(0,100);
 desc=desc.replace(/^(درآمد|هزینه|خرج|فروش|پرداخت)\\s*/,'').trim()||'ثبت تلگرامی';
 let cat='سایر';if(/قطعه|لوازم|تجهیزات|ابزار/.test(s))cat='قطعه و تجهیزات';else if(/اجاره/.test(s))cat='اجاره';else if(/بنزین|تاکسی|اسنپ|حمل|پیک/.test(s))cat='حمل و نقل';else if(/حقوق|دستمزد/.test(s))cat='حقوق';else if(/غذا|ناهار|شام|خوراک/.test(s))cat='غذا و خوراک';
 return {kind:inc?'inc':'exp',amount,desc,date,vpn,cat};
}
function preview(p){
 const kb={inline_keyboard:[[{text:'✅ تأیید و ثبت',callback_data:'hes_ok_'+p.id},{text:'لغو',callback_data:'hes_no_'+p.id}]]};
 return send(cfg().chat,'🧾 پیش‌نمایش تراکنش\\n\\nنوع: '+(p.kind==='inc'?'درآمد':'هزینه')+'\\nمبلغ: '+fa(p.amount)+' تومان\\nشرح: '+p.desc+'\\nتاریخ: '+p.date+'\\nمحل ثبت: '+(p.vpn?'پنل مستقل VPN':'حساب‌های اصلی')+'\\n\\nبرای ثبت نهایی تأیید کن.',kb);
}
function dailyReport(){
 const t=today(),n=typeof D==='function'?D(1):t;
 const total=a=>a.reduce((x,y)=>x+(Number(y.a)||0),0);
 const I=(S.tx||[]).filter(x=>x.d===t&&x.k==='inc'),E=(S.tx||[]).filter(x=>x.d===t&&x.k==='exp');
 const lines=['📊 گزارش روزانه حسابینو — '+(typeof jf==='function'?jf(t,{weekday:'long',day:'numeric',month:'long',year:'numeric'}):t),'','💰 درآمد امروز: '+fa(total(I))+' تومان ('+fa(I.length)+' مورد)'];
 I.slice(0,8).forEach(x=>lines.push('• '+x.t+' — '+fa(x.a)));
 lines.push('','📉 هزینه امروز: '+fa(total(E))+' تومان ('+fa(E.length)+' مورد)');
 E.slice(0,8).forEach(x=>lines.push('• '+x.t+' — '+fa(x.a)));
 lines.push('','✅ مانده امروز: '+fa(total(I)-total(E))+' تومان');
 try{const m=mk(t);lines.push('','📅 این ماه: درآمد '+fa(sum('inc',m))+' | هزینه '+fa(sum('exp',m))+' | مانده '+fa(sum('inc',m)-sum('exp',m))) }catch(_){}
 try{const a=ACCS();if(a&&a.length){lines.push('','🏦 موجودی حساب‌ها:');a.forEach(x=>lines.push('• '+x.n+' — '+fa(abal(x))));lines.push('• نقد/بدون حساب — '+fa(nbal()))}}catch(_){}
 const due=[];(S.tx||[]).filter(x=>x.k==='ins'&&(x.d===t||x.d===n)).forEach(x=>due.push((x.d===t?'امروز':'فردا')+' قسط '+x.t+' — '+fa(x.a)));
 (S.tx||[]).filter(x=>x.k==='debt'&&x.due&&x.due<=n).forEach(x=>due.push('سررسید '+x.t+' — '+fa(typeof dr==='function'?dr(x):x.a)));
 try{if(typeof CK==='function')CK().filter(x=>x.st==='open'&&x.due<=n).forEach(x=>due.push('چک '+x.n+' — '+fa(x.a)))}catch(_){}
 if(due.length)lines.push('','⏰ سررسیدها:',...due.slice(0,10).map(x=>'• '+x));
 const v=(S.vs||[]).filter(x=>x.d===t);if(v.length)lines.push('','🔐 فروش VPN: '+fa(v.length)+' مورد — '+fa(v.reduce((a,x)=>a+(Number(x.sale)||0),0))+' تومان');
 return lines.join('\\n');
}
function reportKeyboard(){return {inline_keyboard:[[{text:'📊 ارسال گزارش همین حالا',callback_data:'hes_report'}],[{text:'➕ ثبت درآمد',callback_data:'hes_kind_inc'},{text:'➖ ثبت هزینه',callback_data:'hes_kind_exp'}]]}}
async function handleMessage(m,u){
 const c=cfg(),chat=m.chat;if(!chat||chat.type!=='private'||!m.from||String(m.from.id)!==String(chat.id))return;
 const text=String(m.text||'').trim();if(!text)return;
 if(!c.chat){
  if(!/^\\/(start|help)(?:@\\w+)?$/i.test(text))return;
  c.chat=String(chat.id);save();
 }else if(String(chat.id)!==String(c.chat))return;
 if(/^\\/(start|help)(?:@\\w+)?$/i.test(text)){await welcome(chat.id);return}
 if(text==='❔ راهنما'){await welcome(chat.id);return}
 if(text==='📊 گزارش روزانه'||/^\\/report$/i.test(text)){await send(chat.id,dailyReport(),reportKeyboard());return}
 if(text==='➕ ثبت درآمد'){c.mode='inc';save();await send(chat.id,'مبلغ و شرح درآمد را بفرست. نمونه: درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی');return}
 if(text==='➖ ثبت هزینه'){c.mode='exp';save();await send(chat.id,'مبلغ و شرح هزینه را بفرست. نمونه: هزینه ۱۵۰۰۰۰ تومان بابت خرید قطعه');return}
 let p=parse(text);
 if(p.error&&c.mode&&/مبلغ پیدا نشد/.test(p.error)){const forced=(c.mode==='inc'?'درآمد ':'هزینه ')+text;p=parse(forced)}
 c.mode='';
 if(p.error){await send(chat.id,'⚠️ '+p.error+'\\nبرای دیدن راهنما /start را بفرست.');return}
 p.id=String(u.update_id);p.updateId=Number(u.update_id);p.created=Date.now();
 const old=c.pending.find(x=>String(x.updateId)===String(p.updateId));if(old){await preview(old);return}
 c.pending.push(p);c.pending=c.pending.slice(-25);save();await preview(p);
}
async function handleCallback(q){
 const c=cfg(),msg=q.message,chat=msg&&msg.chat;if(!chat||String(chat.id)!==String(c.chat)||!q.from||String(q.from.id)!==String(c.chat))return;
 const data=String(q.data||'');
 await request('answerCallbackQuery',{callback_query_id:q.id});
 if(data==='hes_report'){await send(chat.id,dailyReport());return}
 if(data==='hes_kind_inc'||data==='hes_kind_exp'){c.mode=data.endsWith('inc')?'inc':'exp';save();await send(chat.id,'مبلغ و شرح '+(c.mode==='inc'?'درآمد':'هزینه')+' را بفرست.');return}
 const m=/^hes_(ok|no)_(\\d+)$/.exec(data);if(!m)return;
 const i=c.pending.findIndex(x=>String(x.id)===m[2]),p=c.pending[i];if(!p){await send(chat.id,'این پیش‌نمایش قبلاً بررسی شده یا منقضی شده است.');return}
 if(m[1]==='no'){c.pending.splice(i,1);save();await send(chat.id,'لغو شد؛ هیچ تغییری در حساب‌ها ایجاد نشد.');return}
 if(c.done&&c.done.includes(p.id)){c.pending.splice(i,1);save();await send(chat.id,'این تراکنش قبلاً ثبت شده است.');return}
 const txid=Date.now()+Math.floor(Math.random()*1000);
 if(p.vpn){
  S.vs=S.vs||[];S.vx=S.vx||[];
  if(p.kind==='inc')S.vs.push({id:txid,ci:null,cn:'ثبت تلگرامی',pi:null,pn:p.desc,service:'other',sale:p.amount,cost:0,d:p.date,e:p.date,paid:p.amount,telegram:true});
  else S.vx.push({id:txid,t:p.desc,a:p.amount,d:p.date,service:'other',telegram:true});
 }else{
  S.tx=S.tx||[];const x=typeof T==='function'?T(p.kind,p.desc,p.amount,p.date):{id:txid,k:p.kind,t:p.desc,a:p.amount,d:p.date};x.telegram=true;if(p.kind==='exp')x.cat=p.cat||'سایر';S.tx.push(x);
 }
 c.done=Array.isArray(c.done)?c.done:[];c.done.push(p.id);c.done=c.done.slice(-100);c.pending.splice(i,1);save();
 if(typeof render==='function')render();if(typeof toast==='function')toast('تراکنش تلگرامی ثبت شد');
 await send(chat.id,'✅ ثبت نهایی شد\\n'+(p.kind==='inc'?'درآمد':'هزینه')+': '+fa(p.amount)+' تومان\\n'+p.desc+'\\n'+(p.vpn?'محل ثبت: پنل مستقل VPN':'محل ثبت: حسابینو'));
}
let polling=false,stopped=false,lastPollError='',lastDailyAttempt=0;
async function pollOnce(){
 const c=cfg();if(!c.incoming||!validToken(c.token)||document.hidden)return;
 if(polling)return;polling=true;
 try{
  if(!c.botVerified){
   const me=await request('getMe',{});const wh=await request('getWebhookInfo',{});
   if(wh.result&&wh.result.url)throw new Error('Webhook برای ربات فعال است. از تنظیمات گزینه «حذف Webhook» را بزن.');
   c.botName=me.result.username||'';c.botVerified=true;save();
  }
  const body={limit:50,timeout:15,allowed_updates:['message','callback_query']};
  if(Number.isFinite(Number(c.offset)))body.offset=Number(c.offset);
  const j=await request('getUpdates',body);
  for(const u of (j.result||[])){
   if(u.message)await handleMessage(u.message,u);
   else if(u.callback_query)await handleCallback(u.callback_query);
   c.offset=Number(u.update_id)+1;save();
  }
  c.lastPoll=new Date().toISOString();c.lastError='';lastPollError='';
 }catch(e){c.lastError=String(e&&e.message||e).slice(0,180);if(c.lastError!==lastPollError&&typeof toast==='function')toast('تلگرام: '+c.lastError);lastPollError=c.lastError;console.warn(TAG,e);await new Promise(r=>setTimeout(r,5000))}
 finally{polling=false}
}
async function loop(){if(stopped)return;await pollOnce();if(!stopped)setTimeout(loop,document.hidden?6000:700)}
function dailyCheck(){
 const c=cfg();if(!c.daily||!c.chat||!validToken(c.token)||document.hidden)return;
 const t=today(),time=String(c.time||'22:00'),m=/^(\\d{1,2}):(\\d{2})$/.exec(time);if(!m)return;
 const now=new Date();if(now.getHours()*60+now.getMinutes()<Number(m[1])*60+Number(m[2])||c.lastDaily===t||Date.now()-lastDailyAttempt<60000)return;
 lastDailyAttempt=Date.now();
 send(c.chat,dailyReport()).then(()=>{c.lastDaily=t;c.dailyError='';save();}).catch(e=>{c.dailyError=String(e&&e.message||e);save();});
}
function panel(){
 const c=cfg();
 return '<section class="item g" style="display:block;margin-top:12px"><b>🤖 اتصال یکپارچه ربات حسابینو</b>'+
 '<p class="empty" style="font-size:12px;padding:5px 0">با /start منوی ثبت درآمد و هزینه نمایش داده می‌شود. پیام‌ها پیش از ثبت تأیید می‌گیرند. گزارش روزانه نیز از همین اتصال ارسال می‌شود.</p>'+
 '<input class="f" id="hes-tg-token" type="password" autocomplete="off" placeholder="توکن کامل ربات از BotFather" value="'+esc(c.token||'')+'" style="direction:ltr;margin:6px 0">'+
 '<input class="f" id="hes-tg-chat" inputmode="numeric" placeholder="Chat ID (با /start خودکار شناسایی می‌شود)" value="'+esc(c.chat||'')+'" style="direction:ltr;margin:6px 0">'+
 '<label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="hes-tg-in" '+(c.incoming?'checked':'')+'> دریافت و ثبت پیام‌های مالی</label>'+
 '<label style="display:flex;gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="hes-tg-daily" '+(c.daily?'checked':'')+'> ارسال خودکار گزارش روزانه</label>'+
 '<label style="display:flex;gap:8px;align-items:center;margin:10px 0">ساعت گزارش <input class="f" id="hes-tg-time" type="time" value="'+esc(c.time||'22:00')+'" style="width:auto"></label>'+
 '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">'+
 '<button class="btn s" data-hes-tg="save">ذخیره تنظیمات</button><button class="btn s" data-hes-tg="test">آزمایش اتصال</button><button class="btn s" data-hes-tg="report">ارسال گزارش</button><button class="btn s" data-hes-tg="webhook">حذف Webhook</button></div>'+
 '<small style="display:block;color:var(--mu);margin-top:8px">وضعیت: '+(c.lastError?'<span style="color:var(--rd)">'+esc(c.lastError)+'</span>':c.lastPoll?'دریافت فعال · آخرین بررسی '+esc(c.lastPoll):c.botVerified?'اتصال ربات تأیید شده':'هنوز آزمایش نشده')+'</small>'+
 (c.dailyError?'<small style="display:block;color:var(--rd)">خطای گزارش: '+esc(c.dailyError)+'</small>':'')+
 '<small style="display:block;color:var(--mu);margin-top:5px">دریافت و گزارش زمان‌بندی‌شده در این نسخه هنگام باز بودن حسابینو فعال است. توکن فقط روی همین دستگاه ذخیره می‌شود.</small></section>';
}
window.tgHTML=panel;
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-hes-tg]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 const c=cfg(),action=b.dataset.hesTg,token=String(($('#hes-tg-token')||{}).value||'').trim(),chat=String(($('#hes-tg-chat')||{}).value||'').trim();
 try{
  if(action==='save'){
   const nextToken=token||c.token||'',nextChat=chat||c.chat||'';
   if(!validToken(nextToken)){toast('توکن کامل و معتبر ربات را وارد کن.');return}
   if(chat&&!validChat(chat)){toast('Chat ID باید عددی باشد.');return}
   c.token=nextToken;c.chat=nextChat;c.incoming=!!($('#hes-tg-in')||{}).checked;c.daily=!!($('#hes-tg-daily')||{}).checked;c.time=String(($('#hes-tg-time')||{}).value||'22:00');
   c.botVerified=false;c.lastError='';save();
   const stored=JSON.parse(localStorage.getItem('hesabino-v1')||'{}');
   if(!stored.tg||stored.tg.token!==nextToken||stored.tg.chat!==nextChat)throw new Error('ذخیره در حافظه گوشی تأیید نشد.');
   if(c.incoming){stopped=false;loop()}
   toast('تنظیمات ذخیره شد؛ برای شناسایی Chat ID در تلگرام /start بفرست.');
   return;
  }
  if(action==='test'){
   if(token&&validToken(token)){c.token=token;save()}
   const me=await request('getMe',{});c.botVerified=true;c.botName=me.result.username||'';save();toast('اتصال موفق: @'+c.botName);return;
  }
  if(action==='report'){if(!validToken(c.token)||!validChat(c.chat)){toast('ابتدا تنظیمات را ذخیره کن و در تلگرام /start بفرست تا Chat ID شناسایی شود.');return}await send(c.chat,dailyReport());toast('گزارش با موفقیت ارسال شد.');return}
  if(action==='webhook'){await request('deleteWebhook',{drop_pending_updates:false});c.botVerified=false;c.lastError='';save();toast('Webhook حذف شد؛ دریافت پیام را دوباره فعال کن.');return}
 }catch(err){c.lastError=String(err&&err.message||err);save();toast('خطا: '+c.lastError);console.warn(TAG,err)}
},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){stopped=false;loop();dailyCheck()}});
window.addEventListener('online',()=>{stopped=false;loop()});
setInterval(dailyCheck,30000);
setTimeout(()=>{if(cfg().incoming){stopped=false;loop()}},1200);
console.info(TAG,'unified engine ready');
})();