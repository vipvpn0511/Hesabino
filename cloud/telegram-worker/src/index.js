const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Admin-Key"
};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...cors}});
const te=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",te.encode(s)));
const norm=s=>String(s||"").replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\s+/g," ").trim();
const fa=n=>Math.round(Number(n)||0).toLocaleString("fa-IR");
const now=()=>new Date().toISOString();
const aiRate=new Map();
// Telegram conversation state must be isolated per chat; a single global mode lets
// one user's 'register income/expense' button affect another user's next message.
const modeKey=chat=>`mode_${String(chat||'').replace(/[^0-9-]/g,'').slice(0,24)}`;
const canApprovePending=(pending,chat,owner)=>String(chat)===String(owner)||String(pending?.chat_id||'')===String(chat);
async function tg(env,method,data={}) {
  const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const j=await r.json();if(!j.ok)throw new Error(j.description||"Telegram API error");return j.result;
}
async function setting(db,key,value) {
  if(value===undefined){const r=await db.prepare("SELECT value FROM settings WHERE key=?").bind(key).first();return r?.value??null}
  await db.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key,String(value)).run();return value;
}
function amountOf(s){
  const re=/(?<![A-Za-z0-9_.-])(\d[\d,٬.]*)(?:\s*(میلیارد|میلیون|هزار))?(?:\s*(تومان|تومن|ریال))?(?![A-Za-z0-9_.-])/g;let m;
  while((m=re.exec(s))){const digits=m[1].replace(/[,.٬]/g,"");if(!digits||digits.length>13)continue;
    let n=Number(digits)*(m[2]==="میلیارد"?1e9:m[2]==="میلیون"?1e6:m[2]==="هزار"?1e3:1);
    if(m[3]==="ریال")n=Math.round(n/10);n=Math.round(n);if(Number.isFinite(n)&&n>0&&n<=5e12)return n;
  }return 0;
}
function parseSubscription(text){
  const raw=String(text||"");
  const s=norm(raw).replace(/\u0640/g,"");
  if(!/(تونلینو|tunnelino|saronet|سارونت|اشتراک|vpn|وی\s*پی\s*ان|فیلترشکن)/i.test(s))return null;
  const usernames=[...raw.matchAll(/(?:نام\s*کاربری|اکانت)\s*:\s*(?:`{1,3}\s*)?([a-zA-Z0-9_.-]{4,64})/gi)].map(m=>m[1]);
  const emojiUsernames=[...raw.matchAll(/👤\s*:?[ \t]*([a-zA-Z][a-zA-Z0-9_.-]{3,63})/g)].map(m=>m[1]);
  const unique=[...new Set([...usernames,...emojiUsernames])];
  const explicitSuccess=/(با\s*موفقیت\s*(?:ساخته\s*شد|تمدید\s*شد)|تمدید\s*با\s*موفقیت)/.test(s);
  const structuredReceipt=unique.length>0&&/(?:بسته|اشتراک)\s*:?\s*.{0,50}(?:\d+\s*ماهه|\d+\s*روز)/.test(s)&&/(?:اندروید|android|ios|آیفون|iphone)/i.test(s);
  const success=explicitSuccess||structuredReceipt;
  if(!success)return {error:"برای ثبت فروش، متن تأیید ساخت یا تمدید سرویس را بفرست."};
  const service=/تونلینو|tunnelino/i.test(s)?"tunnelino":/saronet|سارونت/i.test(s)?"saronet":"other";
  const daysMatch=s.match(/(\d{1,3})\s*روز/);
  const durationDays=daysMatch?Number(daysMatch[1]):30;
  const platform=/اندروید|android/i.test(s)?"اندروید":/ios|آیفون|iphone/i.test(s)?"آیفون":"نامشخص";
  const moneyMatch=s.match(/\d[\d,٬.]*\s*(?:تومان|تومن|ریال)/);
  const unitPrice=moneyMatch?amountOf(moneyMatch[0]):0;
  if(!unitPrice)return {error:"مبلغ فروش در متن رسید مشخص نیست. مبلغ دقیق را با واحد تومان اضافه کن تا درآمد اشتباه ثبت نشود."};
  const safeDescription="فروش اشتراک "+(service==="tunnelino"?"تونلینو":service==="saronet"?"سارونت":"VPN")+" · "+durationDays+" روز · "+platform;
  return {kind:"inc",amount:unitPrice*Math.max(1,unique.length),unitPrice,description:safeDescription,vpn:true,vpnSale:true,service,durationDays,platform,usernames:unique,created_at:now()};
}
function parseMessage(text){
  const subscription=parseSubscription(text);
  if(subscription)return subscription;
  const s=norm(text);
  if(/انتقال|کارت\s*به\s*کارت|جابجایی|حواله|پایا|ساتنا/.test(s))return {error:"انتقال وجه خودکار ثبت نمی‌شود."};
  const inc=/(درآمد|واریز|دریافت|گرفتم|فروختم|فروش|رسید|بستانکار|وصول)/.test(s);
  const exp=/(هزینه|خرج|پرداخت|خریدم|خرید|برداشت|دادم|پرداختم|کسر شد)/.test(s);
  if(inc===exp)return {error:"نوع تراکنش مشخص نیست؛ پیام را با درآمد یا هزینه شروع کن."};
  const amount=amountOf(s);if(!amount)return {error:"مبلغ پیدا نشد. نمونه: درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی"};
  const vpn=/(vpn|وی\s*پی\s*ان|فیلترشکن|اشتراک)/i.test(s);
  const description=String(text).replace(/(?:رمز\s*عبور|پسورد|password)\s*:\s*[^\n]+/gi,"").replace(/https?:\/\/\S+/gi,"[لینک ورود حذف شد]").slice(0,160);
  return {kind:inc?"inc":"exp",amount,description,vpn,created_at:now()};
}
const keyboard={keyboard:[[{text:"➕ ثبت درآمد"},{text:"➖ ثبت هزینه"}],[{text:"📊 گزارش روزانه"},{text:"🔎 جستجوی تراکنش"}],[{text:"👥 عملکرد همکاران"},{text:"💾 پشتیبان‌گیری"}],[{text:"❔ راهنما"}]],resize_keyboard:true};
async function welcome(env,chat,limited=false){
  const limitedKeyboard={keyboard:[[{text:"➕ ثبت درآمد"},{text:"📦 ثبت اشتراک VPN"}],[{text:"❔ راهنما"}]],resize_keyboard:true};
  const text=limited?"سلام! دسترسی ادمین ثبت برایت فعال است.\nفقط می‌توانی درآمد و اشتراک VPN ثبت کنی.\nبرای ثبت درآمد بنویس: درآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی":"سلام! ربات حسابینو فعال است.\n\nپیام ثبت را این‌طور بفرست:\nدرآمد ۵۰۰۰۰۰ تومان بابت تعمیر گوشی\nهزینه ۱۵۰۰۰۰ تومان بابت خرید قطعه\n\nپیش‌نمایش می‌آید و فقط با تأیید تو ثبت می‌شود.\n\nدستورات مدیر: /search عبارت · /team · /backup\nتنظیم پورسانت: /commission شناسه_همکار درصد\nرسید: /receipt شناسه_ثبت";
  return tg(env,"sendMessage",{chat_id:chat,text,reply_markup:limited?limitedKeyboard:keyboard});
}
async function audit(env,chat,action,p={},name=""){
 await env.DB.prepare("INSERT INTO activity(id,chat_id,actor_name,action,kind,amount,description,ref_id,photo_file_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),String(chat),String(name||""),action,String(p.kind||""),Math.round(Number(p.amount)||0),String(p.description||"").slice(0,180),String(p.id||""),String(p.photo_file_id||""),now()).run();
}
async function teamReport(env,chat){
 const r=await env.DB.prepare("SELECT chat_id,actor_name,COUNT(*) n,SUM(amount) total FROM activity WHERE action='approved' AND kind='inc' AND created_at>=datetime('now','-30 days') GROUP BY chat_id,actor_name ORDER BY total DESC LIMIT 20").all();
 const rows=r.results||[];
 const body=rows.length?(await Promise.all(rows.map(async (x,i)=>{const pct=Math.min(50,Math.max(0,Number(await setting(env.DB,"commission_"+x.chat_id))||0));const cut=Math.round((Number(x.total)||0)*pct/100);return (i+1)+". "+(x.actor_name||x.chat_id)+" · "+fa(x.n)+" ثبت · "+fa(x.total)+" تومان"+(pct?"\nپورسانت "+pct+"٪: "+fa(cut)+" تومان":"")}))).join("\n\n"):"در ۳۰ روز اخیر درآمدی ثبت نشده است.";
 await tg(env,'sendMessage',{chat_id:chat,text:'👥 عملکرد همکاران\n'+body});
}
async function searchHistory(env,chat,q){
 q=String(q||'').trim().slice(0,80);
 if(q.length<2){await tg(env,'sendMessage',{chat_id:chat,text:'نمونه: /search تعمیر گوشی'});return}
 const like='%'+q.replace(/[%_]/g,'')+'%';
 const r=await env.DB.prepare('SELECT actor_name,action,kind,amount,description,created_at FROM activity WHERE description LIKE ? OR CAST(amount AS TEXT) LIKE ? ORDER BY created_at DESC LIMIT 15').bind(like,like).all();
 const rows=r.results||[];
 const body=rows.map((x,i)=>(i+1)+') '+(x.kind==='inc'?'درآمد':x.kind==='exp'?'هزینه':x.action)+' '+fa(x.amount)+' تومان · '+x.description+' · '+x.created_at).join('\n');
 await tg(env,'sendMessage',{chat_id:chat,text:body||'نتیجه‌ای پیدا نشد.'});
}
async function sendReceipt(env,chat,id){
 const x=await env.DB.prepare("SELECT * FROM activity WHERE ref_id=? AND action='approved' ORDER BY created_at DESC LIMIT 1").bind(String(id||"")).first();
 if(!x){await tg(env,"sendMessage",{chat_id:chat,text:"رسید پیدا نشد؛ شناسه ثبت را بررسی کن."});return}
 await tg(env,"sendMessage",{chat_id:chat,text:"🧾 رسید حسابینو\nشناسه: "+x.ref_id+"\nنوع: "+(x.kind==="inc"?"درآمد":"هزینه")+"\nمبلغ: "+fa(x.amount)+" تومان\nشرح: "+x.description+"\nثبت‌کننده: "+(x.actor_name||x.chat_id)+"\nزمان: "+x.created_at});
 if(x.photo_file_id)await tg(env,"sendPhoto",{chat_id:chat,photo:x.photo_file_id,caption:"تصویر فاکتور پیوست رسید"});
}
async function sendBackup(env,chat){
 const r=await env.DB.prepare("SELECT chat_id,actor_name,action,kind,amount,description,ref_id,created_at FROM activity ORDER BY created_at DESC LIMIT 3000").all();
 const data={product:"Hesabino",created_at:now(),privacy:"VPN credentials are excluded",activity:r.results||[]};
 const form=new FormData();form.set("chat_id",String(chat));form.set("caption","نسخه پشتیبان سوابق ثبت‌شده ربات حسابینو");
 form.set("document",new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),"hesabino-backup.json");
 const response=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/sendDocument",{method:"POST",body:form});
 const result=await response.json();if(!result.ok)throw new Error(result.description||"Backup failed");
}
async function vpnReminders(env){
 const r=await env.DB.prepare("SELECT * FROM vpn_subscriptions WHERE reminded_3d=0 OR reminded_1d=0 OR reminded_expired=0").all();
 const today=new Date().toISOString().slice(0,10);
 for(const x of (r.results||[])){
  const days=Math.ceil((Date.parse(x.end_date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
  if(days<=3&&days>1&&!x.reminded_3d){await tg(env,"sendMessage",{chat_id:x.owner_chat,text:"⏳ پایان اشتراک نزدیک است: "+x.username+" · "+x.service+" · "+x.end_date});await env.DB.prepare("UPDATE vpn_subscriptions SET reminded_3d=1 WHERE id=?").bind(x.id).run()}
  if(days<=1&&days>=0&&!x.reminded_1d){await tg(env,"sendMessage",{chat_id:x.owner_chat,text:"⚠️ اشتراک امروز یا فردا تمام می‌شود: "+x.username+" · "+x.service});await env.DB.prepare("UPDATE vpn_subscriptions SET reminded_1d=1 WHERE id=?").bind(x.id).run()}
  if(days<0&&!x.reminded_expired){await tg(env,"sendMessage",{chat_id:x.owner_chat,text:"🔴 اشتراک منقضی شد: "+x.username+" · "+x.service});await env.DB.prepare("UPDATE vpn_subscriptions SET reminded_expired=1 WHERE id=?").bind(x.id).run()}
 }
}
async function smartTelegramAnswer(env,chat,question){
 const row=await env.DB.prepare("SELECT payload FROM snapshots WHERE id=1").first();
 if(!row){await tg(env,"sendMessage",{chat_id:chat,text:"برای پاسخ دقیق، ابتدا حسابینو را باز کن تا اطلاعات مالی با فضای ابری همگام شود."});return}
 let x={};try{x=JSON.parse(row.payload||"{}")}catch(_){x={}}
 const q=norm(question),money=n=>fa(Math.round(Number(n)||0))+" تومان";
 const income=Number(x.income_month)||0,expense=Number(x.expense_month)||0,profit=income-expense;
 let answer="";
 if(/امروز|روزانه/.test(q)&&/درآمد|فروش|دریافت/.test(q))answer="درآمد امروز: "+money(x.income_today)+".";
 else if(/امروز|روزانه/.test(q)&&/هزینه|خرج|پرداخت/.test(q))answer="هزینه امروز: "+money(x.expense_today)+".";
 else if(/امروز|روزانه/.test(q)&&/سود|مانده|خالص/.test(q))answer="مانده امروز (درآمد منهای هزینه): "+money((Number(x.income_today)||0)-(Number(x.expense_today)||0))+".";
 else if(/هزینه|خرج/.test(q))answer="هزینه ثبت‌شده این ماه: "+money(expense)+".";
 else if(/درآمد|فروش|دریافت/.test(q))answer="درآمد ثبت‌شده این ماه: "+money(income)+".";
 else if(/سود|مانده|خالص/.test(q))answer="مانده درآمد منهای هزینه این ماه: "+money(profit)+". "+(profit<0?"هزینه‌ها از درآمد بیشتر بوده‌اند.":"");
 else if(/موجودی|بالانس|حساب/.test(q))answer="موجودی خالص ثبت‌شده: "+money(x.balance)+". برای موجودی قطعی، مانده بانک را با صورت‌حساب تطبیق بده.";
 else answer="می‌توانی بپرسی: درآمد این ماه چقدر است؟ هزینه امروز چقدر شد؟ سود این ماه چقدر است؟ موجودی ثبت‌شده چقدر است؟";
 await tg(env,"sendMessage",{chat_id:chat,text:"🤖 دستیار مالی حسابینو\n"+answer+"\n\nآخرین همگام‌سازی: "+(x.updated_at||"نامشخص")+"\nپاسخ بر اساس خلاصه همگام‌شده حسابینو است."});
}
async function report(env,chat){
  const row=await env.DB.prepare("SELECT payload FROM snapshots WHERE id=1").first();
  if(!row){await tg(env,"sendMessage",{chat_id:chat,text:"هنوز خلاصه حسابینو با سرور همگام نشده است. یک‌بار برنامه حسابینو را باز کن و همگام‌سازی ابری را فعال کن."});return}
  const x=JSON.parse(row.payload);
  const txt="📊 گزارش حسابینو\nآخرین همگام‌سازی: "+(x.updated_at||"—")+"\n\n💰 درآمد امروز: "+fa(x.income_today)+" تومان\n📉 هزینه امروز: "+fa(x.expense_today)+" تومان\n✅ مانده امروز: "+fa((x.income_today||0)-(x.expense_today||0))+" تومان\n\n📅 درآمد ماه: "+fa(x.income_month)+" تومان\nهزینه ماه: "+fa(x.expense_month)+" تومان\nمانده ماه: "+fa((x.income_month||0)-(x.expense_month||0))+" تومان\n\n🏦 موجودی کل: "+fa(x.balance)+" تومان";
  await tg(env,"sendMessage",{chat_id:chat,text:txt});
}
async function onUpdate(req,env){
  const secret=req.headers.get("X-Telegram-Bot-Api-Secret-Token");
  if(!env.TG_WEBHOOK_SECRET||secret!==env.TG_WEBHOOK_SECRET)return new Response("Forbidden",{status:403});
  const u=await req.json();const id=Number(u.update_id);if(!Number.isFinite(id))return new Response("ok");
  const existed=await env.DB.prepare("SELECT update_id FROM updates WHERE update_id=?").bind(id).first();if(existed)return new Response("ok");
  // Only mark an update complete after its business logic succeeds. Throwing lets Telegram retry.
  const response=await processUpdate(u,env,id);
  await env.DB.prepare("INSERT OR IGNORE INTO updates(update_id,created_at) VALUES(?,?)").bind(id,now()).run();
  return response;
}
async function processUpdate(u,env,id){
  const chat=String(u.message?.chat?.id??u.callback_query?.message?.chat?.id??"");
  if(!chat)return new Response("ok");
  let owner=await setting(env.DB,"owner_chat");
  if(!owner){
    const t=String(u.message?.text||"");
    if(/^\/start(?:@\w+)?$/i.test(t)){await setting(env.DB,"owner_chat",chat);owner=chat;await welcome(env,chat,false)}
    return new Response("ok");
  }
  const adminIds=JSON.parse((await setting(env.DB,"limited_admins"))||"[]");
  if(chat!==owner&&!adminIds.includes(chat))return new Response("ok");
  const limited=chat!==owner;
  if(u.message?.text&&/^\/addadmin\s+\d{5,20}$/i.test(u.message.text.trim())&&chat===owner){
    const target=u.message.text.trim().split(/\s+/)[1];
    const current=JSON.parse((await setting(env.DB,"limited_admins"))||"[]");
    if(!current.includes(target))current.push(target);
    await setting(env.DB,"limited_admins",JSON.stringify(current));
    await tg(env,"sendMessage",{chat_id:chat,text:"✅ ادمین ثبت اضافه شد.\nشناسه: "+target+"\nدسترسی: فقط درآمد و اشتراک VPN"});
    await tg(env,"sendMessage",{chat_id:target,text:"✅ دسترسی ادمین ثبت حسابینو فعال شد. /start را بفرست."}).catch(()=>{});
    return new Response("ok");
  }
  if(u.message?.text&&/^\/removeadmin\s+\d{5,20}$/i.test(u.message.text.trim())&&chat===owner){
    const target=u.message.text.trim().split(/\s+/)[1];
    const current=JSON.parse((await setting(env.DB,"limited_admins"))||"[]");
    await setting(env.DB,"limited_admins",JSON.stringify(current.filter(x=>x!==target)));
    await tg(env,"sendMessage",{chat_id:chat,text:"ادمین حذف شد: "+target});
    return new Response("ok");
  }
  if(u.callback_query){
    const q=u.callback_query;const m=/^txn:(approve|cancel):([a-f0-9-]+)$/.exec(q.data||"");
    await tg(env,"answerCallbackQuery",{callback_query_id:q.id});
    if(!m)return new Response("ok");
    const row=await env.DB.prepare("SELECT * FROM pending WHERE id=? AND status='pending'").bind(m[2]).first();
    if(!row){await tg(env,"sendMessage",{chat_id:chat,text:"این پیش‌نمایش قبلاً بررسی شده است."});return new Response("ok")}
    let pendingPayload={};try{pendingPayload=JSON.parse(row.payload||"{}")}catch(_){}
    if(!canApprovePending(pendingPayload,chat,owner)){await tg(env,"sendMessage",{chat_id:chat,text:"⛔ فقط ثبت‌کننده یا مدیر اصلی می‌تواند این پیش‌نمایش را تأیید یا لغو کند."});return new Response("ok")}
    if(m[1]==="cancel"){
      const cancelled=await env.DB.prepare("UPDATE pending SET status='cancelled' WHERE id=? AND status='pending'").bind(m[2]).run();
      if(!(Number(cancelled.meta?.changes)>0)){await tg(env,"sendMessage",{chat_id:chat,text:"این پیش‌نمایش قبلاً بررسی شده است."});return new Response("ok")}
      await audit(env,chat,"cancelled",JSON.parse(row.payload),q.from?.first_name||q.from?.username||"");
      await tg(env,"sendMessage",{chat_id:chat,text:"لغو شد؛ چیزی در حسابینو ثبت نشد."});return new Response("ok");
    }
    const claimed=await env.DB.batch([
      env.DB.prepare("UPDATE pending SET status='approved' WHERE id=? AND status='pending'").bind(m[2]),
      env.DB.prepare("INSERT OR IGNORE INTO approved(id,payload,status,created_at) SELECT id,payload,'ready',? FROM pending WHERE id=? AND status='approved'").bind(now(),m[2])
    ]);
    if(!(Number(claimed?.[0]?.meta?.changes)>0)){await tg(env,"sendMessage",{chat_id:chat,text:"این پیش‌نمایش قبلاً بررسی شده است."});return new Response("ok")}
    const p=pendingPayload;
    await audit(env,chat,"approved",p,q.from?.first_name||q.from?.username||"");
    if(p.vpnSale){const end=new Date(Date.now()+Math.max(1,Number(p.durationDays)||30)*86400000).toISOString().slice(0,10);for(const username of (p.usernames||[])){await env.DB.prepare("INSERT INTO vpn_subscriptions(id,username,service,end_date,owner_chat,actor_chat,created_at) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),String(username).slice(0,64),String(p.service||"vpn"),end,String(owner),String(chat),now()).run()}}
    if(chat!==owner)await tg(env,"sendMessage",{chat_id:owner,text:"🔔 همکار یک ثبت را تأیید کرد: "+fa(p.amount)+" تومان · "+String(p.description||"").slice(0,100)}).catch(()=>{});
    await tg(env,"sendMessage",{chat_id:chat,text:"✅ تأیید شد و در صف همگام‌سازی حسابینو قرار گرفت.\n"+(p.kind==="inc"?"درآمد":"هزینه")+": "+fa(p.amount)+" تومان\nبا باز شدن حسابینو، در دفتر مالی ثبت می‌شود."});
    return new Response("ok");
  }
  const msg=u.message;if(!msg?.text&&!msg?.caption&&!msg?.photo)return new Response("ok");
  const text=String(msg.text||msg.caption||"").trim();
  if(!limited&&(/^\/ask(?:@\w+)?\s+/i.test(text)||(/[؟?]/.test(text)&&/(چقدر|چگونه|وضعیت|موجودی|سود|درآمد|هزینه|خرج|مانده)/.test(norm(text))))){const question=text.replace(/^\/ask(?:@\w+)?\s*/i,"");await smartTelegramAnswer(env,chat,question);return new Response("ok");}
  if(/^\/receipt\s+[a-f0-9-]+$/i.test(text)){if(limited){await tg(env,"sendMessage",{chat_id:chat,text:"دریافت رسید فقط برای مدیر اصلی فعال است."});return new Response("ok")}await sendReceipt(env,chat,text.split(/\s+/)[1]);return new Response("ok")}
  if(msg.photo?.length&&!text){await tg(env,"sendMessage",{chat_id:chat,text:"برای پیوست فاکتور، عکس را همراه با شرح و مبلغ بفرست."});return new Response("ok")}
  if(/^\/start(?:@\w+)?$/i.test(text)||text==="❔ راهنما"){await welcome(env,chat,limited);return new Response("ok")}
  if(text==="💾 پشتیبان‌گیری"||/^\/backup$/i.test(text)){if(limited){await tg(env,"sendMessage",{chat_id:chat,text:"فقط مدیر اصلی به این بخش دسترسی دارد."});return new Response("ok")}await sendBackup(env,chat);return new Response("ok")}
  if(text==="🔎 جستجوی تراکنش"){await tg(env,"sendMessage",{chat_id:chat,text:"برای جستجو بنویس: /search تعمیر گوشی"});return new Response("ok")}
  if(/^\/commission\s+\d{5,20}\s+\d{1,2}$/i.test(text)){if(limited){await tg(env,"sendMessage",{chat_id:chat,text:"فقط مدیر اصلی می‌تواند پورسانت تعیین کند."});return new Response("ok")}const parts=text.split(/\s+/);const pct=Number(parts[2]);if(pct>50){await tg(env,"sendMessage",{chat_id:chat,text:"درصد پورسانت باید بین صفر تا ۵۰ باشد."});return new Response("ok")}await setting(env.DB,"commission_"+parts[1],String(pct));await tg(env,"sendMessage",{chat_id:chat,text:"✅ پورسانت "+parts[1]+" روی "+pct+"٪ تنظیم شد."});return new Response("ok")}
  if(text==="👥 عملکرد همکاران"||/^\/team$/i.test(text)){if(limited){await tg(env,"sendMessage",{chat_id:chat,text:"فقط مدیر اصلی به این بخش دسترسی دارد."});return new Response("ok")}await teamReport(env,chat);return new Response("ok")}
  if(/^\/search(?:\s+|$)/i.test(text)){if(limited){await tg(env,"sendMessage",{chat_id:chat,text:"جستجو فقط برای مدیر اصلی فعال است."});return new Response("ok")}await searchHistory(env,chat,text.replace(/^\/search(?:@\w+)?\s*/i,""));return new Response("ok")}
  if(text==="📊 گزارش روزانه"||/^\/report$/i.test(text)){if(limited){await tg(env,"sendMessage",{chat_id:chat,text:"این بخش برای ادمین اصلی فعال است."});return new Response("ok")}await report(env,chat);return new Response("ok")}
  if(text==="➕ ثبت درآمد"||text==="➖ ثبت هزینه"||text==="📦 ثبت اشتراک VPN"){if(limited&&text==="➖ ثبت هزینه"){await tg(env,"sendMessage",{chat_id:chat,text:"اجازه ثبت هزینه را نداری."});return new Response("ok") }
    await setting(env.DB,modeKey(chat),text.includes("درآمد")?"inc":"exp");
    await tg(env,"sendMessage",{chat_id:chat,text:"مبلغ و شرح را بفرست؛ نمونه: ۵۰۰۰۰۰ تومان بابت تعمیر گوشی"});return new Response("ok");
  }
  let p=parseMessage(text);const mode=await setting(env.DB,modeKey(chat));
  if(msg.photo?.length)p.photo_file_id=msg.photo[msg.photo.length-1].file_id;
  if(limited&&p.kind==="exp"){await tg(env,"sendMessage",{chat_id:chat,text:"⛔ دسترسی ثبت هزینه برای این حساب فعال نیست."});return new Response("ok")}
  if(p.error&&mode&&p.error.includes("نوع تراکنش"))p=parseMessage((mode==="inc"?"درآمد ":"هزینه ")+text);
  if(p.error){await tg(env,"sendMessage",{chat_id:chat,text:"⚠️ "+p.error});return new Response("ok")}
  if(limited&&p.kind!=="inc"){await tg(env,"sendMessage",{chat_id:chat,text:"⛔ فقط ثبت درآمد و اشتراک VPN مجاز است."});return new Response("ok")}
  await setting(env.DB,modeKey(chat),"");
  const uuid=crypto.randomUUID();p.id=uuid;p.chat_id=chat;p.source_update_id=id;
  await env.DB.prepare("INSERT INTO pending(id,source_update_id,payload,status,created_at) VALUES(?,?,?,'pending',?)").bind(uuid,id,JSON.stringify(p),now()).run();
  await audit(env,chat,"submitted",p,msg.from?.first_name||msg.from?.username||"");
  const label=p.vpnSale?"فروش اشتراک VPN":p.kind==="inc"?"درآمد":"هزینه";
  await tg(env,"sendMessage",{chat_id:chat,text:"🧾 پیش‌نمایش ثبت\n\nنوع: "+label+"\nمبلغ: "+fa(p.amount)+" تومان\nشرح: "+p.description+"\nمحل ثبت: "+(p.vpnSale?"پنل فروش VPN و درآمد حسابینو":p.vpn?"پنل مستقل VPN":"حسابینو") +(p.vpnSale?"\nسرویس: "+(p.service==="tunnelino"?"تونلینو":p.service==="saronet"?"سارونت":"VPN")+"\nمدت: "+p.durationDays+" روز\nپلتفرم: "+p.platform+"\nتعداد اکانت: "+Math.max(1,(p.usernames||[]).length):"")+"\n\nتأیید می‌کنی؟",reply_markup:{inline_keyboard:[[{text:"✅ تأیید و ثبت",callback_data:"txn:approve:"+uuid},{text:"لغو",callback_data:"txn:cancel:"+uuid}]]}});
  return new Response("ok");
}

let hesMarketEdgeCache=new Map();
function parseTgjuMarketFeed(feed,fetchedAt=new Date().toISOString()){
 const current=feed?.current||feed?.data?.current;
 if(!current||typeof current!=="object")throw new Error("ساختار داده بازار TGJU معتبر نیست.");
 const specs={usd:"price_dollar_rl",eur:"price_eur",gold18:"geram18",coin:"sekee",half:"nim",quarter:"rob"};
 const prices={},marketTimes={};
 const numberOf=raw=>{
  const source=raw&&typeof raw==="object"?(raw.value??raw.p??raw.text):raw;
  const digits=String(source??"").replace(/[۰-۹]/g,c=>"۰۱۲۳۴۵۶۷۸۹".indexOf(c)).replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[٬,،\\s]/g,"").replace(/[^0-9.-]/g,"");
  const n=Number(digits);return Number.isFinite(n)&&n>0?n:0;
 };
 for(const [name,key] of Object.entries(specs)){
  const row=current[key];if(!row)continue;
  const rial=numberOf(row.p??row.price??row.value);
  if(rial>0)prices[name]=Math.round(rial/10);
  const stamp=row.ts??row.t??row.time??"";
  if(stamp)marketTimes[name]=String(stamp);
 }
 if(!prices.usd||!prices.gold18)throw new Error("قیمت دلار یا طلای ۱۸ عیار در داده TGJU موجود نیست.");
 return {ok:true,source:"TGJU",unit:"toman",fetchedAt,prices,marketTimes,sourceUrls:{usd:"https://www.tgju.org/profile/price_dollar_rl",gold18:"https://www.tgju.org/profile/geram18"}};
}
async function publicMarket(req,url){
 const key="tgju-main";
 const cached=hesMarketEdgeCache.get(key),time=Date.now();
 if(cached&&time-cached.at<30000)return new Response(cached.body,{status:200,headers:{"Content-Type":"application/json; charset=utf-8",...cors,"Cache-Control":"public, max-age=20","X-Hesabino-Price-State":"fresh"}});
 const errors=[];
 for(const host of ["call1.tgju.org","call3.tgju.org"]){
  try{
   const upstream=await fetch("https://"+host+"/ajax.json?hesabino="+time,{headers:{Accept:"application/json","Cache-Control":"no-cache"},signal:AbortSignal.timeout(8000),cf:{cacheTtl:0,cacheEverything:false}});
   if(!upstream.ok)throw new Error(host+" پاسخ "+upstream.status+" داد.");
   const payload=await upstream.json();
   const normalized=parseTgjuMarketFeed(payload,new Date().toISOString());
   const body=JSON.stringify(normalized);
   hesMarketEdgeCache.set(key,{body,at:time});
   return new Response(body,{status:200,headers:{"Content-Type":"application/json; charset=utf-8",...cors,"Cache-Control":"public, max-age=20","X-Hesabino-Price-State":"fresh"}});
  }catch(error){errors.push(String(error?.message||error))}
 }
 if(cached){
  let staleBody=cached.body;
  try{const old=JSON.parse(cached.body);staleBody=JSON.stringify({...old,stale:true})}catch(_){}
  return new Response(staleBody,{status:200,headers:{"Content-Type":"application/json; charset=utf-8",...cors,"Cache-Control":"no-store","X-Hesabino-Price-State":"stale"}});
 }
 return json({error:"قیمت فعلاً از منبع TGJU دریافت نشد.",detail:errors.join(" | "),source:"TGJU"},503);
}
async function authorized(req,env){
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
  if(!token)return null;const h=await hash(token);
  const device=await env.DB.prepare("SELECT id FROM devices WHERE token_hash=? AND active=1").bind(h).first();
  return device?.id||null;
}
async function api(req,env,url){
  if(url.pathname==="/api/pair"&&req.method==="POST"){
    let b={};try{b=await req.json()}catch(_){return json({error:"درخواست اتصال معتبر نیست."},400)}
    if(!env.PAIR_CODE||typeof b.code!=="string"||b.code!==env.PAIR_CODE){
      const ip=req.headers.get("CF-Connecting-IP")||"unknown";
      const ipHash=await hash(ip);
      const rate=await env.DB.prepare("INSERT INTO pair_attempts(ip_hash,window_started,attempts) VALUES(?,datetime('now'),1) ON CONFLICT(ip_hash) DO UPDATE SET attempts=CASE WHEN pair_attempts.window_started<=datetime('now','-15 minutes') THEN 1 ELSE pair_attempts.attempts+1 END,window_started=CASE WHEN pair_attempts.window_started<=datetime('now','-15 minutes') THEN datetime('now') ELSE pair_attempts.window_started END RETURNING attempts").bind(ipHash).first();
      if(Number(rate?.attempts||0)>8)return json({error:"تعداد تلاش‌های اتصال زیاد است. ۱۵ دقیقه دیگر دوباره امتحان کن."},429);
      return json({error:"کد اتصال نادرست است."},401);
    }
    const token=hex(crypto.getRandomValues(new Uint8Array(32)));await env.DB.prepare("INSERT INTO devices(id,token_hash,created_at,active) VALUES(?,?,?,1)").bind(crypto.randomUUID(),await hash(token),now()).run();
    return json({token});
  }
  const deviceId=await authorized(req,env);
  if(!deviceId)return json({error:"دسترسی غیرمجاز؛ ابتدا اتصال ابری را جفت‌سازی کن."},401);
  if(url.pathname==="/api/devices"&&req.method==="GET"){
    const r=await env.DB.prepare("SELECT id,created_at,active FROM devices WHERE active=1 ORDER BY created_at DESC LIMIT 50").all();
    return json({devices:(r.results||[]).map(x=>({id:x.id,created_at:x.created_at,current:x.id===deviceId}))});
  }
  if(url.pathname==="/api/devices/revoke"&&req.method==="POST"){
    let b={};try{b=await req.json()}catch(_){return json({error:"درخواست نامعتبر است."},400)}
    const target=String(b.id||"");
    if(!/^[a-f0-9-]{36}$/i.test(target))return json({error:"شناسه دستگاه معتبر نیست."},400);
    if(target===deviceId)return json({error:"برای قطع اتصال همین دستگاه از گزینه قطع اتصال استفاده کن."},400);
    const result=await env.DB.prepare("UPDATE devices SET active=0 WHERE id=? AND active=1").bind(target).run();
    return json({ok:Number(result.meta?.changes)>0});
  }
  if(url.pathname==="/api/pull"&&req.method==="GET"){
    const r=await env.DB.prepare("SELECT a.id,a.payload,a.created_at FROM approved a LEFT JOIN approved_device_acks d ON d.approved_id=a.id AND d.device_id=? WHERE d.approved_id IS NULL ORDER BY a.created_at LIMIT 100").bind(deviceId).all();
    return json({items:(r.results||[]).map(x=>({id:x.id,...JSON.parse(x.payload),created_at:x.created_at}))});
  }
  if(url.pathname==="/api/ack"&&req.method==="POST"){
    const b=await req.json();const ids=Array.isArray(b.ids)?[...new Set(b.ids.map(x=>String(x)).filter(x=>x.length>0&&x.length<=128))].slice(0,100):[];
    if(ids.length){
      const stamp=now(),statements=[];
      for(const id of ids){
        statements.push(env.DB.prepare("INSERT OR IGNORE INTO approved_device_acks(approved_id,device_id,acked_at) SELECT id,?,? FROM approved WHERE id=?").bind(deviceId,stamp,id));
        statements.push(env.DB.prepare("UPDATE approved SET status='synced',synced_at=COALESCE(synced_at,?) WHERE id=? AND status='ready'").bind(stamp,id));
      }
      await env.DB.batch(statements);
    }
    return json({ok:true,count:ids.length,device_id:deviceId});
  }
  if((url.pathname==="/api/ai/chat"||url.pathname==="/api/ai/analyze")&&req.method==="POST"){
    const stamp=Date.now(),rate=aiRate.get(deviceId)||{start:stamp,count:0};
    if(stamp-rate.start>=60000){rate.start=stamp;rate.count=0}
    rate.count++;aiRate.set(deviceId,rate);
    if(rate.count>12)return json({error:"برای حفظ امنیت و کنترل هزینه، حداکثر ۱۲ درخواست هوش مصنوعی در دقیقه مجاز است."},429);
    if(Number(req.headers.get("Content-Length")||0)>16000)return json({error:"حجم درخواست بیش از حد مجاز است."},413);
    if(!env.AI||typeof env.AI.run!=="function")return json({error:"موتور هوش مصنوعی روی Worker فعال نشده است؛ Binding هوش مصنوعی را بررسی کن."},503);
    let b={};try{b=await req.json()}catch(_){return json({error:"درخواست نامعتبر است."},400)}
    const summary=b.summary&&typeof b.summary==="object"?b.summary:{};
    const safe={
      currency:"تومان",today:String(summary.today||"").slice(0,20),month:String(summary.month||"").slice(0,20),
      transactionsCount:Math.max(0,Math.min(100000,Number(summary.transactionsCount)||0)),
      incomeToday:Math.max(0,Number(summary.incomeToday)||0),expenseToday:Math.max(0,Number(summary.expenseToday)||0),
      incomeMonth:Math.max(0,Number(summary.incomeMonth)||0),expenseMonth:Math.max(0,Number(summary.expenseMonth)||0),
      estimatedBalance:Number(summary.estimatedBalance)||0,
      expenseCategories:Array.isArray(summary.expenseCategories)?summary.expenseCategories.slice(0,10).map(x=>({category:String(x.category||"سایر").slice(0,40),amount:Math.max(0,Number(x.amount)||0)})) : [],
      dailyTrend:Array.isArray(summary.dailyTrend)?summary.dailyTrend.slice(-31).map(x=>({date:String(x.date||"").slice(0,20),income:Math.max(0,Number(x.income)||0),expense:Math.max(0,Number(x.expense)||0)})) : [],
      upcomingInstallments:Array.isArray(summary.upcomingInstallments)?summary.upcomingInstallments.slice(0,8).map(x=>({date:String(x.date||"").slice(0,20),amount:Math.max(0,Number(x.amount)||0)})) : [],
      debtsCount:Math.max(0,Math.min(10000,Number(summary.debtsCount)||0))
    };
    const daily=url.pathname==="/api/ai/analyze";
    const question=String(b.question||"").slice(0,1200);
    const system="تو دستیار مالی فارسی حسابینو هستی. فقط بر اساس داده‌های ساختاریافته زیر تحلیل کن؛ هیچ عدد یا واقعیتی را جعل نکن. واحد همه مبالغ تومان است. انتقال داخلی درآمد یا هزینه نیست. موجودی اعلام‌شده تخمینی است و نباید آن را موجودی قطعی بانکی بنامی. اگر داده کافی نیست، محدودیت را بگو. شرح تراکنش، شماره حساب و اطلاعات هویتی در اختیار تو نیست. پیشنهادها آموزشی و محتاطانه باشند و هیچ انتقال وجه یا عملیات مالی انجام نده. پاسخ روشن، کوتاه و فارسی با تیترهای مناسب بده. داده‌ها: "+JSON.stringify(safe);
    const user=daily?"گزارش روزانه شامل جمع‌بندی، مقایسه روند روزانه، هزینه‌های برجسته، هشدارهای محتمل و حداکثر سه پیشنهاد عملی تهیه کن. اگر داده ناکافی است، صریح اعلام کن.":question;
    try{
      const result=await env.AI.run("@cf/zai-org/glm-4.7-flash",{messages:[{role:"system",content:system},{role:"user",content:user}],max_tokens:700,temperature:0.25});
      const answer=String(result?.response||result?.output_text||"").trim().slice(0,7000);
      if(!answer)return json({error:"مدل هوش مصنوعی پاسخ متنی برنگرداند."},502);
      return json({ok:true,answer,model:"@cf/meta/llama-3.1-8b-instruct",generated_at:now()});
    }catch(error){console.error("Hesabino AI request failed",String(error?.message||error));return json({error:"ارتباط با موتور هوش مصنوعی ناموفق بود؛ کمی بعد دوباره تلاش کن."},502)}
  }
  if(url.pathname==="/api/snapshot"&&req.method==="POST"){
    const b=await req.json();const safe={income_today:Number(b.income_today)||0,expense_today:Number(b.expense_today)||0,income_month:Number(b.income_month)||0,expense_month:Number(b.expense_month)||0,balance:Number(b.balance)||0,updated_at:now()};
    await env.DB.prepare("INSERT INTO snapshots(id,payload,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at").bind(JSON.stringify(safe),now()).run();return json({ok:true});
  }
  return json({error:"Not found"},404);
}
async function setupWebhook(req,env,url){
  const key=req.headers.get("X-Admin-Key");if(!env.ADMIN_KEY||key!==env.ADMIN_KEY)return new Response("Forbidden",{status:403});
  const result=await tg(env,"setWebhook",{url:url.origin+"/telegram",secret_token:env.TG_WEBHOOK_SECRET,allowed_updates:["message","callback_query"],drop_pending_updates:false,max_connections:5});
  return json({ok:!!result});
}
async function scheduled(env){
  await env.DB.prepare("DELETE FROM pair_attempts WHERE window_started<datetime('now','-1 day')").run().catch(e=>console.error("Pair-rate cleanup error",e));
  await vpnReminders(env).catch(e=>console.error("VPN reminder error",e));
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",year:"numeric",month:"2-digit",day:"2-digit",hourCycle:"h23"}).formatToParts(new Date());
  const get=t=>parts.find(p=>p.type===t)?.value;const hh=Number(get("hour")),mm=Number(get("minute")),date=get("year")+"-"+get("month")+"-"+get("day");
  if(hh!==21||mm>4)return;
  if(await setting(env.DB,"daily_sent")===date)return;
  const owner=await setting(env.DB,"owner_chat");if(!owner)return;
  await report(env,owner);await setting(env.DB,"daily_sent",date);
}
export default {
  async fetch(req,env,ctx){
    const url=new URL(req.url);
    if(req.method==="OPTIONS")return new Response(null,{headers:cors});
    try{
      if(url.pathname==="/admin/status"&&req.method==="GET"){return json({admin_key_property_present:Object.prototype.hasOwnProperty.call(env,"ADMIN_KEY"),bot_token_property_present:Object.prototype.hasOwnProperty.call(env,"BOT_TOKEN"),webhook_secret_property_present:Object.prototype.hasOwnProperty.call(env,"TG_WEBHOOK_SECRET"),ai_binding_configured:!!env.AI,pair_code_property_present:Object.prototype.hasOwnProperty.call(env,"PAIR_CODE"),database_bound:!!env.DB});}
      if(url.pathname==="/admin"&&req.method==="GET")return new Response(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>اتصال تلگرام حسابینو</title><body style="font-family:sans-serif;max-width:520px;margin:40px auto;padding:20px;background:#f4f7fb;color:#172033"><h2>فعال‌سازی ربات تلگرام حسابینو</h2><p>کلید ADMIN_KEY را وارد کن. این مقدار فقط به همین سرور ارسال می‌شود.</p><input id="k" type="password" placeholder="ADMIN_KEY" style="box-sizing:border-box;width:100%;padding:14px;margin:12px 0;border:1px solid #ccd3df;border-radius:10px"><button id="b" style="padding:13px 20px;border:0;border-radius:10px;background:#1769e0;color:white">فعال‌سازی Webhook</button><pre id="o" style="white-space:pre-wrap"></pre><script>document.getElementById('b').onclick=async()=>{const o=document.getElementById('o');o.textContent='در حال اتصال...';try{const r=await fetch('/admin/set-webhook',{method:'POST',headers:{'X-Admin-Key':document.getElementById('k').value}});const t=await r.text();o.textContent=r.ok?'اتصال انجام شد: '+t:'خطا ('+r.status+'): '+t}catch(e){o.textContent='خطا در ارتباط: '+e.message}}</script></body></html>`,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
      if(url.pathname==="/health")return json({ok:true,service:"hesabino-telegram-cloud",time:now()});
      if(url.pathname==="/market"&&req.method==="GET")return await publicMarket(req,url);
      if(url.pathname==="/telegram"&&req.method==="POST")return onUpdate(req,env);
      if(url.pathname==="/admin/set-webhook"&&req.method==="POST")return setupWebhook(req,env,url);
      if(url.pathname.startsWith("/api/"))return api(req,env,url);
      return json({service:"Hesabino Telegram Cloud",ok:true});
    }catch(e){console.error("Hesabino worker error",e);return json({error:String(e.message||e)},500)}
  },
  async scheduled(event,env,ctx){ctx.waitUntil(scheduled(env))}
};
export { parseMessage, parseSubscription, parseTgjuMarketFeed, modeKey, canApprovePending };
