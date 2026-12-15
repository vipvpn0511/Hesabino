/* Hesabino quick actions: independent plus menu and softly glowing AI star. */
(()=>{'use strict';
if(document.getElementById('hesQuickActions'))return;
const css=`
#hes-quick-menu{position:fixed;inset:0;z-index:80;display:none;background:rgba(3,10,26,.42);backdrop-filter:blur(5px);align-items:flex-end;justify-content:center;padding:16px 14px calc(88px + env(safe-area-inset-bottom,0px))}
#hes-quick-menu.open{display:flex}
#hes-quick-menu .quick-panel{width:min(100%,520px);padding:17px;border-radius:24px;border:1px solid var(--gl);background:var(--bg2);box-shadow:0 18px 55px rgba(0,0,0,.24);animation:hesQuickIn .2s ease}
#hes-quick-menu .quick-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px;font-weight:800}
#hes-quick-menu .quick-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
#hes-quick-menu .quick-item{display:flex;align-items:center;gap:10px;text-align:right;padding:13px 11px;border:1px solid var(--gl);border-radius:16px;background:var(--g);color:var(--tx);font:inherit;min-height:66px}
#hes-quick-menu .quick-ico{width:39px;height:39px;border-radius:13px;display:grid;place-items:center;background:rgba(49,95,232,.12);color:var(--pr);font-size:20px;flex:none}
#hes-quick-menu .quick-item b{font-size:12px}
#hes-ai-star{position:fixed;z-index:45;right:max(15px,calc((100vw - 520px)/2 + 14px));bottom:calc(91px + env(safe-area-inset-bottom,0px));width:43px;height:43px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#172b52,#0b1830);border:1px solid rgba(239,199,112,.58);color:#f3d58c;font-size:23px;box-shadow:0 4px 18px rgba(0,0,0,.2),0 0 12px rgba(225,183,91,.18);animation:hesStarGlow 2.8s ease-in-out infinite}
#hes-ai-star:active{transform:scale(.92)}
.fab[data-hes-quick-toggle]{font-size:29px!important}
@keyframes hesStarGlow{0%,100%{box-shadow:0 4px 18px rgba(0,0,0,.2),0 0 7px rgba(225,183,91,.14);filter:brightness(.94)}50%{box-shadow:0 4px 20px rgba(0,0,0,.22),0 0 19px rgba(255,211,119,.48);filter:brightness(1.16)}}
@keyframes hesQuickIn{from{transform:translateY(14px);opacity:.6}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){#hes-ai-star{animation:none}}
`;
const style=document.createElement('style');style.id='hesQuickActions';style.textContent=css;document.head.appendChild(style);
const menu=document.createElement('div');menu.id='hes-quick-menu';menu.innerHTML='<section class="quick-panel" role="dialog" aria-modal="true" aria-label="دسترسی سریع"><div class="quick-head"><span>دسترسی سریع</span><button type="button" data-quick-close aria-label="بستن" style="font-size:22px;padding:2px 8px">×</button></div><div class="quick-grid"><button class="quick-item" data-quick-kind="inc"><span class="quick-ico">↗</span><b>ثبت درآمد سریع</b></button><button class="quick-item" data-quick-kind="exp"><span class="quick-ico">↙</span><b>ثبت هزینه سریع</b></button><button class="quick-item" data-quick-kind="col"><span class="quick-ico">♧</span><b>همکار</b></button><button class="quick-item" data-quick-kind="debt"><span class="quick-ico">⇄</span><b>طلب و بدهی</b></button></div></section>';
document.body.appendChild(menu);
const star=document.createElement('button');star.id='hes-ai-star';star.type='button';star.setAttribute('aria-label','دستیار هوشمند');star.title='دستیار هوشمند';star.textContent='✦';document.body.appendChild(star);
const close=()=>{menu.classList.remove('open');const b=document.querySelector('[data-hes-quick-toggle]');if(b)b.setAttribute('aria-expanded','false')};
document.addEventListener('click',e=>{
 const plus=e.target.closest('[data-hes-quick-toggle]');
 if(plus){e.preventDefault();e.stopImmediatePropagation();const on=!menu.classList.contains('open');menu.classList.toggle('open',on);plus.setAttribute('aria-expanded',String(on));return}
 if(e.target===menu||e.target.closest('[data-quick-close]')){close();return}
 const item=e.target.closest('[data-quick-kind]');
 if(item){const kind=item.dataset.quickKind;close();const target=document.querySelector('[data-a="add"][data-k="'+kind+'"]');if(target)target.click();else if(typeof window.toast==='function')window.toast('این بخش در دسترس نیست');return}
 if(e.target.closest('#hes-ai-star')){
  e.preventDefault();e.stopImmediatePropagation();
  let ai=document.querySelector('[data-home-ai="toggle"]');
  if(ai){ai.click();ai.scrollIntoView({behavior:'smooth',block:'center'});return}
  if(typeof window.S!=='undefined'&&typeof window.render==='function'){window.S.aiOpen=true;window.render();setTimeout(()=>{const x=document.querySelector('[data-home-ai="toggle"]');if(x){x.click();x.scrollIntoView({behavior:'smooth',block:'center')}}},80)}
  else if(typeof window.toast==='function')window.toast('دستیار هوشمند در حال آماده‌سازی است');
  return;
 }
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();