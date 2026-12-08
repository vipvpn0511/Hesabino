/* Hesabino v31 - offline bank rules and safe internal-transfer matching.
   Existing localStorage records remain compatible; settings are additive. */
(function(){
'use strict';
if(window.__hesOfflineBankV31)return;
window.__hesOfflineBankV31=true;
S.bankProfiles=S.bankProfiles||{};
S.bankTransfersPending=S.bankTransfersPending||[];
S.bankSmsSeen=S.bankSmsSeen||[];

const norm=v=>String(v||'').replace(/ي/g,'ی').replace(/ك/g,'ک').toLowerCase();
function bankKind(value){
 const v=norm(value);
 if(/پاسارگاد/.test(v))return 'pasargad';
 if(/پست\s*بانک|پستبانک/.test(v))return 'post';
 if(/بلو|blu/i.test(v))return 'blue';
 return '';
}
function kindOfAccount(a){return bankKind((a&&a.bank||'')+' '+(a&&a.n||''))}
function defaultProfile(kind){
 if(kind==='pasargad')return {unit:'rial',withdrawals:'ignore'};
 if(kind==='post')return {unit:'rial',withdrawals:'expense'};
 if(kind==='blue')return {unit:'global',withdrawals:'global'};
 return {unit:'global',withdrawals:'global'};
}
function profile(a,kind){
 const k=a?String(a.id):'';
 const saved=k&&S.bankProfiles[k]||{};
 return Object.assign({},defaultProfile(kind||kindOfAccount(a)),saved);
}
function resolveAccount(p,forced){
 const A=ACCS();
 if(forced)return forced;
 let a=A.find(x=>p.sender&&x.smsSender&&norm(x.smsSender)===norm(p.sender));
 if(!a)a=A.find(x=>x.no&&((p.l4&&String(x.no).slice(-4)===String(p.l4).slice(-4))||(p.acc&&p.acc.indexOf(String(x.no).slice(-4))>=0)));
 const transferOut=p.dir<0&&internalTransferText(p._rawText||'');
 if(!a&&!transferOut){const k=p._bankKind||bankKind(p.bank);if(k){const matches=A.filter(x=>kindOfAccount(x)===k);if(matches.length===1)a=matches[0]}}
 if(!a&&A.length===1)a=A[0];
 return a||null;
}
let activeAccount=null,suppressAmount=false;
const parse0=window.parseBankSms;
window.parseBankSms=function(txt){
 const kind=kindOfAccount(activeAccount)||bankKind(txt);
 const pr=profile(activeAccount,kind);
 const previous=S.smsU;
 if(pr.unit==='rial')S.smsU='rial';
 else if(pr.unit==='toman')S.smsU='toman';
 try{
  const p=parse0(txt);
  if(!p)return p;
  p._bankKind=kind;
  p._rawText=String(txt||'');
  const explicit=/(?:مبلغ(?:\s*تراکنش)?|amount)\s*[:：]?\s*([\d,]+)/i.exec(String(txt||''));
  if(explicit){const n=Number(explicit[1].replace(/,/g,''));if(Number.isFinite(n))p.am=/تومان/.test(String(txt))||S.smsU==='toman'?n:Math.round(n/10)}
  if(suppressAmount)p.am=0;
  return p;
 }finally{S.smsU=previous}
};
const apply0=window.applySms;
function smsDate(p){
 try{
  if(!p.dt)return D();
  const c=jp(D());let y=p.dt.y||c[0];if(!p.dt.y&&p.dt.m>c[1]+1)y--;
  const g=j2g(y,p.dt.m,p.dt.d);
  return g[0]+'-'+String(g[1]).padStart(2,'0')+'-'+String(g[2]).padStart(2,'0');
 }catch(_){return D()}
}
function seenKey(a,t){return String(a&&a.id||'')+'|'+norm(t).replace(/\s+/g,' ').trim()}
function remember(key){
 if(S.bankSmsSeen.includes(key))return false;
 S.bankSmsSeen.push(key);S.bankSmsSeen=S.bankSmsSeen.slice(-300);return true;
}
function internalTransferText(t){return /(انتقال|پایا|ساتنا|کارت\s*به\s*کارت|حواله)/.test(norm(t))}
function callBase(t,a,zeroAmount,withdrawalsExpense){
 const oldS=S.smsW;
 activeAccount=a||null;suppressAmount=!!zeroAmount;
 if(withdrawalsExpense)S.smsW=true;
 try{return apply0(t,a||undefined)}
 finally{S.smsW=oldS;activeAccount=null;suppressAmount=false}
}
window.applySms=function(t,forced){
 activeAccount=forced||null;
 const initial=window.parseBankSms(t);
 activeAccount=null;
 if(!initial)return apply0(t,forced);
 const a=resolveAccount(initial,forced);
 const kind=kindOfAccount(a)||initial._bankKind||bankKind(t);
 const pr=profile(a,kind);
 const d=smsDate(initial),key=seenKey(a,t);
 // Blue-to-Pasargad transfers are not income/expense. Hold the debit until
 // the matching Pasargad credit arrives, then create a true account transfer.
 if(a&&kind==='blue'&&initial.dir<0&&initial.am>0&&internalTransferText(t)){
  if(!remember(key))return {ok:true,msg:'این پیامک انتقال قبلاً بررسی شده است'};
  const r=callBase(t,a,true,false);
  if(!r.ok)return r;
  const duplicate=S.bankTransfersPending.some(x=>x.source===a.id&&x.amount===initial.am&&x.date===d);
  if(!duplicate)S.bankTransfersPending.push({id:'sms-'+Date.now(),source:a.id,amount:initial.am,date:d,text:String(t).slice(0,240)});
  save();render();
  return {ok:true,msg:'برداشت بلو به‌عنوان انتقال داخلیِ در انتظار تطبیق ثبت شد؛ تا دریافت پیامک پاسارگاد درآمد یا هزینه محسوب نمی‌شود.',acc:a};
 }
 if(a&&kind==='pasargad'&&initial.dir>0&&initial.am>0&&internalTransferText(t)){
  const target=a;
  const sourceCandidates=ACCS().filter(x=>kindOfAccount(x)==='blue');
  const pending=S.bankTransfersPending.find(x=>sourceCandidates.some(y=>String(y.id)===String(x.source))&&x.amount===initial.am&&Math.abs(Date.parse(x.date+'T12:00:00')-Date.parse(d+'T12:00:00'))<=3*86400000);
  if(pending){
   if(!remember(key))return {ok:true,msg:'این پیامک انتقال قبلاً بررسی شده است'};
   const r=callBase(t,a,true,false);
   if(!r.ok)return r;
   const source=ACCS().find(x=>String(x.id)===String(pending.source));
   if(source){
    TFS().push({id:Date.now(),f:source.id,t:target.id,a:initial.am,d});
    // SMS balances already include the completed transfer; rebase opening balances
    // so the newly added transfer is not counted a second time.
    source.open=(source.open||0)+initial.am;
    target.open=(target.open||0)-initial.am;
    S.bankTransfersPending=S.bankTransfersPending.filter(x=>x.id!==pending.id);
    save();render();
    return {ok:true,msg:'انتقال داخلی بلو به پاسارگاد با موفقیت تطبیق داده شد؛ درآمد و هزینه‌ی کاذب ثبت نشد.',acc:a};
   }
  }
 }
 const isPostWithdrawal=a&&kind==='post'&&initial.dir<0;
 const forceExpense=isPostWithdrawal&&(pr.withdrawals==='expense'||(pr.withdrawals==='global'&&!!S.smsW));
 const result=callBase(t,forced||a,false,forceExpense);
 if(result&&result.ok&&isPostWithdrawal&&forceExpense){
  result.msg=(result.msg||'')+' | برداشت پست‌بانک طبق تنظیم حسابینو به‌عنوان هزینه ثبت شد.';
 }
 return result;
};

// Add account-level currency and withdrawal rules to the bank accounts screen.
const bankSheet0=bankSheet;
bankSheet=function(){
 bankSheet0();
 const sh=document.getElementById('sh');if(!sh)return;
 const rows=ACCS().map(a=>{
  const k=kindOfAccount(a),p=profile(a,k);
  return '<div class="item g" style="display:block;margin-top:8px"><b>'+esc(a.n)+'</b><small style="display:block;color:var(--mu);margin:3px 0 8px">'+esc(a.bank||'بانک مشخص نشده')+'</small><div class="row" style="gap:8px"><label style="flex:1;font-size:12px">واحد پیامک<select class="f" style="margin:5px 0 0" data-offline-unit="'+esc(a.id)+'"><option value="global" '+(p.unit==='global'?'selected':'')+'>طبق تنظیم عمومی</option><option value="rial" '+(p.unit==='rial'?'selected':'')+'>ریال (تقسیم بر ۱۰)</option><option value="toman" '+(p.unit==='toman'?'selected':'')+'>تومان</option></select></label><label style="flex:1;font-size:12px">برداشت پیامکی<select class="f" style="margin:5px 0 0" data-offline-withdraw="'+esc(a.id)+'"><option value="global" '+(p.withdrawals==='global'?'selected':'')+'>طبق تنظیم عمومی</option><option value="expense" '+(p.withdrawals==='expense'?'selected':'')+'>ثبت هزینه</option><option value="ignore" '+(p.withdrawals==='ignore'?'selected':'')+'>فقط اصلاح موجودی</option></select></label></div></div>';
 }).join('');
 const pending=S.bankTransfersPending;
 const pendingHtml=pending.length?'<div class="item g" style="display:block;margin-top:10px"><b>انتقال‌های بلو در انتظار تطبیق</b>'+pending.map(x=>{const a=ACCS().find(z=>String(z.id)===String(x.source));return '<div style="padding:8px 0;border-top:1px solid var(--gl);margin-top:8px"><b>'+fa(x.amount)+' تومان</b><small style="display:block;color:var(--mu)">'+esc(a?a.n:'حساب حذف‌شده')+' · '+esc(x.date)+'</small><div class="row" style="gap:6px;margin-top:7px"><button class="btn s" data-v="offline-transfer-expense" data-id="'+esc(x.id)+'">ثبت به‌عنوان هزینه</button><button class="btn s" style="background:var(--mu)" data-v="offline-transfer-dismiss" data-id="'+esc(x.id)+'">نادیده گرفتن</button></div></div>'}).join('')+'</div>':'';
 sh.insertAdjacentHTML('beforeend','<div class="item g" style="display:block;margin-top:12px"><b>⚙️ تنظیمات بانکی آفلاین</b><p class="empty" style="padding:5px 0;font-size:12px">واحد و رفتار برداشت برای هر حساب جدا ذخیره می‌شود. پاسارگاد و پست‌بانک به‌صورت پیش‌فرض ریال هستند؛ برداشت پست‌بانک هزینه‌ی مغازه ثبت می‌شود.</p>'+ (rows||'<small>ابتدا حساب بانکی اضافه کنید.</small>')+'</div>'+pendingHtml);
};
document.addEventListener('change',e=>{
 const u=e.target.closest('[data-offline-unit]'),w=e.target.closest('[data-offline-withdraw]');
 if(!u&&!w)return;
 const id=(u||w).getAttribute(u?'data-offline-unit':'data-offline-withdraw');
 S.bankProfiles[id]=S.bankProfiles[id]||{};
 if(u)S.bankProfiles[id].unit=u.value;
 if(w)S.bankProfiles[id].withdrawals=w.value;
 save();toast('تنظیم بانکی ذخیره شد');
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v="offline-transfer-expense"],[data-v="offline-transfer-dismiss"]');if(!b)return;
 const x=S.bankTransfersPending.find(z=>z.id===b.dataset.id);if(!x)return;
 if(b.dataset.v==='offline-transfer-expense'){
  const a=ACCS().find(z=>String(z.id)===String(x.source));
  const tx=T('exp','برداشت بلو (انتقال تأییدنشده)',x.amount,x.date);if(a)tx.acc=a.id;tx.sms=1;S.tx.push(tx);
 }
 S.bankTransfersPending=S.bankTransfersPending.filter(z=>z.id!==x.id);
 save();render();bankSheet();
});
})();