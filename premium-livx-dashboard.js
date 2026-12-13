/* Hesabino Liv X inspired minimal dashboard. Visual layer only; keeps existing finance state and actions. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function'||typeof render!=='function')return;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const css=`
:root{--hes-gold:#e5bd55;--hes-gold2:#b88b2d;--hes-black:#101114;--hes-black2:#17191e}
html[data-palette="gold"]{--bg1:#101114!important;--bg2:#14161b!important;--g:rgba(31,33,39,.88)!important;--gl:rgba(229,189,85,.18)!important;--tx:#f5f2e9!important;--mu:#aaa69b!important;--pr:#e5bd55!important;--gr:#55c99a!important;--rd:#ed7784!important;--hero1:#191a1e!important;--hero2:#25262b!important;--surface:#191b20!important;--line:rgba(229,189,85,.14)!important;--sh:0 12px 30px rgba(0,0,0,.24)!important}
html[data-palette="blue"]{--bg1:#f3f7fd!important;--bg2:#f8faff!important;--g:rgba(255,255,255,.92)!important;--gl:#e4ebf5!important;--tx:#17243b!important;--mu:#71809a!important;--pr:#3478d4!important;--gr:#159b70!important;--rd:#df5c70!important;--hero1:#fff!important;--hero2:#f3f7ff!important;--surface:#fff!important;--line:rgba(25,60,110,.09)!important;--sh:0 10px 28px rgba(28,60,110,.07)!important}
html[data-palette="gold"] body{background:radial-gradient(ellipse at 90% -10%,rgba(229,189,85,.09),transparent 42%),linear-gradient(180deg,#101114,#17191e)!important}
html[data-palette="blue"] body{background:linear-gradient(180deg,#f3f7fd,#f8faff)!important}
html[data-palette="gold"] .hero{background:linear-gradient(145deg,#22242a,#15171b)!important;border:1px solid rgba(229,189,85,.23);box-shadow:0 14px 35px rgba(0,0,0,.22)!important}
html[data-palette="blue"] .hero{background:linear-gradient(145deg,#fff,#edf4ff)!important;color:#17243b!important;border:1px solid #e4ebf5;box-shadow:0 10px 28px rgba(28,60,110,.07)!important}
html[data-palette="blue"] .hero .sub,html[data-palette="blue"] .hero .date{color:#71809a}
html[data-palette="gold"] .hero:before,html[data-palette="gold"] .hero:after{display:none}
#app{padding-top:8px}
.hes-home-head{display:flex;align-items:center;justify-content:space-between;margin:0 2px 14px}
.hes-home-head .brand h1{font-size:20px}.hes-home-head .brand .dt{font-size:11px;color:var(--mu)}
.hes-balance-card{padding:18px!important;border-radius:26px!important;margin-bottom:12px!important}
.hes-balance-card .heroSlide{flex:0 0 100%;min-width:0}
.hes-balance-card .hero{min-height:0!important;padding:18px!important;border-radius:22px!important}
.hes-balance-card .bal{font-size:31px!important;margin:13px 0 2px!important}
.hes-balance-card .stats{grid-template-columns:1fr 1fr!important}
.hes-balance-card .st{background:rgba(255,255,255,.055)!important;border-color:var(--gl)!important}
html[data-palette="blue"] .hes-balance-card .st{background:#f7f9fd!important}
.hes-market{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:10px 0 13px}
.hes-market-card{padding:12px 13px;border-radius:17px;background:var(--g);border:1px solid var(--gl);box-shadow:var(--sh);min-width:0}
.hes-market-card small{display:block;color:var(--mu);font-size:10px}.hes-market-card b{display:block;font-size:14px;margin-top:5px;overflow-wrap:anywhere}
.hes-ai{margin:0 0 13px!important;border-radius:18px!important}
.hes-ai .aiCompact{margin:0!important;border-radius:18px!important;background:var(--g)!important;border-color:var(--gl)!important}
html[data-palette="gold"] .hes-ai .spark{background:rgba(229,189,85,.14)!important;color:var(--hes-gold)!important}
.hes-report-head{display:flex;align-items:center;justify-content:space-between;margin:17px 3px 8px}
.hes-report-head h3{margin:0;font-size:14px}
.hes-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0}
.hes-actions button{padding:12px;border-radius:15px;font-weight:700;background:var(--g);border:1px solid var(--gl);color:var(--tx)}
.hes-actions [data-k="inc"]{color:var(--gr)}.hes-actions [data-k="exp"]{color:var(--rd)}
.hes-chart{margin-top:0!important;border-radius:19px!important}
.hes-bottom-nav{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:0 10px calc(10px + env(safe-area-inset-bottom,0px));pointer-events:none}
.hes-bottom-nav .hes-nav-track{pointer-events:auto;display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;max-width:560px;margin:auto;padding:7px;border-radius:22px;background:color-mix(in srgb,var(--g) 94%,transparent);border:1px solid var(--gl);box-shadow:0 10px 30px rgba(0,0,0,.16);backdrop-filter:blur(16px)}
.hes-bottom-nav .hes-nav-track::-webkit-scrollbar{display:none}
.hes-bottom-nav button{flex:0 0 auto;min-width:68px;padding:8px 10px;border-radius:14px;color:var(--mu);font:600 11px Vazirmatn,Tahoma,sans-serif}
.hes-bottom-nav button .nicon{display:block;font-size:18px;line-height:1.4;margin-bottom:2px}
.hes-bottom-nav button.active{background:rgba(229,189,85,.15);color:var(--pr)}
html[data-palette="blue"] .hes-bottom-nav button.active{background:rgba(52,120,212,.1)}
.hes-bottom-nav .nav-home{font-weight:800}
.hes-sheet-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.hes-sheet-grid button{padding:14px 10px;border:1px solid var(--gl);border-radius:15px;background:var(--g);color:var(--tx);font:600 13px Vazirmatn,Tahoma,sans-serif}
.hes-theme-row{display:flex;gap:8px;margin:10px 0}
.hes-theme-row button{flex:1;padding:12px;border-radius:14px;border:1px solid var(--gl);background:var(--g);color:var(--tx);font:600 12px Vazirmatn,Tahoma,sans-serif}
.hes-theme-row button.selected{outline:2px solid var(--pr)}
.hes-market-note{font-size:9px;color:var(--mu);margin-top:4px}
@media(max-width:370px){.hes-bottom-nav button{min-width:61px;padding:7px 8px}.hes-balance-card .bal{font-size:27px!important}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
let baseRender=render,active='home',nav;
function getOriginal(selector){return $(selector)}
function incomeExpenseChart(){const ms=typeof months==='function'?months().slice(0,6).reverse():[],vals=ms.map(o=>({label:o.s,inc:sum('inc',o.m),exp:sum('exp',o.m)})),max=Math.max(1,...vals.flatMap(v=>[v.inc,v.exp]));return '<div class="ch g"><div class="row"><h3>درآمد و هزینه</h3><div class="lg"><span><i style="background:var(--gr)"></i>درآمد</span><span><i style="background:var(--rd)"></i>هزینه</span></div></div><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;align-items:end;height:128px;margin-top:16px">'+vals.map(v=>'<div style="display:flex;align-items:end;justify-content:center;gap:3px;height:100%;border-bottom:1px solid var(--gl)"><i title="درآمد '+money(v.inc)+'" style="width:9px;height:'+Math.max(3,Math.round(v.inc/max*92))+'px;border-radius:5px 5px 2px 2px;background:var(--gr)"></i><i title="هزینه '+money(v.exp)+'" style="width:9px;height:'+Math.max(3,Math.round(v.exp/max*92))+'px;border-radius:5px 5px 2px 2px;background:var(--rd)"></i></div>').join('')+'</div><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;margin-top:6px;text-align:center;color:var(--mu);font-size:9px">'+vals.map(v=>'<span>'+esc(v.label)+'</span>').join('')+'</div></div>'}
function marketCard(label,value,sub){return '<div class="hes-market-card"><small>'+label+'</small><b>'+value+'</b><div class="hes-market-note">'+sub+'</div></div>'}
function setupHome(){
 const app=$('#app');if(!app)return;
 const header=app.querySelector('header'),pager=app.querySelector('.accountPager'),hero=app.querySelector('.hero'),dollar=app.querySelector('.hesDollarTile'),ai=app.querySelector('.aiCompact')?.closest('.aiCompact')?.parentElement||app.querySelector('.aiCompact')?.closest('section'),sum=app.querySelector('.sum'),chart=app.querySelector('.ch'),tiles=app.querySelector('.tiles');
 const aiNode=ai||[...app.querySelectorAll('section,button')].find(x=>x.textContent.includes('دستیار هوشمند حسابینو'));
 const accounts=pager||hero;
 const originalTiles=tiles?[...tiles.querySelectorAll('button')]:[];
 let stash=$('#hes-action-stash');if(!stash){stash=document.createElement('div');stash.id='hes-action-stash';stash.hidden=true;app.appendChild(stash)}
 originalTiles.forEach(b=>{if(!stash.querySelector('[data-v="'+(b.dataset.v||'')+'"][data-a="'+(b.dataset.a||'')+'"]'))stash.appendChild(b.cloneNode(true))});
 const accountMarkup=accounts?accounts.outerHTML:'';
 const headMarkup=header?header.outerHTML:'';
 const aiMarkup=aiNode?aiNode.outerHTML:'';
 const sumMarkup=sum?sum.outerHTML:'';
 const chartMarkup=incomeExpenseChart();
 const p=S.px||{},usd=p.usd?money(p.usd)+' تومان':'برای دریافت قیمت لمس کنید',gold=p.gold?money(p.gold)+' تومان':'قیمت در دسترس نیست';
 app.innerHTML=headMarkup+
 '<section class="hes-balance-card g">'+accountMarkup+'</section>'+
 '<section class="hes-market">'+marketCard('قیمت دلار',usd,p.t?'به‌روزرسانی '+String(p.t):'نرخ زنده در صورت اتصال منبع')+marketCard('قیمت طلا',gold,p.gold_t?'به‌روزرسانی '+String(p.gold_t):'نرخ زنده در صورت اتصال منبع')+'</section>'+
 '<section class="hes-ai">'+aiMarkup+'</section>'+
 '<div class="hes-report-head"><h3>گزارش درآمد و هزینه</h3><small style="color:var(--mu)">این ماه</small></div>'+
 '<div class="hes-actions"><button data-a="add" data-k="inc">＋ ثبت درآمد</button><button data-a="add" data-k="exp">− ثبت هزینه</button></div>'+
 '<section class="hes-chart">'+sumMarkup+chartMarkup+'</section>';
 app.querySelectorAll('.hes-balance-card .heroSlide').forEach(x=>x.style.scrollSnapAlign='center');
}
function sheet(title,items){const sh=$('#sh'),ov=$('#ov');if(!sh||!ov)return;sh.innerHTML='<h2>'+title+'</h2><div class="hes-sheet-grid">'+items.map(x=>'<button data-hes-action="'+x.action+'">'+x.icon+'　'+x.label+'</button>').join('')+'</div>';sh.classList.add('o');ov.classList.add('o')}
function clickStashed(selector){const b=$('#hes-action-stash')?.querySelector(selector);if(b){b.click();return true}return false}
function showSettings(){if(typeof setSheet==='function')setSheet();const sh=$('#sh');if(!sh)return;const box=document.createElement('div');box.innerHTML='<h3 style="font-size:14px;margin:14px 0 7px">رنگ‌بندی حسابینو</h3><div class="hes-theme-row"><button data-hes-palette="gold">مشکی و طلایی</button><button data-hes-palette="blue">آبی و سفید</button></div>';sh.appendChild(box);syncThemeButtons()}
function syncThemeButtons(){document.querySelectorAll('[data-hes-palette]').forEach(b=>b.classList.toggle('selected',(document.documentElement.dataset.palette||'gold')===b.dataset.hesPalette))}
function setPalette(v){const p=v==='blue'?'blue':'gold';document.documentElement.dataset.palette=p;S.palette=p;save();syncThemeButtons()}
function drawNav(){
 let old=document.querySelector('body>nav');if(old)old.style.display='none';
 nav=document.querySelector('.hes-bottom-nav');if(!nav){nav=document.createElement('div');nav.className='hes-bottom-nav';nav.innerHTML='<div class="hes-nav-track">'+
 '<button data-hes-nav="bank"><span class="nicon">▦</span>بانک</button>'+
 '<button data-hes-nav="accounting"><span class="nicon">▤</span>حساب‌کتاب</button>'+
 '<button class="nav-home active" data-hes-nav="home"><span class="nicon">⌂</span>خانه</button>'+
 '<button data-hes-nav="settings"><span class="nicon">⚙</span>تنظیمات</button>'+
 '<button data-hes-nav="security"><span class="nicon">◇</span>امنیت</button>'+
 '<button data-hes-nav="tools"><span class="nicon">⋯</span>ابزارها</button></div>';document.body.appendChild(nav)}
 nav.querySelectorAll('[data-hes-nav]').forEach(b=>b.classList.toggle('active',b.dataset.hesNav===active));
}
function goHome(){active='home';drawNav();render()}
function route(name){
 active=name;drawNav();
 if(name==='home'){goHome();return}
 if(name==='bank'){sheet('بانک و امور بانکی',[{action:'bank',icon:'▦',label:'حساب بانکی'},{action:'chq',icon:'▤',label:'چک‌ها'},{action:'sms',icon:'✉',label:'پیامک بانکی'},{action:'ins',icon:'◷',label:'اقساط'}]);return}
 if(name==='accounting'){if(typeof window.HesabinoTransactions!=='undefined'){window.HesabinoTransactions.open();return}const b=document.querySelector('nav [data-v="ptx"]');if(b)b.click();else if(typeof listSheet==='function')listSheet('all');return}
 if(name==='settings'){showSettings();return}
 if(name==='security'){sheet('ابزارهای امنیت',[{action:'safe',icon:'▣',label:'گاو صندوق'},{action:'backup',icon:'⬇',label:'پشتیبان‌گیری'},{action:'privacy',icon:'◉',label:'حریم خصوصی'}]);return}
 if(name==='tools'){sheet('ابزارها',[{action:'tg',icon:'➤',label:'تلگرام'},{action:'more',icon:'⋯',label:'بیشتر امکانات'}]);return}
}
document.addEventListener('click',e=>{
 const n=e.target.closest('[data-hes-nav]');if(n){e.preventDefault();route(n.dataset.hesNav);return}
 const a=e.target.closest('[data-hes-action]');if(a){const k=a.dataset.hesAction;$('#ov')?.classList.remove('o');$('#sh')?.classList.remove('o');
 const map={bank:'bank',chq:'chq',sms:'sms',ins:'ins',safe:'safe',tg:'tg',more:'more'};
 if(k==='backup'){if(typeof bkp==='function')bkp();return}
 if(k==='privacy'){if(typeof setSheet==='function')setSheet();return}
 if(map[k]){if(!clickStashed('[data-v="'+map[k]+'"]')){if(k==='ins'&&typeof listSheet==='function')listSheet('ins');else if(k==='bank'&&typeof listSheet==='function')listSheet('bank')}return}
 }
 const p=e.target.closest('[data-hes-palette]');if(p){setPalette(p.dataset.hesPalette);return}
},true);
const oldSetSheet=window.setSheet;
if(typeof oldSetSheet==='function'&&!oldSetSheet.__hesPalette){window.setSheet=function(){oldSetSheet();const sh=$('#sh');if(sh&&!sh.querySelector('[data-hes-palette]')){const box=document.createElement('div');box.innerHTML='<h3 style="font-size:14px;margin:14px 0 7px">رنگ‌بندی حسابینو</h3><div class="hes-theme-row"><button data-hes-palette="gold">مشکی و طلایی</button><button data-hes-palette="blue">آبی و سفید</button></div>';sh.appendChild(box);syncThemeButtons()}};window.setSheet.__hesPalette=true}
const oldRender=render;render=function(){oldRender();setupHome();drawNav()};
if(!S.palette)S.palette='gold';document.documentElement.dataset.palette=S.palette;
render();
})();