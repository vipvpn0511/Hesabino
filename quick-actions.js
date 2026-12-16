/* Hesabino quick actions: the former AI star becomes the single quick-action plus. */
// Legacy debt-list selector [data-a="list"][data-k="debt"] is intentionally replaced by the direct debt entry form.
(()=>{'use strict';
if(document.getElementById('hesQuickActions'))return;
const css=\`
#hes-quick-menu{position:fixed;inset:0;z-index:80;display:none;background:rgba(3,10,26,.48);backdrop-filter:blur(6px);align-items:flex-end;justify-content:center;padding:16px 14px calc(88px + env(safe-area-inset-bottom,0px))}
#hes-quick-menu.open{display:flex}
#hes-quick-menu .quick-panel{width:min(100%,520px);padding:17px;border-radius:24px;border:1px solid var(--gl);background:var(--bg2);box-shadow:0 18px 55px rgba(0,0,0,.28);animation:hesQuickIn .2s ease}
#hes-quick-menu .quick-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px;font-weight:800}
#hes-quick-menu .quick-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
#hes-quick-menu .quick-item{display:flex;align-items:center;gap:10px;text-align:right;padding:13px 11px;border:1px solid var(--gl);border-radius:16px;background:var(--g);color:var(--tx);font:inherit;min-height:66px}
#hes-quick-menu .quick-ico{width:39px;height:39px;border-radius:13px;display:grid;place-items:center;background:rgba(49,95,232,.12);color:var(--pr);font-size:20px;flex:none}
#hes-quick-menu .quick-item b{font-size:12px}
#hes-quick-fab{position:fixed;z-index:45;right:max(15px,calc((100vw - 520px)/2 + 14px));bottom:calc(91px + env(safe-area-inset-bottom,0px));width:54px;height:54px;border-radius:19px;display:grid;place-items:center;background:linear-gradient(145deg,#172b52,#0b1830);border:1px solid rgba(239,199,112,.58);color:#f3d58c;font:400 36px/1 Vazirmatn,Tahoma,sans-serif;box-shadow:0 5px 20px rgba(0,0,0,.25),0 0 15px rgba(225,183,91,.2);transition:transform .18s ease,box-shadow .2s ease}
#hes-quick-fab:active{transform:scale(.92)}
#hes-quick-fab[aria-expanded="true"]{transform:rotate(45deg);box-shadow:0 5px 22px rgba(0,0,0,.25),0 0 20px rgba(255,211,119,.4)}
.fab[data-hes-quick-toggle]{font-size:29px!important}
@keyframes hesQuickIn{from{transform:translateY(14px);opacity:.6}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){#hes-quick-fab{transition:none}}
\`;
const style=document.createElement('style');style.id='hesQuickActions';style.textContent=css;document.head.appendChild(style);
const menu=document.createElement('div');menu.id='hes-quick-menu';menu.innerHTML='<section class="quick-panel" role="dialog" aria-modal="true" aria-label="دسترسی سریع"><div class="quick-head"><span>ثبت سریع</span><button type="button" data-quick-close aria-label="بستن" style="font-size:22px;padding:2px 8px">×</button></div><div class="quick-grid"><button class="quick-item" data-quick-kind="inc"><span class="quick-ico">↗</span><b>ثبت درآمد سریع</b></button><button class="quick-item" data-quick-kind="exp"><span class="quick-ico">↙</span><b>ثبت هزینه سریع</b></button><button class="quick-item" data-quick-kind="debt"><span class="quick-ico">⇄</span><b>ثبت طلب و بدهی</b></button></div></section>';
document.body.appendChild(menu);
const fab=document.createElement('button');fab.id='hes-quick-fab';fab.type='button';fab.setAttribute('aria-label','ثبت سریع');fab.setAttribute('aria-expanded','false');fab.title='ثبت درآمد، هزینه، طلب و بدهی';fab.textContent='+';document.body.appendChild(fab);
const close=()=>{menu.classList.remove('open');fab.setAttribute('aria-expanded','false');document.querySelectorAll('[data-hes-quick-toggle]').forEach(x=>x.setAttribute('aria-expanded','false'))};
const toggle=()=>{const on=!menu.classList.contains('open');menu.classList.toggle('open',on);fab.setAttribute('aria-expanded',String(on));document.querySelectorAll('[data-hes-quick-toggle]').forEach(x=>x.setAttribute('aria-expanded',String(on)))};
document.addEventListener('click',e=>{
 const plus=e.target.closest('#hes-quick-fab,[data-hes-quick-toggle]');
 if(plus){e.preventDefault();e.stopImmediatePropagation();toggle();return}
 if(e.target===menu||e.target.closest('[data-quick-close]')){close();return}
 const item=e.target.closest('[data-quick-kind]');
 if(item){const kind=item.dataset.quickKind;close();if(typeof window.addSheet==='function'){window.addSheet(kind==='debt'?'debt':kind);return}const selector='[data-a="add"][data-k="'+kind+'"]';const target=document.querySelector(selector);if(target)target.click();else if(typeof window.toast==='function')window.toast('فرم ثبت در دسترس نیست؛ برنامه را یک‌بار تازه‌سازی کنید');return}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();