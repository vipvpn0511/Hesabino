/* Hesabino VPN ledger isolation and provider separation. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function')return;
S.vc=S.vc||[];S.vp=S.vp||[];S.vs=S.vs||[];S.vx=S.vx||[];
function isLegacyTelegramVpnRenewal(x){return !!(x&&x.telegram&&/(?:اشتراک|تمدید).*(?:با\s*موفقیت|موفقیت)|با\s*موفقیت.*(?:تمدید|ساخته)/i.test(String(x.t||'')));}
// Remove old mirrored VPN entries from the bank ledger; keep all independent VPN records.
const before=S.tx.length;
S.tx=S.tx.filter(function(x){
 const title=String(x.t||'');
 return !!x.telegramCloudId || !/^فروش VPN:|^باقی‌مانده VPN:|^هزینه VPN:/.test(title);
});
if(S.tx.length!==before)save();
function serviceLabel(v){
 return v==='tunnelino'?'تونلینو':v==='saronet'?'سارونت':'سایر';
}
function serviceOptions(selected){
 return '<select class="f" id="vsvc" aria-label="سرویس VPN">'+
 '<option value="tunnelino" '+(selected==='tunnelino'?'selected':'')+'>تونلینو</option>'+
 '<option value="saronet" '+(selected==='saronet'?'selected':'')+'>سارونت</option>'+
 '<option value="other" '+(selected==='other'?'selected':'')+'>سایر</option></select>';
}
function attachServiceSelector(kind,selected){
 const sh=document.querySelector('#sh');if(!sh)return;
 if(sh.querySelector('#vsvc'))return;
 const first=sh.querySelector('#v1');
 if(!first)return;
 const wrap=document.createElement('div');
 wrap.innerHTML=serviceOptions(selected||'tunnelino');
 first.parentNode.insertBefore(wrap.firstChild,first);
 if(kind==='plan'){
  const price=sh.querySelector('#v3');
  if(price&&!price.value)price.value='200000';
 }
}
function refresh(){
 save();
 if(typeof render==='function')render();
 if(typeof vpn==='function')vpn();
 if(typeof toast==='function')toast('در پنل مستقل VPN ذخیره شد');
}
function dateValue(){return typeof jv==='function'?jv():null;}
function findById(list,id){return list.find(function(x){return String(x.id)===String(id);});}
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-v]');
 if(!b)return;
 const action=b.dataset.v;
 const type=b.dataset.t;
 const id=Number(b.dataset.i||0);
 if(action==='newp'||(action==='ed'&&type==='vp')){
  setTimeout(function(){const x=action==='ed'?findById(S.vp,id):null;attachServiceSelector('plan',x&&x.service||'tunnelino');},0);
  return;
 }
 if(action==='newx'||(action==='ed'&&type==='vx')){
  setTimeout(function(){const x=action==='ed'?findById(S.vx,id):null;attachServiceSelector('expense',x&&x.service||'other');},0);
  return;
 }
 if(action==='sp'){
  e.preventDefault();e.stopImmediatePropagation();
  const name=document.querySelector('#v1')?.value.trim()||'';
  const months=Number((document.querySelector('#v2')?.value||'').replace(/[^\d]/g,''))||0;
  const sale=Number((document.querySelector('#v3')?.value||'').replace(/[^\d]/g,''))||0;
  const cost=Number((document.querySelector('#v4')?.value||'').replace(/[^\d]/g,''))||0;
  const service=document.querySelector('#vsvc')?.value||'tunnelino';
  if(!name||!months||!sale){if(typeof toast==='function')toast('نام پلن، مدت و قیمت فروش را کامل کنید');return;}
  const old=findById(S.vp,id);
  if(old)Object.assign(old,{n:name,mo:months,s:sale,c:cost,service:service});
  else S.vp.push({id:Date.now(),n:name,mo:months,s:sale,c:cost,service:service});
  window.__hesVpnTab='plan';refresh();return;
 }
 if(action==='sx'){
  e.preventDefault();e.stopImmediatePropagation();
  const title=document.querySelector('#v1')?.value.trim()||'';
  const amount=Number((document.querySelector('#v2')?.value||'').replace(/[^\d]/g,''))||0;
  const date=dateValue(),service=document.querySelector('#vsvc')?.value||'other';
  if(!title||!amount||!date){if(typeof toast==='function')toast('عنوان، مبلغ و تاریخ هزینه را کامل کنید');return;}
  const old=findById(S.vx,id);
  if(old)Object.assign(old,{t:title,a:amount,d:date,service:service});
  else S.vx.push({id:Date.now(),t:title,a:amount,d:date,service:service});
  refresh();return;
 }
 if(action==='ss'){
  e.preventDefault();e.stopImmediatePropagation();
  const customer=findById(S.vc,document.querySelector('#vci')?.value);
  const plan=findById(S.vp,document.querySelector('#vpi')?.value);
  const date=dateValue();
  const paidInput=Number((document.querySelector('#v2')?.value||'').replace(/[^\d]/g,''))||0;
  if(!customer||!plan||!date){if(typeof toast==='function')toast('مشتری، پلن و تاریخ را بررسی کنید');return;}
  const paid=Math.min(paidInput,plan.s);
  const old=findById(S.vs,id);
  const sale={id:old?old.id:Date.now(),ci:customer.id,cn:customer.n,pi:plan.id,pn:plan.n,service:plan.service||'other',sale:plan.s,cost:plan.c||0,d:date,e:endOf(date,plan.mo),paid:paid};
  if(old)Object.assign(old,sale);else S.vs.push(sale);
  refresh();return;
 }
 if(action==='recv'){
  e.preventDefault();e.stopImmediatePropagation();
  const sale=findById(S.vs,id);if(sale){sale.paid=sale.sale;sale.receivedAt=typeof D==='function'?D():sale.d;refresh();}return;
 }
 if(action==='del'&&(type==='vs'||type==='vx'||type==='vp'||type==='vc')){
  e.preventDefault();e.stopImmediatePropagation();
  if(type==='vs')S.vs=S.vs.filter(function(x){return String(x.id)!==String(id);});
  if(type==='vx')S.vx=S.vx.filter(function(x){return String(x.id)!==String(id);});
  if(type==='vp')S.vp=S.vp.filter(function(x){return String(x.id)!==String(id);});
  if(type==='vc')S.vc=S.vc.filter(function(x){return String(x.id)!==String(id);});
  refresh();return;
 }
 if(action==='open'){
  setTimeout(function(){
   const sh=document.querySelector('#sh');if(!sh||sh.querySelector('[data-vpn-service-report]'))return;
   const today=typeof mk==='function'?mk(D()):'';
   const report=['tunnelino','saronet','other'].map(function(key){
    const sales=S.vs.filter(function(x){return (!today||mk(x.d)===today)&&(x.service||'other')===key;});
    const revenue=sales.reduce(function(n,x){return n+(Number(x.sale)||0);},0);
    const purchase=sales.reduce(function(n,x){return n+(Number(x.cost)||0);},0);
    const extra=S.vx.filter(function(x){return !isLegacyTelegramVpnRenewal(x)&&(!today||mk(x.d)===today)&&(x.service||'other')===key;}).reduce(function(n,x){return n+(Number(x.a)||0);},0);
    return '<div class="item g" style="display:block"><div class="row"><b>'+serviceLabel(key)+'</b><b style="color:var(--gr)">'+(revenue-purchase-extra).toLocaleString('fa-IR')+' تومان سود</b></div><small style="color:var(--mu)">فروش '+revenue.toLocaleString('fa-IR')+' · خرید '+purchase.toLocaleString('fa-IR')+' · هزینه جانبی '+extra.toLocaleString('fa-IR')+' تومان</small></div>';
   }).join('');
   const box=document.createElement('section');box.setAttribute('data-vpn-service-report','1');
   box.innerHTML='<h3 style="margin:14px 0 8px">گزارش جداگانه سرویس‌ها · این ماه</h3>'+report;
   sh.appendChild(box);
  },0);
 }
},true);
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-v="open"]');if(!b)return;
 setTimeout(function(){
  const sh=document.querySelector('#sh');if(!sh||sh.querySelector('[data-vpn-service-report]'))return;
  const month=typeof mk==='function'?mk(D()):'';
  const box=document.createElement('section');box.setAttribute('data-vpn-service-report','1');
  box.innerHTML='<h3 style="margin:14px 0 8px">گزارش جداگانه سرویس‌ها · این ماه</h3>'+['tunnelino','saronet','other'].map(function(key){
   const sales=S.vs.filter(function(x){return (!month||mk(x.d)===month)&&(x.service||'other')===key;});
   const revenue=sales.reduce(function(n,x){return n+(Number(x.sale)||0);},0);
   const purchase=sales.reduce(function(n,x){return n+(Number(x.cost)||0);},0);
   const extra=S.vx.filter(function(x){return !isLegacyTelegramVpnRenewal(x)&&(!month||mk(x.d)===month)&&(x.service||'other')===key;}).reduce(function(n,x){return n+(Number(x.a)||0);},0);
   return '<div class="item g" style="display:block"><div class="row"><b>'+serviceLabel(key)+'</b><b style="color:var(--gr)">'+(revenue-purchase-extra).toLocaleString('fa-IR')+' تومان سود</b></div><small style="color:var(--mu)">فروش '+revenue.toLocaleString('fa-IR')+' · خرید '+purchase.toLocaleString('fa-IR')+' · هزینه جانبی '+extra.toLocaleString('fa-IR')+' تومان</small></div>';
  }).join('');
  sh.appendChild(box);
 },0);
},false);
})();