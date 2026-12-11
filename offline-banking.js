/* Hesabino Bank SMS Engine v58
 * Offline-first automatic SMS ingestion, account resolution and transaction posting.
 * Existing user transactions and account IDs are preserved.
 */
(function(){
'use strict';
if(window.__hesBankSmsV58||window.__hesBankSmsV57||window.__hesBankSmsV56||window.__hesBankSmsV55||window.__hesBankSmsV54||window.__hesBankSmsV53||window.__hesBankSmsV52)return;
window.__hesBankSmsV58=true;
S.bankProfiles=S.bankProfiles||{};
S.bankTransfersPending=S.bankTransfersPending||[];
S.bankSmsSeen=S.bankSmsSeen||[];
S.smsq=S.smsq||[];
const norm=v=>String(v||'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/\u200c/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const digits=v=>String(v||'').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/\D/g,'');
const aliases=[
 ['پست بانک','پست بانک'],['پستبانک','پست بانک'],['post bank','پست بانک'],
 ['بانک پاسارگاد','پاسارگاد'],['پاسارگاد','پاسارگاد'],['b.pasargad','پاسارگاد'],['b pasargad','پاسارگاد'],['bpasargad','پاسارگاد'],['pasargad','پاسارگاد'],
 ['بلو بانک','بلو'],['بلوبانک','بلو'],['بلو','بلو'],['blu bank','بلو'],['blubank','بلو'],['b.blu','بلو'],['b blu','بلو'],['bblu','بلو'],['blu','بلو'],['blue bank','بلو'],
 ['بانک ملت','ملت'],['بانک ملی','ملی'],['بانک تجارت','تجارت'],['بانک صادرات','صادرات'],
 ['بانک سپه','سپه'],['بانک رفاه','رفاه کارگران'],['بانک سامان','سامان'],['بانک آینده','آینده'],
 ['بانک کشاورزی','کشاورزی'],['بانک مسکن','مسکن'],['بانک شهر','شهر'],['بانک دی','دی'],
 ['بانک پارسیان','پارسیان'],['بانک اقتصاد نوین','اقتصاد نوین'],['بانک مهر ایران','مهر ایران'],
 ['بانک قرض الحسنه مهر','مهر ایران'],['بانک رسالت','رسالت'],['بانک سینا','سینا'],
 ['بانک گردشگری','گردشگری'],['بانک سرمایه','سرمایه'],['بانک ایران زمین','ایران زمین'],
 ['بانک خاورمیانه','خاورمیانه'],['بانک کارآفرین','کارآفرین'],['بانک قوامین','قوامین']
];
function bankName(t){
 const raw=String(t||'');
 const body=raw.replace(/^\s*(?:شناسه فرستنده|فرستنده|sender)\s*[:：]?[^\r\n]*[\r\n]+/i,'');
 const z=norm(body);
 if(/^\s*777[.\s-]+888[.\s-]+/m.test(body))return 'پاسارگاد';
 for(const [key,val] of aliases)if(z.includes(norm(key)))return val;
 const sender=senderOf(raw),senderDigits=digits(sender),senderText=norm(sender);
 // Pasargad commonly uses the 777-888 sender shortcode; inspect sender metadata too.
 if(senderDigits.startsWith('777888')||/777[.\s-]*888/.test(senderText)||/pasargad|پاسارگاد/.test(senderText))return 'پاسارگاد';
 if(/^(?:98|0)9999987641$/.test(senderDigits)||/\bblu\b|بلو|بلوبانک/.test(senderText))return 'بلو';
 const all=norm(raw);
 for(const [key,val] of aliases)if(all.includes(norm(key)))return val;
 if(typeof BK!=='undefined')for(const n of Object.keys(BK))if(z.includes(norm(n)))return n;
 return '';
}
function senderOf(t){
 const m=/(?:شناسه فرستنده|فرستنده|sender)\s*[:：]?\s*([^\n]+)/i.exec(String(t||''));
 return m?m[1].trim().slice(0,80):'';
}
function isPhoneLike(v){const d=digits(v);return /^(?:98|0)?9\d{9}$/.test(d)||/^98\d{10}$/.test(d)}
function parse(t){
 const raw=String(t||''),sender=senderOf(raw),body=raw.replace(/^\s*(?:شناسه فرستنده|فرستنده|sender)\s*[:：]?[^\r\n]*[\r\n]+/i,''),z=norm(body);
 let bank=bankName(raw)||bankName(body);
 let l4='';
 const labeled=/(?<!مانده\s)(?<!موجودی\s)(?:شماره\s*)?(?:کارت|حساب)(?:\s*(?:مبدا|مبدأ|مقصد))?\s*[:：]?\s*([\d*Xx٠-٩۰-۹ .\-]{4,30})/i.exec(body);
 if(labeled){const d=digits(labeled[1]);if(d.length>=4)l4=d.slice(-4)}
 // Post Bank SMS commonly writes the account number after «از:» or «به:».
 if(!l4){
  const transferAccount=/(?:از|به)\s*[:：]\s*([\d٠-٩۰-۹]{8,24})/i.exec(raw);
  if(transferAccount){const d=digits(transferAccount[1]);if(d.length>=4)l4=d.slice(-4)}
 }
 if(!l4){
  const masked=/[*xX•]{3,}(\d{4})/.exec(raw);
  if(masked)l4=masked[1];
 }
 // Accept full Jalali dates and short Jalali MM/DD_time alerts.
 let dateMatch=/(14\d{2}|13\d{2})[\/.-](\d{1,2})[\/.-](\d{1,2})(?:\s+([0-2]?\d):(\d{2})(?::\d{2})?)?/.exec(norm(body));
 if(!l4){
  const bare=/^\s*((?:\d[.\s-]?){12,24})\s*$/m.exec(body);
  if(bare){const d=digits(bare[1]);if(d.length>=4)l4=d.slice(-4)}
 }
 if(!dateMatch){
  const shortDate=/(\d{1,2})\/(\d{1,2})[_\s]+([0-2]?\d):(\d{2})/.exec(norm(body));
  if(shortDate){const jy=jp(D())[0];dateMatch=[shortDate[0],String(jy),shortDate[1],shortDate[2],shortDate[3],shortDate[4]]}
 }
 const dt=dateMatch?{y:+dateMatch[1],m:+dateMatch[2],d:+dateMatch[3]}:null;
 if(l4&&typeof ACCS==='function'){
  const matched=ACCS().find(x=>digits(x.no||'').slice(-4)===l4);
  if(matched&&typeof kindOf==='function'&&kindOf(matched))bank=kindOf(matched);
 }
 const balMatch=/(?:مانده|موجودی)(?:\s*(?:حساب|قابل برداشت))?\s*[:：]?\s*([\d,٬.]+)/.exec(z);
 let bal=balMatch?Number(balMatch[1].replace(/[,٬.]/g,'')):null;
 let amount=0,dir=0,amountMatch=null,signDir=0;
 amountMatch=/(?:مبلغ(?:\s*تراکنش)?|مبلغ|amount)\s*[:：]?\s*([\d,٬.]+)/i.exec(z);
 if(amountMatch)amount=Number(amountMatch[1].replace(/[,٬.]/g,''));
 if(!amountMatch){
  amountMatch=/(?<![\d\w+＋\-−])([+＋\-−])\s*([\d,٬.]{4,})(?![\d,٬.]*\d)/.exec(z);
  if(amountMatch&&isPhoneLike(amountMatch[2]))amountMatch=null;
  if(amountMatch){amount=Number(amountMatch[2].replace(/[,٬.]/g,''));dir=signDir=amountMatch[1]==='-'||amountMatch[1]==='−'?-1:1}
 }
 // Blu sends compact debit notices such as «برداشت پول ... 200,000ریال».
 // Parse this exact pattern before generic keyword matching so the unit and debit direction stay attached.
 if(!amountMatch&&bank==='بلو'){
  const bluDebit=/(?:برداشت\s*پول|انتقال\s*پل)[\s\S]{0,90}?([\d,٬.]{4,})\s*ریال(?:\s*از\s*حساب\s*شما\s*پرید)?/i.exec(z);
  if(bluDebit){amountMatch=bluDebit;amount=Number(bluDebit[1].replace(/[,٬.]/g,''));dir=signDir=-1}
 }
 if(!amountMatch){
  amountMatch=/(واریز|دریافت|برداشت|خرید|پرداخت|انتقال|تراکنش موفق|خرید موفق)[^\d]{0,35}([\d,٬.]{4,})/.exec(z);
  if(amountMatch){amount=Number(amountMatch[2].replace(/[,٬.]/g,''));dir=/(برداشت|خرید|پرداخت)/.test(amountMatch[1])?-1:1}
 }
 if(!signDir){
  const o=/(برداشت|خرید|پرداخت|کسر از|انتقال از|انتقال پل|از حساب شما پرید)/.exec(z),i=/(واریز|دریافت|دریافت پل|بستانکار|واریز به|واریز پول|انتقال به|افزایش موجودی)/.exec(z);
  if(o&&i)dir=o.index<i.index?-1:1;else if(o)dir=-1;else if(i)dir=1;
 }
 if(!Number.isFinite(amount)||amount<0||amount>5e12)amount=0;
 // Read the unit next to the parsed amount, not elsewhere in the SMS (e.g. balance text).
 const unitContext=amountMatch?z.slice(Math.max(0,amountMatch.index-12),Math.min(z.length,amountMatch.index+amountMatch[0].length+24)):z;
 const tomanAt=unitContext.indexOf('تومان'),rialAt=unitContext.indexOf('ریال');
 const explicitToman=tomanAt>=0&&(rialAt<0||tomanAt<rialAt);
 const explicitRial=rialAt>=0&&(tomanAt<0||rialAt<tomanAt);
 // Explicit amount unit wins; otherwise Blu defaults to toman and other banks to rial.
 const kind=explicitToman?'toman':explicitRial?'rial':bank==='بلو'?'toman':'rial';
 if(amount&&kind==='rial')amount=Math.round(amount/10);
 if(bal!==null&&Number.isFinite(bal)){if(kind==='rial')bal=Math.round(bal/10)}else bal=null;
 if(amount>2e10)amount=0;
 const isTransaction=amount>0&&dir!==0;
 // A reported balance smaller than the amount just credited is almost always a parser/unit mismatch.
 // Do not let that malformed balance reset a valid account to 1 or another tiny value.
 if(isTransaction&&dir>0&&bal!==null&&bal<amount)bal=null;
 const isBalance=bal!==null;
 if(!isTransaction&&!isBalance)return null;
 return {bank,sender,l4,dir,am:isTransaction?amount:0,bal,dt,transaction:isTransaction,rawText:raw};
}

 // v51 cleanup: remove SMS transactions created from a sender phone number misread as an amount.
 (function cleanupBogusSms(){
  try{
   const bad=S.tx.filter(x=>x.sms&&Math.abs(Number(x.a)||0)>=2e10);
   if(bad.length){S.tx=S.tx.filter(x=>!bad.includes(x))}
   const A=ACCS();
   for(let i=A.length-1;i>=0;i--){
    const a=A[i];
    if(a.autoSms&&/^حساب\s+فرستنده/.test(a.n||'')&&!S.tx.some(x=>x.acc===a.id)&&!(a.open||0)&&!TFS().some(t=>t.f===a.id||t.t===a.id))A.splice(i,1);
   }
   if(bad.length)save();
  }catch(e){console.warn('Hesabino SMS cleanup',e)}
 })();
function kindOf(a){return bankName((a&&a.bank||'')+' '+(a&&a.n||''))}
 // Preserve any existing SMS-created Blu account and its transaction links.
 // If none exists, add a zero-opening-balance account so future Blu SMS can sync it.
 (function ensureBluAccount(){
  const A=ACCS();
  let blue=A.find(x=>kindOf(x)==='بلو');
  if(!blue){
   const old=A.find(x=>x.autoSms&&bankName((x.smsSender||'')+' '+(x.n||''))==='بلو');
   if(old){old.bank='بلو';if(/^حساب\s+فرستنده/i.test(old.n||''))old.n='حساب بلو';blue=old;}
  }
  if(!blue){A.push({id:'hesabino-blu-account',n:'حساب بلو',bank:'بلو',scope:'shop',no:'',open:0,autoSms:true,smsSender:''});}
  save();
 })();
function senderKey(v){return norm(v).replace(/[^\w\d]/g,'')}
function resolve(p){
 const A=ACCS(),bk=p.bank||'';
 let a=null;
 if(p.l4)a=A.find(x=>digits(x.no||'').slice(-4)===p.l4&&(!bk||kindOf(x)===bk))||null;
 if(!a&&p.sender)a=A.find(x=>x.smsSender&&senderKey(x.smsSender)===senderKey(p.sender)&&(!bk||kindOf(x)===bk))||null;
 if(!a&&bk){const same=A.filter(x=>kindOf(x)===bk);if(same.length===1)a=same[0]}
 if(a&&(kindOf(a)==='بلو'||kindOf(a)==='پست بانک'))a.scope='shop';else if(a&&!a.scope)a.scope='personal';
 if(!a){
  const sender=p.sender||'نامشخص';
  const key=senderKey(sender);
  a=A.find(x=>x.autoSms&&((x.smsSender&&senderKey(x.smsSender)===key)||(!p.sender&&bk&&kindOf(x)===bk&&(!p.l4||digits(x.no||'').slice(-4)===p.l4)))&&(!bk||kindOf(x)===bk))||null;
 }
 // If no existing account can be matched, create a dedicated SMS-linked account.
 // This keeps valid bank transactions automatic without guessing between existing accounts.
 if(!a&&bk==='پاسارگاد'&&p.sender&&/777[.\\s-]*888/.test(norm(p.sender))){
  const senderId=senderKey(p.sender);
  a=A.find(x=>x.autoSms&&x.smsSender&&senderKey(x.smsSender)===senderId&&kindOf(x)==='پاسارگاد')||null;
  if(!a){
   a={id:'sms-pasargad-'+Date.now(),n:'حساب پاسارگاد · پیامک',bank:'پاسارگاد',scope:'personal',no:'',open:0,smsSender:p.sender,autoSms:true};
   A.push(a);
  }
 }
 // Post Bank SMS uses different identifiers for the same account:
 // transfers show the 13-digit account number, while card purchases show the card suffix.
 // Reuse a sole existing Post Bank account; if none exists, create one dedicated shop account.
 if(!a&&bk==='بلو'){
  const same=A.filter(x=>kindOf(x)==='بلو');
  if(same.length===1)a=same[0];
  else a=same.find(x=>x.autoSms)||same.find(x=>x.id==='hesabino-blu-account')||null;
  if(!a){
   a={id:'sms-blu-'+Date.now(),n:'حساب بلو · پیامک',bank:'بلو',scope:'shop',no:'',open:0,smsSender:p.sender||'',autoSms:true};
   A.push(a);
  }
 }
 if(!a&&bk==='پست بانک'){
  const same=A.filter(x=>kindOf(x)==='پست بانک');
  if(same.length===1)a=same[0];
  else if(same.length===0){
   a={id:'sms-postbank-'+Date.now(),n:'حساب پست بانک · پیامک',bank:'پست بانک',scope:'shop',no:'',open:0,smsSender:p.sender||'',autoSms:true};
   A.push(a);
  }
 }
 if(!a)return null;
 if(p.sender&&!a.smsSender)a.smsSender=p.sender;
 if(p.l4&&!a.no)a.no=p.l4;
 save();
 return a;
}
function dateOf(p){
 try{
  if(!p.dt)return D();
  const now=jp(D());let y=p.dt.y||now[0];if(!p.dt.y&&p.dt.m>now[1]+1)y--;
  const g=j2g(y,p.dt.m,p.dt.d);
  return g[0]+'-'+String(g[1]).padStart(2,'0')+'-'+String(g[2]).padStart(2,'0');
 }catch(_){return D()}
}
function keyOf(p){return senderKey(p.sender)+'|'+(p.l4||'')+'|'+norm(p.rawText).replace(/\s+/g,' ')}
function remember(k){if(S.bankSmsSeen.includes(k))return false;S.bankSmsSeen.push(k);S.bankSmsSeen=S.bankSmsSeen.slice(-500);return true}
function isTransfer(p){return /(انتقال|پایا|ساتنا|کارت\s*به\s*کارت|حواله)/.test(norm(p.rawText))}
function addTx(p,a,d,kind){
 const key=keyOf(p);if(!remember(key))return {ok:true,duplicate:true,msg:'پیامک تکراری بود؛ دوباره ثبت نشد'};
 if(p.am>0&&p.transaction){
  const duplicate=S.tx.find(x=>x.sms&&x.acc===a.id&&x.k===kind&&x.a===p.am&&x.d===d);
  if(!duplicate){const tx=T(kind,(kind==='inc'?'واریز پیامکی · ':'برداشت پیامکی · ')+a.n,p.am,d);tx.acc=a.id;tx.sms=1;tx.smsKey=key;S.tx.push(tx)}
 }
 if(p.bal!==null&&Number.isFinite(p.bal)){
  const current=abal(a),delta=p.bal-current;
  // Rebase opening balance to the bank's reported balance after recording the transaction.
  a.open=(a.open||0)+delta;a.syB=p.bal;a.syT=Date.now();
 }
 save();render();
 if(p.am>0&&window.hesTxnNotify)window.hesTxnNotify({dir:kind==='inc'?1:-1,amount:p.am,bank:a.bank||a.n,balance:typeof abal==='function'?abal(a):p.bal});
 return {ok:true,acc:a,msg:(kind==='inc'?'واریز':'برداشت')+' '+(p.am?fa(p.am)+' تومان':'')+' در '+a.n+' خودکار ثبت شد'+(p.bal!==null?'؛ موجودی همگام شد':'')};
}
function run(t){
 const p=parse(t);if(!p)return {ok:false,queued:true,msg:'قالب پیامک هنوز شناخته نشده است'};
 if(!p.bank)return {ok:false,queued:true,msg:'بانک این پیامک شناسایی نشد؛ برای جلوگیری از ثبت اشتباه در صف بررسی قرار گرفت'};
 const a=resolve(p),d=dateOf(p),k=keyOf(p);
 if(S.bankSmsSeen.includes(k))return {ok:true,duplicate:true,msg:'پیامک قبلاً پردازش شده است'};
 if(!a)return {ok:false,queued:true,msg:'حساب این پیامک با اطمینان پیدا نشد؛ برای جلوگیری از ساخت حساب اشتباه در صف بررسی قرار گرفت'};
 // Internal transfer pair: Blue debit is held; Pasargad credit completes the pair.
 if(a&&kindOf(a)==='بلو'&&p.dir<0&&p.transaction&&isTransfer(p)){
  if(!remember(k))return {ok:true,duplicate:true,msg:'پیامک تکراری بود'};
  let sourceBalanceSynced=false;
  if(p.bal!==null){const delta=p.bal-abal(a);a.open=(a.open||0)+delta;a.syB=p.bal;a.syT=Date.now();sourceBalanceSynced=true}
  if(!S.bankTransfersPending.some(x=>x.source===a.id&&x.amount===p.am&&x.date===d))
   S.bankTransfersPending.push({id:'sms-'+Date.now(),source:a.id,amount:p.am,date:d,sourceBalanceSynced,text:p.rawText.slice(0,220)});
  save();render();return {ok:true,msg:'برداشت بلو به‌عنوان انتقال داخلی نگهداری شد تا واریز پاسارگاد تطبیق شود'};
 }
 if(a&&kindOf(a)==='پاسارگاد'&&p.dir>0&&p.transaction){
  const blue=ACCS().filter(x=>kindOf(x)==='بلو');
  const candidates=S.bankTransfersPending.filter(x=>blue.some(y=>y.id===x.source)&&x.amount===p.am&&Math.abs(Date.parse(x.date+'T12:00:00')-Date.parse(d+'T12:00:00'))<=3*86400000);
  if(candidates.length>1)return {ok:false,queued:true,msg:'چند برداشت مشابه بلو پیدا شد؛ برای جلوگیری از تطبیق اشتباه در صف بررسی قرار گرفت'};
  const pending=candidates.length===1?candidates[0]:null;
  const senderText=norm(p.sender||''),senderDigits=digits(p.sender||'');
  const bluOrigin=/blu|بلو|بلوبانک/.test(senderText)||/^(?:98|0)9999987641$/.test(senderDigits);
  const source=pending?ACCS().find(x=>x.id===pending.source):(bluOrigin&&blue.length===1?blue[0]:null);
  if(source&&(pending||bluOrigin)){
   if(!remember(k))return {ok:true,duplicate:true,msg:'پیامک تکراری بود'};
   TFS().push({id:Date.now(),f:source.id,t:a.id,a:p.am,d});
   if(pending&&pending.sourceBalanceSynced)source.open=(source.open||0)+p.am;
   if(p.bal!==null){const delta=p.bal-abal(a);a.open=(a.open||0)+delta;a.syB=p.bal;a.syT=Date.now()}
   if(pending)S.bankTransfersPending=S.bankTransfersPending.filter(x=>x.id!==pending.id);
   save();render();return {ok:true,msg:'انتقال بلو به پاسارگاد ثبت شد؛ از بلو کم و به پاسارگاد اضافه شد، بدون ثبت درآمد یا هزینه'};
  }
 }
 if(!p.transaction){
  if(!remember(k))return {ok:true,duplicate:true,msg:'موجودی تکراری بود'};
  if(p.bal!==null){const delta=p.bal-abal(a);a.open=(a.open||0)+delta;a.syB=p.bal;a.syT=Date.now()}
  save();render();return {ok:true,msg:'موجودی '+a.n+' خودکار همگام شد'};
 }
 if(p.dir>0)return addTx(p,a,d,'inc');
 // All withdrawals are automatically registered as expenses, including Post Bank.
 return addTx(p,a,d,'exp');
}

// Retry messages already waiting for review with the improved parser.
// Messages that remain ambiguous are kept in the review queue; no guessed account is created.
(function reprocessQueuedSms(){
 const pending=(S.smsq||[]).slice(),keep=[];
 for(const raw of pending){
  try{const result=run(raw);if(!result.ok)keep.push(raw)}
  catch(e){keep.push(raw);console.warn('Hesabino queued SMS retry',e)}
 }
 S.smsq=keep.slice(-50);
 if(pending.length)save();
})();

window.bankSmsReviewPreview=function(raw){
 const p=parse(String(raw||''));
 return {bank:p&&p.bank||'',amount:p&&p.transaction?p.am:0,direction:p&&p.dir>0?'inc':p&&p.dir<0?'exp':'',date:p?dateOf(p):D()};
};
window.reviewBankSms=function(index,accountId,amount,direction,date){
 const queue=S.smsq||[],raw=String(queue[index]||'').trim();
 if(!raw)return {ok:false,msg:'پیامک در صف پیدا نشد'};
 const account=ACCS().find(x=>String(x.id)===String(accountId));
 if(!account)return {ok:false,msg:'یک حساب مقصد انتخاب کنید'};
 const value=Math.round(Number(String(amount||'').replace(/[,،٬\s]/g,'')));
 if(!Number.isFinite(value)||value<=0)return {ok:false,msg:'مبلغ معتبر را به تومان وارد کنید'};
 if(direction!=='inc'&&direction!=='exp')return {ok:false,msg:'نوع تراکنش را انتخاب کنید'};
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||'')))return {ok:false,msg:'تاریخ معتبر انتخاب کنید'};
 const p=parse(raw)||{bank:kindOf(account),sender:senderOf(raw),l4:'',am:value,dir:direction==='inc'?1:-1,bal:null,dt:null,transaction:true,rawText:raw};
 p.rawText=raw;p.am=value;p.dir=direction==='inc'?1:-1;p.transaction=true;
 const key=keyOf(p);
 if(S.bankSmsSeen.includes(key)||S.tx.some(x=>x.smsKey===key)){
  queue.splice(index,1);S.smsq=queue;save();render();
  return {ok:true,duplicate:true,msg:'این پیامک قبلاً ثبت شده بود؛ از صف بررسی برداشته شد'};
 }
 if(!remember(key))return {ok:false,msg:'پیامک تکراری است'};
 const kind=direction==='inc'?'inc':'exp';
 const tx=T(kind,(kind==='inc'?'واریز پیامکی · ':'برداشت پیامکی · ')+account.n,value,String(date));
 tx.acc=account.id;tx.sms=1;tx.smsKey=key;S.tx.push(tx);
 queue.splice(index,1);S.smsq=queue;save();render();
 if(window.hesTxnNotify)window.hesTxnNotify({dir:kind==='inc'?1:-1,amount:value,bank:account.bank||account.n});
 return {ok:true,msg:'تراکنش با موفقیت در '+account.n+' ثبت شد'};
};
window.discardBankSms=function(index){
 const queue=S.smsq||[];if(index<0||index>=queue.length)return {ok:false,msg:'پیامک پیدا نشد'};
 queue.splice(index,1);S.smsq=queue;save();render();return {ok:true,msg:'پیامک نامعتبر حذف شد'};
};
window.parseBankSms=parse;
window.applySms=run;
function hesQueueAlert(){try{S.smsAlertAt=Date.now();save();if(typeof render==='function')render()}catch(e){console.warn('Hesabino in-app alert',e)}try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ctx=window.__hesQueueAudio||(window.__hesQueueAudio=new AC());const play=()=>{[740,980].forEach((hz,i)=>{const at=ctx.currentTime+i*.16,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(hz,at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.045,at+.025);g.gain.exponentialRampToValueAtTime(.0001,at+.13);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.14)})};if(ctx.state==='suspended')ctx.resume().then(play).catch(()=>{});else play()}catch(e){console.warn('Hesabino alert sound',e)}}
window.hesSms=function(body,sender,id){
 const full=(sender?'شناسه فرستنده: '+sender+'\n':'')+String(body||'');
 try{
  const result=run(full);
  if(!result.ok){
   S.smsq=S.smsq||[];
   const added=!S.smsq.some(x=>norm(x)===norm(full));
   if(added)S.smsq.push(full);
   S.smsq=S.smsq.slice(-50);save();
   if(added)hesQueueAlert();
  }
  toast(result.msg||'پیامک دریافت شد');
 }catch(e){
  S.smsq=S.smsq||[];const added=!S.smsq.some(x=>norm(x)===norm(full));if(added)S.smsq.push(full);S.smsq=S.smsq.slice(-50);save();if(added)hesQueueAlert();
  toast('پیامک ذخیره شد؛ خطای پردازش: '+(e.message||'نامشخص'));
 }
 const M=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SmsSync;
 if(id&&M&&M.acknowledge)M.acknowledge({ids:[id]}).catch(()=>{});
};
let listenerReady=false,permissionAsked=false;
async function smsInit(){
 const M=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SmsSync;if(!M)return;
 try{
  if(!listenerReady){await M.addListener('smsReceived',e=>window.hesSms(e.body,e.sender,e.id));listenerReady=true}
  let p=await M.checkPermissions();
  if(p.sms!=='granted'&&!permissionAsked){permissionAsked=true;p=await M.requestPermissions()}
  if(p.sms!=='granted')return;
  const r=await M.getPending();
  (r.messages||[]).forEach(m=>window.hesSms(m.body,m.sender,m.id));
 }catch(e){console.warn('Hesabino SMS init',e)}
}
setTimeout(smsInit,1200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)smsInit()});

window.hesBluNotification=function(body,packageName,id){
 const full='شناسه فرستنده: '+String(packageName||'com.blu.bank')+'\n'+String(body||'');
 try{
  const result=run(full);
  if(!result.ok){S.smsq=S.smsq||[];const added=!S.smsq.some(x=>norm(x)===norm(full));if(added)S.smsq.push(full);S.smsq=S.smsq.slice(-50);save();if(added)hesQueueAlert()}
  toast(result.msg||'اعلان بلو دریافت شد');
 }catch(e){S.smsq=S.smsq||[];const added=!S.smsq.some(x=>norm(x)===norm(full));if(added)S.smsq.push(full);S.smsq=S.smsq.slice(-50);save();if(added)hesQueueAlert();toast('اعلان بلو برای بررسی ذخیره شد')}
 const M=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.BluNotifications;
 if(id&&M&&M.acknowledge)M.acknowledge({ids:[id]}).catch(()=>{});
};
let bluListenerReady=false;
async function bluNotificationInit(){
 const M=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.BluNotifications;if(!M)return;
 try{
  if(!bluListenerReady){await M.addListener('bluNotification',e=>window.hesBluNotification(e.body,e.packageName,e.id));bluListenerReady=true}
  const p=await M.checkAccess();if(!p.enabled)return;
  const r=await M.getPending();(r.messages||[]).forEach(m=>window.hesBluNotification(m.body,m.packageName,m.id));
 }catch(e){console.warn('Hesabino Blu notification init',e)}
}
setTimeout(bluNotificationInit,1700);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)bluNotificationInit()});
document.addEventListener('change',e=>{
 const u=e.target.closest('[data-offline-unit]'),w=e.target.closest('[data-offline-withdraw]');
 if(!u&&!w)return;const id=(u||w).getAttribute(u?'data-offline-unit':'data-offline-withdraw');
 S.bankProfiles[id]=S.bankProfiles[id]||{};if(u)S.bankProfiles[id].unit=u.value;if(w)S.bankProfiles[id].withdrawals=w.value;save();
});
})();