/* Hesabino V3.1: genuine home-screen composition refresh.
   Keeps the existing finance state/actions; rebuilds only the home presentation. */
(()=>{'use strict';
if(typeof window.__hesabinoGetRender!=='function'||typeof window.__hesabinoSetRender!=='function'||!document.querySelector('#app'))return;
const $=s=>document.querySelector(s);
const style=document.createElement('style');
style.id='hesabino-home-v3-style';
style.textContent=`
:root{--hv3-ink:#17243a;--hv3-muted:#78869b;--hv3-line:#e6ebf2;--hv3-paper:#f4f6fa;--hv3-blue:#2456d8;--hv3-green:#078766}
body{background:var(--hv3-paper)!important;background-image:radial-gradient(ellipse at 85% -12%,rgba(55,105,225,.12),transparent 40%)!important}
#app{max-width:620px!important;padding:18px 17px calc(118px + env(safe-area-inset-bottom,0px))!important}
#app>header{padding:5px 2px 13px!important;margin-bottom:12px!important;border-bottom:1px solid var(--hv3-line)}
#app .brand h1{font-size:21px!important;letter-spacing:-.6px}
#app .brand .dt{font-size:11px!important;color:var(--hv3-muted)!important}
#app .ib.g{border-radius:13px!important;background:#fff!important;border:1px solid var(--hv3-line)!important;box-shadow:0 3px 12px #20385c0a!important}
#app .hero{border-radius:27px!important;padding:22px 20px 18px!important;background:linear-gradient(140deg,#111f3d 0%,#1d3971 55%,#315fce 100%)!important;box-shadow:0 17px 36px #193b791f!important}
#app .hero:before{content:"";position:absolute;width:220px;height:220px;left:-95px;top:-130px;border-radius:50%;border:1px solid #ffffff20;box-shadow:0 0 0 22px #ffffff08,0 0 0 48px #ffffff05}
#app .hero .bal{font-size:clamp(31px,8vw,40px)!important;letter-spacing:-1px!important;margin:17px 0 3px!important}
#app .hero .bal small{font-size:13px!important;opacity:.78}
#app .hero .stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;margin-top:16px!important}
#app .hero .st{min-height:66px!important;border-radius:15px!important;background:#ffffff12!important;border:1px solid #ffffff20!important;padding:10px 12px!important}
#app .hero .st b{font-size:14px!important;margin-top:6px!important}
#app .tiles.hv3-actions{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:9px!important;margin:14px 0 16px!important}
#app .tiles.hv3-actions .tile{min-width:0!important;padding:12px 3px 10px!important;border-radius:17px!important;background:#fff!important;border:1px solid var(--hv3-line)!important;box-shadow:0 4px 15px #1e36570a!important}
#app .tiles.hv3-actions .tile .ti{width:39px!important;height:39px!important;border-radius:13px!important;margin-bottom:7px!important}
#app .tiles.hv3-actions .tile b{font-size:10px!important;white-space:normal!important}
#app .tiles.hv3-actions .tile small{font-size:9px!important}
#app .hv3-more-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;margin:-5px 0 14px;padding:12px 14px;border:1px solid var(--hv3-line);border-radius:15px;background:#fff;color:var(--hv3-ink);font:inherit;font-size:12px;font-weight:800}
#app .hv3-more-toggle span:last-child{color:var(--hv3-blue);font-size:18px}
#app .tiles.hv3-extra{display:none!important}
#app .tiles.hv3-extra.hv3-open{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:9px!important;margin:0 0 16px!important}
#app .tiles.hv3-extra .tile{padding:11px 3px 9px!important;border:1px solid var(--hv3-line)!important;border-radius:16px!important;background:#fff!important}
#app .g:not(.hero){box-shadow:0 4px 18px #20385c0a!important;border-color:var(--hv3-line)!important}
#app .sum.g,#app .ch.g{border-radius:20px!important;padding:16px!important;background:#fff!important}
#app .sum h3,#app .ch h3{font-size:14px!important}
#app .item.g{border-radius:16px!important;background:#fff!important;border:1px solid var(--hv3-line)!important}
#app .aiCompact{border-radius:17px!important;background:linear-gradient(110deg,#edf3ff,#f7f3ff)!important;border:1px solid #e0e8fa!important}
nav .nb{background:rgba(255,255,255,.94)!important;border:1px solid var(--hv3-line)!important;box-shadow:0 8px 28px #20385c18!important;backdrop-filter:blur(18px)}
nav .nb button.on{color:var(--hv3-blue)!important;background:#edf2ff!important}
nav .nb .fab{background:linear-gradient(145deg,#3476f4,#1e4fc5)!important;box-shadow:0 8px 20px #2456d855,0 0 0 6px var(--hv3-paper)!important}
:root[data-theme="dark"] body{--hv3-line:#26364d;background:#0b1424!important;background-image:none!important}
:root[data-theme="dark"] #app .ib.g,:root[data-theme="dark"] #app .tiles.hv3-actions .tile,:root[data-theme="dark"] #app .tiles.hv3-extra .tile,:root[data-theme="dark"] #app .sum.g,:root[data-theme="dark"] #app .ch.g,:root[data-theme="dark"] #app .item.g,:root[data-theme="dark"] nav .nb{background:#121f33!important;border-color:#26364d!important}
:root[data-theme="dark"] #app .hv3-more-toggle{background:#121f33;color:#edf3ff;border-color:#26364d}
@media(max-width:370px){#app{padding-left:12px!important;padding-right:12px!important}#app .tiles.hv3-actions,#app .tiles.hv3-extra.hv3-open{gap:6px!important}#app .tiles .tile b{font-size:9px!important}}
`;
document.head.appendChild(style);
function decorate(){
 const app=$('#app');if(!app)return;
 const tiles=app.querySelector('.tiles');if(tiles&&!tiles.dataset.hv3){
  tiles.dataset.hv3='1';
  const all=[...tiles.children];
  const priority=all.filter(el=>['inc','exp','debt'].includes(el.dataset.k)||el.dataset.v==='bank');
  const extra=all.filter(el=>!priority.includes(el));
  tiles.innerHTML='';priority.forEach(el=>tiles.appendChild(el));tiles.classList.add('hv3-actions');
  if(extra.length){
   const more=document.createElement('button');more.type='button';more.className='hv3-more-toggle';more.innerHTML='<span>همه امکانات حسابینو</span><span>⌄</span>';more.setAttribute('data-hv3-more','1');
   const grid=document.createElement('div');grid.className='tiles hv3-extra';extra.forEach(el=>grid.appendChild(el));
   tiles.after(more,grid);
  }
 }
 const hero=app.querySelector('.hero');if(hero)hero.classList.add('hv3-balance');
}
const previousRender=window.__hesabinoGetRender();
window.__hesabinoSetRender(function(){const result=previousRender.apply(this,arguments);decorate();return result});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-hv3-more]');if(!b)return;
 const grid=b.nextElementSibling;if(!grid||!grid.classList.contains('hv3-extra'))return;
 const opened=grid.classList.toggle('hv3-open');b.querySelector('span:last-child').textContent=opened?'⌃':'⌄';
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{render();decorate()},{once:true});
else{window.__hesabinoGetRender()();decorate()}
})();