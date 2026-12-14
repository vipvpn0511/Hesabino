/* Hesabino Premium Transactions — local-first, backward compatible. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function'||typeof open!=='function')return;
const $=q=>document.querySelector(q);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const today=()=>typeof D==='function'?D():new Date().toISOString().slice(0,10);
const accountName=id=>{try{const a=(typeof ACCS==='function'?ACCS():S.ba||[]).find(x=>String(x.id)===String(id));return a?(a.n||a.bank||'حساب'): 'حساب نامشخص'}catch(_){return 'حساب'}};
let range='month',sort='new',query='',isOpen=false;
function dateLabel(d){try{return typeof jf==='function'?jf(d,{weekday:'short',day:'numeric',month:'long',year:'numeric'}):d}catch(_){return d||'—'}}
function timeLabel(x){
 const raw=x.at||x.timestamp||x.createdAt;
 if(!raw)return 'ساعت دقیق برای این رکورد ثبت نشده';
 const d=new Date(raw);
 if(Number.isNaN(d.getTime()))return 'ساعت ثبت نامعتبر';
 return d.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
}
function inRange(x){
 const d=String(x.d||'');if(!d)return false;
 const now=today();
 if(range==='all')return true;
 if(range==='day')return d===now;
 if(range==='week')return d>= (typeof D==='function'?D(-6):now)&&d<=now;
 if(range==='month')return typeof mk==='function'?mk(d)===mk(now):d.slice(0,7)===now.slice(0,7);
 if(range==='year'){
  try{return jp(d)[0]===jp(now)[0]}catch(_){return d.slice(0,4)===now.slice(0,4)}
 }
 return true;
}
function matches(x){
 if(!query)return true;
 const q=query.toLocaleLowerCase();
 return [x.t,x.cat,x.a,accountName(x.acc),dateLabel(x.d)].join(' ').toLocaleLowerCase().includes(q);
}
function sorted(list){
 return list.slice().sort((a,b)=>{
  const da=new Date(a.at||a.timestamp||a.createdAt||((a.d||'')+'T00:00:00')).getTime()||0;
  const db=new Date(b.at||b.timestamp||b.createdAt||((b.d||'')+'T00:00:00')).getTime()||0;
  return sort==='old'?da-db:db-da;
 });
}
function txCard(x){
 const kind=x.k==='inc'?'inc':'exp',color=kind==='inc'?'var(--gr)':'var(--rd)';
 const cat=x.cat|| (kind==='inc'?'درآمد':'سایر هزینه‌ها');
 return '<article class="ptx-row"><div class="ptx-row-main"><span class="ptx-dot" style="background:'+color+'"></span><b>'+esc(x.t||'بدون عنوان')+'</b><strong style="color:'+color+'">'+(kind==='inc'?'+':'−')+money(x.a)+' <small>تومان</small></strong></div>'+
 '<div class="ptx-row-meta"><span>'+esc(cat)+' · '+esc(dateLabel(x.d))+'</span><span>'+esc(timeLabel(x))+'</span></div>'+
 '<div class="ptx-row-foot"><small>حساب: '+esc(accountName(x.acc))+'</small><div class="ptx-row-actions"><button type="button" data-ptx="edit" data-id="'+esc(x.id)+'">ویرایش</button><button type="button" class="danger" data-ptx="delete" data-id="'+esc(x.id)+'">حذف</button></div></div></article>';
}
function transfers(){
 const list=typeof TFS==='function'?TFS():(Array.isArray(S.tf)?S.tf:[]);
 return sorted(list.filter(x=>inRange(x))).map(x=>{
  const d=x.d||'',amt=money(x.a);
  return '<div class="ptx-transfer"><b>انتقال بین حساب‌ها</b><span>'+esc(accountName(x.f))+' ← '+esc(accountName(x.t))+'</span><strong>'+amt+' تومان</strong><small>'+esc(dateLabel(d))+' · '+(x.at?esc(timeLabel(x)):'زمان ثبت نشده')+'</small></div>';
 }).join('');
}
function render(){
 const all=(Array.isArray(S.tx)?S.tx:[]).filter(x=>(x.k==='inc'||x.k==='exp')&&inRange(x)&&matches(x));
 const inc=sorted(all.filter(x=>x.k==='inc')),exp=sorted(all.filter(x=>x.k==='exp'));
 const totalI=inc.reduce((n,x)=>n+(Number(x.a)||0),0),totalE=exp.reduce((n,x)=>n+(Number(x.a)||0),0);
 const rangeOptions=[['day','امروز'],['week','۷ روز اخیر'],['month','این ماه'],['year','امسال'],['all','همه']];
 const opts=rangeOptions.map(x=>'<option value="'+x[0]+'"'+(range===x[0]?' selected':'')+'>'+x[1]+'</option>').join('');
 const rows=(list,type)=>list.length?list.map(txCard).join(''):'<div class="ptx-empty">تراکنشی در این بازه ثبت نشده است.</div>';
 const transferRows=transfers();
 const app=document.getElementById('app');if(!app)return;
 app.innerHTML='<section class="ptx-page">'+
 '<div class="ptx-top"><div><h2>تراکنش‌ها</h2><p>دفتر واقعی درآمد و هزینه · تومان</p></div><button type="button" class="ptx-back" data-ptx="home">بازگشت به خانه</button></div>'+
 '<div class="ptx-controls"><select id="ptx-range" aria-label="بازه زمانی">'+opts+'</select><select id="ptx-sort" aria-label="مرتب‌سازی"><option value="new"'+(sort==='new'?' selected':'')+'>جدیدترین اول</option><option value="old"'+(sort==='old'?' selected':'')+'>قدیمی‌ترین اول</option></select><input id="ptx-search" type="search" value="'+esc(query)+'" placeholder="جستجو در عنوان، دسته یا مبلغ" aria-label="جستجوی تراکنش"></div>'+
 '<div class="ptx-actions-main"><button type="button" data-ptx="add-inc">＋ ثبت درآمد</button><button type="button" data-ptx="add-exp">－ ثبت هزینه</button></div>'+
 '<div class="ptx-columns"><section class="ptx-column"><header><div><b>درآمدها</b><small>'+inc.length.toLocaleString('fa-IR')+' مورد</small></div><strong>'+money(totalI)+' <small>تومان</small></strong></header>'+rows(inc,'inc')+'</section>'+
 '<section class="ptx-column"><header><div><b>هزینه‌ها</b><small>'+exp.length.toLocaleString('fa-IR')+' مورد</small></div><strong>'+money(totalE)+' <small>تومان</small></strong></header>'+rows(exp,'exp')+'</section></div>'+
 '<div class="ptx-summary"><div><small>جمع درآمد</small><b class="positive">'+money(totalI)+' تومان</b></div><div><small>جمع هزینه</small><b class="negative">'+money(totalE)+' تومان</b></div><div><small>مانده این بازه</small><b class="'+(totalI-totalE>=0?'positive':'negative')+'">'+money(totalI-totalE)+' تومان</b></div></div>'+
 '<section class="ptx-transfer-section"><h3>انتقال‌های بین حساب‌ها</h3>'+(transferRows||'<p class="ptx-empty">انتقالی در این بازه ثبت نشده است.</p>')+'<small>انتقال بین حساب‌های خودت درآمد یا هزینه محسوب نمی‌شود و در جمع بالا دوباره‌شماری نشده است.</small></section>'+
 '<p class="ptx-footnote">برای تراکنش‌های قدیمی که زمان دقیق در اطلاعات قبلی ذخیره نشده، ساعت ساختگی نمایش داده نمی‌شود. ساعت جدید از زمان واردشده در فرم ثبت خوانده می‌شود.</p></section>';
}
function home(){isOpen=false;document.querySelector('.app')?.classList.remove('ptx-ledger-mode');document.querySelectorAll('nav button').forEach(x=>x.classList.remove('on'));const h=document.querySelector('nav [data-a="home"]');if(h)h.classList.add('on');if(typeof render==='function')render()}
function openPage(){isOpen=true;document.querySelector('.app')?.classList.add('ptx-ledger-mode');document.querySelectorAll('nav button').forEach(x=>x.classList.remove('on'));const h=document.querySelector('nav [data-v="ptx"]');if(h)h.classList.add('on');range='month';sort='new';query='';render()}
document.addEventListener('click',function(e){
 const homeButton=e.target.closest('nav [data-a="home"]');if(homeButton){isOpen=false;document.querySelectorAll('nav button').forEach(x=>x.classList.remove('on'));homeButton.classList.add('on');return}
 const b=e.target.closest('[data-v="ptx"]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();openPage();
},true);
document.addEventListener('click',function(e){
 const b=e.target.closest('[data-ptx]');if(!b)return;
 const action=b.dataset.ptx,id=b.dataset.id;
 if(action==='home'){e.preventDefault();home();return}
 if(action==='add-inc'||action==='add-exp'){e.preventDefault();const q=document.createElement('button');q.type='button';q.hidden=true;q.dataset.a='add';q.dataset.k=action==='add-inc'?'inc':'exp';document.body.appendChild(q);q.click();q.remove();return}
 if(action==='edit'){e.preventDefault();const q=document.createElement('button');q.type='button';q.hidden=true;q.dataset.a='edit';q.dataset.i=id;document.body.appendChild(q);q.click();q.remove();return}
 if(action==='delete'){
  e.preventDefault();if(!confirm('این تراکنش برای همیشه حذف شود؟'))return;
  const before=(S.tx||[]).length;S.tx=S.tx.filter(x=>String(x.id)!==String(id));
  if(S.tx.length===before)return;
  if(save()===false){toast('ذخیره حذف ناموفق بود؛ اطلاعات قبلی بازیابی شد');render();return}
  toast('تراکنش حذف شد');render();return;
 }
},true);
document.addEventListener('click',function(e){const b=e.target.closest('[data-a="save"]');if(!b||!isOpen)return;setTimeout(()=>{const sh=document.getElementById('sh');if(isOpen&&sh&&!sh.classList.contains('o'))render()},80)},true);
document.addEventListener('change',function(e){
 if(e.target&&e.target.id==='ptx-range'){range=e.target.value;render()}
 if(e.target&&e.target.id==='ptx-sort'){sort=e.target.value;render()}
});
document.addEventListener('input',function(e){
 if(e.target&&e.target.id==='ptx-search'){query=e.target.value;const pos=e.target.selectionStart;render();const n=$('#ptx-search');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}}}
});
const style=document.createElement('style');
style.textContent='.ptx-page{padding:12px 12px 100px;max-width:980px;margin:0 auto;color:var(--tx)}.ptx-top,.ptx-top>div,.ptx-column>header,.ptx-card-head,.ptx-meta,.ptx-summary>div{display:flex;align-items:center;justify-content:space-between;gap:8px}.ptx-top h2{margin:4px 0;font-size:21px}.ptx-top p,.ptx-column header small,.ptx-summary small{margin:0;color:var(--mu);font-size:11px}.ptx-back{border:1px solid var(--gl);border-radius:12px;padding:9px 12px;background:var(--g);color:var(--tx)}.ptx-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0}.ptx-controls input{grid-column:1/-1}.ptx-controls select,.ptx-controls input{min-width:0;width:100%;padding:11px;border:1px solid var(--gl);border-radius:12px;background:var(--card);color:var(--tx);font:inherit}.ptx-actions-main{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 14px}.ptx-actions-main button{border:0;border-radius:13px;padding:12px;color:#fff;font-weight:700;background:#0fa968}.ptx-actions-main button+button{background:#e34465}.ptx-columns{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}.ptx-column{min-width:0;border:1px solid var(--gl);border-radius:16px;padding:9px;background:var(--card)}.ptx-column>header{display:block;margin-bottom:8px}.ptx-column>header>div{display:flex;justify-content:space-between;align-items:center;gap:4px}.ptx-column>header>strong{display:block;margin-top:5px;font-size:13px;overflow-wrap:anywhere}.ptx-column>header>strong small{display:inline}.ptx-card{padding:10px!important;margin:8px 0!important;display:block!important;min-width:0}.ptx-card-head{align-items:flex-start;flex-wrap:wrap}.ptx-card-head b{font-size:12px;flex:1;min-width:55px;overflow-wrap:anywhere}.ptx-card-head strong{font-size:12px;white-space:nowrap}.ptx-card-head strong small{font-size:9px}.ptx-dot{width:8px;height:8px;border-radius:50%;margin-top:5px;flex:none}.ptx-meta{justify-content:space-between;flex-wrap:wrap;margin-top:8px;color:var(--mu);font-size:10px;line-height:1.7}.ptx-time{border-top:1px solid var(--gl);padding-top:6px}.ptx-actions{display:flex;gap:6px;margin-top:8px}.ptx-actions button{flex:1;border:1px solid var(--gl);border-radius:9px;background:transparent;color:var(--tx);padding:6px;font-size:11px}.ptx-actions .danger{color:var(--rd)}.ptx-empty{padding:14px 4px;color:var(--mu);font-size:11px;text-align:center;line-height:1.8}.ptx-summary{display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px;margin:12px 0}.ptx-summary>div{display:block;min-width:0;padding:10px;border:1px solid var(--gl);border-radius:13px;background:var(--card)}.ptx-summary b{display:block;margin-top:5px;font-size:11px;overflow-wrap:anywhere}.ptx-summary .positive{color:var(--gr)}.ptx-summary .negative{color:var(--rd)}.ptx-transfer-section{border:1px solid var(--gl);border-radius:15px;padding:12px;background:var(--card)}.ptx-transfer-section h3{margin:0 0 8px;font-size:14px}.ptx-transfer-section>small,.ptx-footnote{display:block;color:var(--mu);font-size:10px;line-height:1.8;margin-top:9px}.ptx-transfer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--gl);font-size:11px}.ptx-transfer span,.ptx-transfer small{color:var(--mu)}@media(max-width:390px){.ptx-page{padding-left:8px;padding-right:8px}.ptx-columns{gap:6px}.ptx-column{padding:6px}.ptx-card{padding:7px!important}.ptx-card-head{gap:4px}.ptx-card-head b{font-size:11px}.ptx-card-head strong{font-size:10px}.ptx-summary{gap:5px}.ptx-summary>div{padding:7px}.ptx-summary b{font-size:10px}}';

style.textContent += '.ptx-card{display:none!important}.ptx-row{padding:9px 2px;margin:0!important;border:0!important;border-bottom:1px solid var(--gl);border-radius:0!important;background:transparent!important;box-shadow:none!important}.ptx-row:last-child{border-bottom:0}.ptx-row-main{display:flex;align-items:center;gap:7px;min-width:0}.ptx-row-main b{flex:1;min-width:0;font-size:11px;overflow-wrap:anywhere}.ptx-row-main strong{font-size:11px;white-space:nowrap}.ptx-row-main strong small{font-size:9px}.ptx-row-meta{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:5px 0;color:var(--mu);font-size:9px;line-height:1.7}.ptx-row-foot{display:flex;align-items:center;justify-content:space-between;gap:6px}.ptx-row-foot>small{font-size:9px;color:var(--mu)}.ptx-row-actions{display:flex;gap:5px}.ptx-row-actions button{border:1px solid var(--gl);border-radius:8px;background:transparent;color:var(--tx);padding:3px 8px;font-size:9px}.ptx-row-actions .danger{color:var(--rd)}.ptx-column{padding:7px}.ptx-columns{gap:7px}@media(max-width:390px){.ptx-row-main b{font-size:10px}.ptx-row-main strong{font-size:10px}.ptx-row-actions button{padding:3px 6px}}';
document.head.appendChild(style);
window.HesabinoTransactions={open:openPage,render:render};
})();