/* Hesabino Liv X inspired minimal dashboard. Visual layer only; keeps existing finance state and actions. */
(function(){
'use strict';
if(typeof S==='undefined'||typeof save!=='function'||typeof render!=='function')return;
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>Math.round(Number(n)||0).toLocaleString('fa-IR');
const css=`\n.hes-accounting{max-width:980px;margin:0 auto;padding:14px 12px 110px;color:var(--tx)}
.hes-accounting-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 2px 14px}.hes-accounting-head h2{margin:0;font-size:21px}.hes-accounting-head p{margin:3px 0 0;color:var(--mu);font-size:11px}
.hes-accounting-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.hes-accounting-link{display:flex;align-items:center;gap:11px;text-align:right;width:100%;padding:13px;border:1px solid var(--gl);border-radius:16px;background:var(--g);color:var(--tx);min-width:0}.hes-accounting-link .ico{width:38px;height:38px;display:grid;place-items:center;flex:none;border-radius:12px;background:rgba(70,130,230,.14);font-size:20px}.hes-accounting-link .copy{min-width:0;flex:1}.hes-accounting-link b{display:block;font-size:13px}.hes-accounting-link small{display:block;color:var(--mu);font-size:10px;margin-top:3px;line-height:1.6}.hes-accounting-link .arr{color:var(--mu);font-size:17px}
.hes-accounting-section{margin:16px 0 9px;font-size:13px;font-weight:800}.hes-accounting-total{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.hes-accounting-total>div{padding:12px;border:1px solid var(--gl);border-radius:15px;background:var(--g)}.hes-accounting-total small{display:block;color:var(--mu);font-size:10px}.hes-accounting-total b{display:block;font-size:16px;margin-top:4px}
.hes-accounting-list{border:1px solid var(--gl);border-radius:16px;padding:2px 12px;background:var(--g)}.hes-accounting-list button{display:flex;align-items:center;gap:10px;width:100%;padding:11px 2px;text-align:right;border-bottom:1px solid var(--gl);color:var(--tx)}.hes-accounting-list button:last-child{border-bottom:0}.hes-accounting-list .ico{font-size:18px;width:25px;text-align:center}.hes-accounting-list span:nth-child(2){flex:1;font-size:12px}.hes-accounting-list small{display:block;color:var(--mu);font-size:10px;margin-top:2px}.hes-accounting-back{border:1px solid var(--gl);border-radius:12px;padding:8px 12px;background:var(--g);color:var(--tx);font-size:12px}
.hes-bank-ledger{padding:12px 12px 100px;max-width:900px;margin:auto}.hes-bank-ledger-row{padding:11px 2px;border-bottom:1px solid var(--gl);display:grid;grid-template-columns:1fr auto;gap:4px 10px}.hes-bank-ledger-row b{font-size:12px}.hes-bank-ledger-row strong{font-size:12px;white-space:nowrap}.hes-bank-ledger-row small{color:var(--mu);font-size:10px}
@media(max-width:390px){.hes-accounting{padding-left:8px;padding-right:8px}.hes-accounting-actions{gap:7px}.hes-accounting-link{padding:10px;gap:8px}.hes-accounting-link .ico{width:32px;height:32px}.hes-accounting-link b{font-size:12px}}
@media print{.hes-bottom-nav,nav,.hes-accounting-back{display:none!important}.hes-accounting{padding:0!important}}\n
/* Bank hub sections and restrained app-wide motion */
.hes-bank-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:0 0 14px;padding:6px;border-radius:18px;background:rgba(120,145,185,.10);border:1px solid var(--gl)}
.hes-bank-tabs button{min-width:0;padding:10px 4px;border-radius:13px;color:var(--mu);font:700 11px Vazirmatn,Tahoma,sans-serif;transition:background .22s ease,color .22s ease,transform .22s ease,box-shadow .22s ease}
.hes-bank-tabs button.active{background:linear-gradient(140deg,rgba(240,196,94,.22),rgba(67,131,238,.18));color:var(--tx);box-shadow:inset 0 0 0 1px var(--gl),0 5px 14px rgba(0,0,0,.12)}
.hes-bank-tabs button:active{transform:scale(.96)}
#sh.o{animation:hesSheetIn .28s cubic-bezier(.2,.8,.2,1) both}
#sh .item.g,#sh .tile.g,#app .hes-balance-card,#app .hes-market-strip,#app .hes-ai-card{animation:hesCardIn .42s cubic-bezier(.2,.75,.25,1) both}
#sh .item.g:nth-child(2),#sh .tile.g:nth-child(2){animation-delay:.035s}
#sh .item.g:nth-child(3),#sh .tile.g:nth-child(3){animation-delay:.07s}
#sh .item.g:nth-child(4),#sh .tile.g:nth-child(4){animation-delay:.105s}
#sh button,#app button{transition:transform .18s ease,filter .18s ease,box-shadow .2s ease}
#sh button:active,#app button:active{transform:scale(.975)}
.hes-bottom-nav button .nicon svg{transition:transform .24s cubic-bezier(.2,.8,.2,1)}
.hes-bottom-nav button.active .nicon svg{transform:translateY(-2px) scale(1.08)}
@keyframes hesSheetIn{from{opacity:0;transform:translateY(16px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes hesCardIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){#sh.o,#sh .item.g,#sh .tile.g,#app .hes-balance-card,#app .hes-market-strip,#app .hes-ai-card{animation:none!important}#sh button,#app button,.hes-bottom-nav button .nicon svg{transition:none!important}}

/* Animated premium header, deposit bell and market freshness */
#app>header{position:relative;overflow:hidden;padding:8px 4px 14px}
#app>header:before{content:"";position:absolute;inset:-45% auto auto 18%;width:180px;height:110px;border-radius:50%;background:radial-gradient(ellipse,rgba(64,139,255,.22),transparent 70%);filter:blur(8px);pointer-events:none;animation:hesHeaderGlow 6s ease-in-out infinite alternate}
#app>header .brand .logo{animation:hesLogoFloat 4s ease-in-out infinite;filter:drop-shadow(0 5px 12px rgba(48,116,226,.24))}
#app>header .brand h1{background:linear-gradient(90deg,var(--tx),var(--pr),var(--tx));background-size:200% auto;background-clip:text;-webkit-background-clip:text;color:transparent;animation:hesTitleShine 7s linear infinite}
#app>header .ib[data-v="bell"].hes-bell-ring{animation:hesBellRing .85s ease-in-out 2;transform-origin:50% 12%;color:var(--pr);box-shadow:0 0 0 5px rgba(240,196,94,.12),0 0 22px rgba(240,196,94,.28)}
.hes-market{position:relative}
.hes-market-card{cursor:default}
.hes-market-card .hes-market-note{font-size:9px;line-height:1.6;color:var(--mu);margin-top:3px}
.hes-market-refresh{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px 2px;margin-top:4px;border-top:1px solid var(--gl);font-size:9px;color:var(--mu)}
.hes-market-refresh button{border:1px solid var(--gl);border-radius:10px;padding:5px 9px;color:var(--pr);font:700 10px Vazirmatn,Tahoma,sans-serif;background:rgba(120,145,185,.08)}
.hes-market-refresh button.loading{opacity:.6;pointer-events:none}
@keyframes hesHeaderGlow{from{transform:translate3d(-12px,0,0) scale(.9);opacity:.45}to{transform:translate3d(24px,8px,0) scale(1.25);opacity:.9}}
@keyframes hesLogoFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(-2deg)}}
@keyframes hesTitleShine{to{background-position:200% center}}
@keyframes hesBellRing{0%,100%{transform:rotate(0)}15%,45%,75%{transform:rotate(17deg)}30%,60%,90%{transform:rotate(-17deg)}}
@media(prefers-reduced-motion:reduce){#app>header:before,#app>header .brand .logo,#app>header .brand h1,#app>header .ib[data-v="bell"].hes-bell-ring{animation:none!important}}
:root{--hes-gold:#e5bd55;--hes-gold2:#b88b2d;--hes-black:#101114;--hes-black2:#17191e}
html[data-palette="gold"]{--bg1:#080d19!important;--bg2:#101a2d!important;--g:rgba(19,29,49,.86)!important;--gl:rgba(126,165,235,.18)!important;--tx:#f4f7ff!important;--mu:#a2b1cb!important;--pr:#f0c45e!important;--gr:#54dfb0!important;--rd:#ff788f!important;--hero1:#102044!important;--hero2:#234b89!important;--surface:#14213a!important;--line:rgba(130,170,235,.16)!important;--sh:0 16px 38px rgba(0,0,0,.32)!important}
html[data-palette="blue"]{--bg1:#eaf2ff!important;--bg2:#f7faff!important;--g:rgba(255,255,255,.9)!important;--gl:rgba(66,125,225,.2)!important;--tx:#142644!important;--mu:#62799d!important;--pr:#2766ef!important;--gr:#0baf83!important;--rd:#e64d78!important;--hero1:#123b83!important;--hero2:#347df4!important;--surface:#fff!important;--line:rgba(39,102,239,.12)!important;--sh:0 14px 32px rgba(33,91,190,.11)!important}
html[data-palette="gold"] body{background:radial-gradient(ellipse at 92% -8%,rgba(55,130,255,.24),transparent 42%),radial-gradient(ellipse at 0% 40%,rgba(229,189,85,.10),transparent 46%),linear-gradient(180deg,#080d19,#101a2d)!important}
html[data-palette="blue"] body{background:radial-gradient(ellipse at 95% -10%,rgba(52,125,255,.18),transparent 45%),linear-gradient(180deg,#eaf2ff,#f7faff)!important}
html[data-palette="gold"] .hero{background:linear-gradient(145deg,#22242a,#15171b)!important;border:1px solid rgba(229,189,85,.23);box-shadow:0 14px 35px rgba(0,0,0,.22)!important}
html[data-palette="blue"] .hero{background:linear-gradient(145deg,#fff,#edf4ff)!important;color:#17243b!important;border:1px solid #e4ebf5;box-shadow:0 10px 28px rgba(28,60,110,.07)!important}
html[data-palette="blue"] .hero .sub,html[data-palette="blue"] .hero .date{color:#71809a}
html[data-palette="gold"] .hero:before,html[data-palette="gold"] .hero:after{display:block}html[data-palette="gold"] .hero{background:linear-gradient(132deg,#102044 0%,#18376c 58%,#2863b8 100%)!important;border:1px solid rgba(126,175,255,.26)!important;box-shadow:0 18px 42px rgba(10,38,86,.34),inset 0 1px 0 rgba(255,255,255,.16)!important}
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
.hes-market{display:grid;grid-template-columns:1fr 1fr;gap:0;margin:9px 0 13px;padding:8px 11px;border-radius:16px;background:var(--g);border:1px solid var(--gl);box-shadow:var(--sh);backdrop-filter:blur(14px)}
.hes-market-card{padding:4px 10px;background:transparent;border:0;box-shadow:none;min-width:0}
.hes-market-card+ .hes-market-card{border-right:1px solid var(--gl)}
.hes-market-card small{display:block;color:var(--mu);font-size:9px}.hes-market-card b{display:block;font-size:12px;font-weight:700;margin-top:3px;overflow-wrap:anywhere}
.hes-ai{margin:0 0 13px!important;border-radius:18px!important}
.hes-ai .aiCompact{margin:0!important;border-radius:18px!important;background:var(--g)!important;border-color:var(--gl)!important}
html[data-palette="gold"] .hes-ai .spark{background:rgba(229,189,85,.14)!important;color:var(--hes-gold)!important}
.hes-report-head{display:flex;align-items:center;justify-content:space-between;margin:17px 3px 8px}
.hes-report-head h3{margin:0;font-size:14px}

.hes-chart{margin-top:0!important;border-radius:19px!important}
.hes-bottom-nav{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:0 10px calc(10px + env(safe-area-inset-bottom,0px));pointer-events:none}
.hes-bottom-nav .hes-nav-track{pointer-events:auto;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;overflow:visible;width:min(100%,560px);margin:auto;padding:7px;border-radius:24px;background:color-mix(in srgb,var(--g) 94%,transparent);border:1px solid var(--gl);box-shadow:0 14px 38px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10);backdrop-filter:blur(20px) saturate(1.35);-webkit-backdrop-filter:blur(20px) saturate(1.35)}
.hes-bottom-nav button{min-width:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px 2px 7px;border-radius:17px;color:var(--mu);font:700 10px Vazirmatn,Tahoma,sans-serif;white-space:nowrap;position:relative}
.hes-bottom-nav button .nicon{width:26px;height:26px;display:grid;place-items:center;line-height:1;margin-bottom:0}
.hes-bottom-nav button .nicon svg{width:22px;height:22px;display:block;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hes-bottom-nav button.active{background:linear-gradient(145deg,rgba(240,196,94,.22),rgba(240,196,94,.08));color:var(--pr);box-shadow:inset 0 0 0 1px rgba(240,196,94,.18),0 5px 16px rgba(0,0,0,.12)}
.hes-bottom-nav button.active:after{content:"";position:absolute;bottom:3px;width:15px;height:3px;border-radius:9px;background:var(--pr);box-shadow:0 0 12px color-mix(in srgb,var(--pr) 70%,transparent)}
html[data-palette="blue"] .hes-bottom-nav button.active{background:linear-gradient(145deg,rgba(39,102,239,.16),rgba(46,156,255,.08));box-shadow:inset 0 0 0 1px rgba(39,102,239,.13),0 5px 16px rgba(39,102,239,.10)}
.hes-bottom-nav button:active{transform:translateY(1px) scale(.96)}
html[data-palette="blue"] .hes-bottom-nav button.active{background:rgba(52,120,212,.1)}
.hes-bottom-nav .nav-home{font-weight:800}
.hes-sheet-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.hes-sheet-grid button{padding:14px 10px;border:1px solid var(--gl);border-radius:15px;background:var(--g);color:var(--tx);font:600 13px Vazirmatn,Tahoma,sans-serif}
.hes-theme-row{display:flex;gap:8px;margin:10px 0}
.hes-theme-row button{flex:1;padding:12px;border-radius:14px;border:1px solid var(--gl);background:var(--g);color:var(--tx);font:600 12px Vazirmatn,Tahoma,sans-serif}
.hes-theme-row button.selected{outline:2px solid var(--pr)}
.hes-market-note{font-size:9px;color:var(--mu);margin-top:4px}
@media(max-width:370px){.hes-bottom-nav .hes-nav-track{gap:3px;padding:6px}.hes-bottom-nav button{font-size:9px;padding:7px 1px}.hes-bottom-nav button .nicon{width:24px;height:24px}.hes-bottom-nav button .nicon svg{width:21px;height:21px}.hes-balance-card .bal{font-size:27px!important}}
`;
const st=document.createElement('style');st.textContent=css+`
.sheet.hes-bank-fullscreen{position:fixed;inset:0;left:0;right:0;bottom:auto;z-index:19;width:100%;max-width:none;height:100vh;height:100dvh;max-height:100dvh;margin:0;border-radius:0;padding:calc(18px + env(safe-area-inset-top,0px)) 16px calc(112px + env(safe-area-inset-bottom,0px));overflow-y:auto;overscroll-behavior:contain;transform:translateY(105%)}
.sheet.hes-bank-fullscreen.o{transform:translateY(0)}
.sheet.hes-bank-fullscreen:before{display:none}
.sheet.hes-bank-fullscreen .hes-bank-close{position:sticky;top:0;z-index:3;float:left;width:38px;height:38px;border:1px solid var(--gl);border-radius:13px;background:var(--g);color:var(--tx);font-size:20px;line-height:1}
.sheet.hes-bank-fullscreen h2{padding-top:4px;margin:5px 48px 16px 0}
.sheet.hes-bank-fullscreen .hes-bank-tabs{position:sticky;top:0;z-index:2;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.app.ptx-ledger-mode{width:100%;max-width:none;padding:8px 14px calc(120px + env(safe-area-inset-bottom,0px))}
.ptx-ledger-mode .ptx-page{width:100%;max-width:1120px;padding-top:12px}
.ptx-ledger-mode .ptx-columns{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:390px){.ptx-ledger-mode .ptx-page{padding-left:0;padding-right:0}.ptx-ledger-mode .ptx-columns{gap:7px}.ptx-ledger-mode .ptx-column{padding:7px}.ptx-ledger-mode .ptx-card{padding:8px!important}}
/* Premium home balance cards and refined financial charts */
.hes-balance-card{padding:10px!important;border-radius:28px!important;background:linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.018))!important;border:1px solid var(--gl)!important;box-shadow:0 18px 42px rgba(0,0,0,.17),inset 0 1px 0 rgba(255,255,255,.12)!important}
.hes-balance-card .accountPager{display:flex;gap:12px;width:100%;margin:0;padding:0 0 4px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
.hes-balance-card .accountPager::-webkit-scrollbar{display:none}
.hes-balance-card .accountPager>.heroSlide{flex:0 0 100%;min-width:0;scroll-snap-align:center}
.hes-balance-card .heroSlide .hero{position:relative;isolation:isolate;min-height:320px;height:100%;padding:21px 19px 17px!important;border-radius:23px!important;overflow:hidden;background:linear-gradient(138deg,#101d39 0%,#173b70 58%,#2866b4 100%)!important;border:1px solid rgba(151,190,255,.26)!important;box-shadow:0 15px 34px rgba(3,14,35,.30),inset 0 1px 0 rgba(255,255,255,.17)!important}
.hes-balance-card .heroSlide .hero:after{content:"";position:absolute;z-index:-1;width:230px;height:230px;left:-88px;top:-105px;border-radius:50%;border:1px solid rgba(255,255,255,.12);box-shadow:0 0 0 22px rgba(255,255,255,.025),0 0 0 48px rgba(255,255,255,.018);pointer-events:none}
.hes-balance-card .heroSlide.shop .hero{background:linear-gradient(138deg,#102b32 0%,#125c5b 56%,#168e80 100%)!important;border-color:rgba(113,225,202,.27)!important;box-shadow:0 15px 34px rgba(3,37,39,.27),inset 0 1px 0 rgba(255,255,255,.17)!important}
.hes-balance-card .heroSlide .hero>.row{margin-bottom:13px;align-items:center}
.hes-balance-card .heroSlide .hero>.row b{font-size:15px!important;letter-spacing:-.2px}
.hes-balance-card .heroSlide .hero>.row small{font-size:9px!important;opacity:.72!important}
.hes-balance-card .heroSlide .bal{font-size:clamp(27px,7vw,35px)!important;font-weight:850!important;letter-spacing:-.8px;margin:12px 0 4px!important;line-height:1.35}
.hes-balance-card .heroSlide .bal small{font-size:12px!important;font-weight:600;opacity:.76}
.hes-balance-card .heroSlide .sub{font-size:10px!important;opacity:.72!important}
.hes-balance-card .heroSlide .stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;margin-top:17px!important}
.hes-balance-card .heroSlide .st{min-width:0;padding:10px 11px!important;border-radius:15px!important;background:rgba(5,14,31,.22)!important;border:1px solid rgba(255,255,255,.14)!important;backdrop-filter:blur(10px)}
.hes-balance-card .heroSlide .st span{font-size:10px!important}
.hes-balance-card .heroSlide .st b{font-size:clamp(11px,3vw,14px)!important;margin-top:6px!important;overflow-wrap:anywhere}
.hes-balance-card .heroSlide .st i{font-size:9px!important}
.hes-balance-card .heroSlide .homeBankPicks{gap:6px!important;margin-top:12px!important}
.hes-balance-card .heroSlide .homeBankPick{padding:5px 8px!important;border-radius:11px!important;font-size:10px!important;background:rgba(255,255,255,.10)!important}
.hes-balance-card .heroSlide .selectedBankBalance{border-radius:14px!important;background:rgba(2,10,24,.23)!important;padding:9px 11px!important}
.hes-balance-card .heroSlide .selectedBankBalance b{font-size:15px!important}
.hes-balance-card .pagerHint{margin:2px 0 0!important}
.hes-balance-card .pagerHint i{transition:width .25s ease,opacity .25s ease}
.hes-balance-card .pagerHint i:first-child{width:17px;background:var(--pr)}
.hes-chart{padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important}
.hes-premium-chart{position:relative;overflow:hidden;padding:17px 15px 14px;border-radius:23px;border:1px solid var(--gl);background:linear-gradient(145deg,rgba(255,255,255,.085),rgba(255,255,255,.025));box-shadow:0 14px 34px rgba(0,0,0,.13),inset 0 1px 0 rgba(255,255,255,.10);backdrop-filter:blur(18px) saturate(1.25);-webkit-backdrop-filter:blur(18px) saturate(1.25)}
.hes-chart-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.hes-chart-kicker{display:block;color:var(--mu);font-size:9px;margin-bottom:4px;letter-spacing:.2px}
.hes-chart-head h3{margin:0;color:var(--tx);font-size:15px;font-weight:800}
.hes-chart-period{padding:6px 9px;border-radius:10px;background:rgba(116,151,210,.12);border:1px solid var(--gl);color:var(--mu);font-size:9px;white-space:nowrap}
.hes-chart-legend{display:flex;gap:14px;margin-top:12px;color:var(--mu);font-size:10px}
.hes-chart-legend span{display:flex;align-items:center;gap:6px}
.hes-chart-legend i{width:8px;height:8px;border-radius:3px;display:inline-block}
.hes-legend-inc{background:linear-gradient(135deg,#55e2b2,#149b83);box-shadow:0 0 10px rgba(46,205,163,.25)}
.hes-legend-exp{background:linear-gradient(135deg,#ff9aae,#d94b70);box-shadow:0 0 10px rgba(231,93,128,.22)}
.hes-chart-svg{display:block;width:100%;height:auto;margin:9px 0 0;overflow:visible}
.hes-chart-foot{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:7px}
.hes-chart-foot>div{padding:10px 11px;border-radius:14px;background:rgba(110,145,200,.08);border:1px solid var(--gl);min-width:0}
.hes-chart-foot>div+div{border-right:0}
.hes-chart-foot small{display:block;color:var(--mu);font-size:9px}
.hes-chart-foot b{display:block;font-size:12px;margin-top:5px;overflow-wrap:anywhere}
.hes-chart-foot b small{display:inline;font-size:8px}
.hes-chart-foot .income{color:#51d9ae}.hes-chart-foot .expense{color:#f07c96}
.hes-report-head{margin:17px 4px 10px!important}
.hes-chart .sum{padding:15px!important;border-radius:21px!important;border:1px solid var(--gl)!important;background:linear-gradient(145deg,rgba(255,255,255,.09),rgba(255,255,255,.025))!important;box-shadow:0 12px 28px rgba(0,0,0,.11)!important}
.hes-chart .sum h3{font-size:14px!important}
.hes-chart .sum h3 small{font-size:9px;color:var(--mu);font-weight:500}
.hes-chart .sum .sm{gap:12px!important;align-items:center}
.hes-chart .sum .r{padding:7px 0!important}
.hes-chart .sum .r b{font-size:12px!important}
.hes-chart .sum .rg{width:82px;height:82px;filter:drop-shadow(0 5px 10px rgba(55,135,220,.13))}
@media(max-width:380px){.hes-balance-card{padding:7px!important}.hes-balance-card .heroSlide .hero{padding:18px 14px 15px!important;min-height:310px}.hes-balance-card .heroSlide .bal{font-size:27px!important}.hes-chart-foot>div{padding:8px}.hes-chart-foot b{font-size:10px}}
@media(prefers-reduced-motion:reduce){.hes-balance-card .pagerHint i{transition:none}}
`;document.head.appendChild(st);
let baseRender=render,active='home',nav;
function getOriginal(selector){return $(selector)}
function incomeExpenseChart(){
 const ms=typeof months==='function'?months().slice(0,6).reverse():[];
 const vals=ms.map(o=>({label:o.s,inc:sum('inc',o.m),exp:sum('exp',o.m)}));
 const max=Math.max(1,...vals.flatMap(v=>[v.inc,v.exp]));
 const plotTop=22,base=137,plotH=105,step=360/Math.max(1,vals.length);
 let bars='';
 vals.forEach((v,i)=>{
  const cx=step*i+step/2,ih=v.inc/max*plotH,eh=v.exp/max*plotH;
  bars+=`<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${plotTop}" y2="${base}" stroke="var(--gl)" stroke-dasharray="2 5" opacity=".55"/>`;
  bars+=`<rect x="${(cx-14).toFixed(1)}" y="${(base-ih).toFixed(1)}" width="11" height="${Math.max(2,ih).toFixed(1)}" rx="5.5" fill="url(#hesIncGrad)"><title>درآمد: ${money(v.inc)} تومان</title></rect>`;
  bars+=`<rect x="${(cx+3).toFixed(1)}" y="${(base-eh).toFixed(1)}" width="11" height="${Math.max(2,eh).toFixed(1)}" rx="5.5" fill="url(#hesExpGrad)"><title>هزینه: ${money(v.exp)} تومان</title></rect>`;
  bars+=`<text x="${cx.toFixed(1)}" y="158" text-anchor="middle" font-size="10" font-weight="600" style="fill:var(--mu)">${esc(v.label)}</text>`;
 });
 const totalInc=vals.reduce((a,v)=>a+v.inc,0),totalExp=vals.reduce((a,v)=>a+v.exp,0);
 return '<section class="hes-premium-chart"><div class="hes-chart-head"><div><span class="hes-chart-kicker">تحلیل جریان مالی</span><h3>درآمد و هزینه</h3></div><span class="hes-chart-period">۶ ماه اخیر</span></div><div class="hes-chart-legend"><span><i class="hes-legend-inc"></i>درآمد</span><span><i class="hes-legend-exp"></i>هزینه</span></div><svg class="hes-chart-svg" viewBox="0 0 360 170" role="img" aria-label="نمودار مقایسه درآمد و هزینه شش ماه اخیر"><defs><linearGradient id="hesIncGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#55e2b2"/><stop offset="100%" stop-color="#149b83"/></linearGradient><linearGradient id="hesExpGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff9aae"/><stop offset="100%" stop-color="#d94b70"/></linearGradient></defs>'+[22,60,98,137].map(y=>'<line x1="8" x2="352" y1="'+y+'" y2="'+y+'" stroke="var(--gl)" stroke-width="1" opacity=".65"/>').join('')+bars+'</svg><div class="hes-chart-foot"><div><small>مجموع درآمد</small><b class="income">'+money(totalInc)+' <small>تومان</small></b></div><div><small>مجموع هزینه</small><b class="expense">'+money(totalExp)+' <small>تومان</small></b></div></div></section>';
}
function marketCard(label,value,sub){return '<div class="hes-market-card"><small>'+label+'</small><b>'+value+'</b><div class="hes-market-note">'+sub+'</div></div>'}
function setupHome(){
 const app=$('#app');if(!app)return;
 const header=app.querySelector('header'),pager=app.querySelector('.accountPager'),hero=app.querySelector('.hero'),dollar=app.querySelector('.hesDollarTile'),ai=app.querySelector('.aiCompact')?.closest('.aiCompact')?.parentElement||app.querySelector('.aiCompact')?.closest('section'),sum=app.querySelector('.sum'),chart=app.querySelector('.ch'),tiles=app.querySelector('.tiles');
 const aiNode=ai||[...app.querySelectorAll('section,button')].find(x=>x.textContent.includes('دستیار هوشمند حسابینو'));
 const aiButton=app.querySelector('.aiCompact');
 const aiExpanded=app.querySelector('.aiExpanded');
 const accounts=pager||hero;
 const originalTiles=tiles?[...tiles.querySelectorAll('button')]:[];
 let stash=$('#hes-action-stash');if(!stash){stash=document.createElement('div');stash.id='hes-action-stash';stash.hidden=true;app.appendChild(stash)}
 originalTiles.forEach(b=>{if(!stash.querySelector('[data-v="'+(b.dataset.v||'')+'"][data-a="'+(b.dataset.a||'')+'"]'))stash.appendChild(b.cloneNode(true))});
 const accountMarkup=accounts?accounts.outerHTML:'';
 const headMarkup=header?header.outerHTML:'';
 const aiMarkup=aiButton?'<section class="hes-ai">'+aiButton.outerHTML+(aiExpanded?aiExpanded.outerHTML:'')+'</section>':'';
 const sumMarkup=sum?sum.outerHTML:'';
 const chartMarkup=incomeExpenseChart();
 const p=S.px||{},goldValue=p.gold||p.g18,updated=p.updated||(typeof p.t==='number'?new Date(p.t).toLocaleString('fa-IR'):String(p.t||'')),usd=p.usd?money(p.usd)+' تومان':'برای دریافت قیمت لمس کنید',gold=goldValue?money(goldValue)+' تومان':'قیمت در دسترس نیست';
 app.innerHTML=headMarkup+
 '<section class="hes-balance-card g">'+accountMarkup+'</section>'+
 '<section class="hes-market">'+marketCard('قیمت دلار',usd,updated?'دریافت '+updated:'نرخ مرجع در انتظار دریافت')+marketCard('قیمت طلا · هر گرم ۱۸ عیار',gold,updated?'دریافت '+updated:'نرخ مرجع در انتظار دریافت')+'<div class="hes-market-refresh"><span id="hes-market-status">'+(p.freshness==='stale'?'داده ذخیره‌شده · '+(p.updated||''):(p.updated?'منبع TGJU · '+p.updated:'منبع: TGJU'))+'</span><button type="button" id="hes-market-reload">به‌روزرسانی ↻</button></div></section>'+
 aiMarkup+
 '<div class="hes-report-head"><h3>گزارش درآمد و هزینه</h3><small style="color:var(--mu)">این ماه</small></div>'+
 '<section class="hes-chart">'+sumMarkup+chartMarkup+'</section>';
 app.querySelectorAll('.hes-balance-card .heroSlide').forEach(x=>x.style.scrollSnapAlign='center');
}
function sheet(title,items){const sh=$('#sh'),ov=$('#ov');if(!sh||!ov)return;sh.innerHTML='<h2>'+title+'</h2><div class="hes-sheet-grid">'+items.map(x=>'<button data-hes-action="'+x.action+'">'+x.icon+'　'+x.label+'</button>').join('')+'</div>';sh.classList.add('o');ov.classList.add('o')}
function clickStashed(selector){const b=$('#hes-action-stash')?.querySelector(selector);if(b){b.click();return true}return false}
function showSettings(){if(typeof setSheet==='function')setSheet();syncThemeButtons()}
function syncThemeButtons(){document.querySelectorAll('[data-hes-palette]').forEach(b=>b.classList.toggle('selected',(document.documentElement.dataset.palette||'gold')===b.dataset.hesPalette))}
function setPalette(v){const p=v==='blue'?'blue':'gold';document.documentElement.dataset.palette=p;S.palette=p;save();syncThemeButtons()}
function drawNav(){
 let old=document.querySelector('body>nav');if(old)old.style.display='none';
 nav=document.querySelector('.hes-bottom-nav');if(!nav){nav=document.createElement('div');nav.className='hes-bottom-nav';const icon=(d)=>'<span class="nicon"><svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg></span>';nav.innerHTML='<div class="hes-nav-track">'+
 '<button data-hes-nav="home">'+icon('<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>')+'خانه</button>'+
 '<button data-hes-nav="accounting">'+icon('<path d="M7 3h8l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>')+'تراکنش‌ها</button>'+
 '<button data-hes-nav="reports">'+icon('<path d="M5 20V10M12 20V4M19 20v-7"/>')+'گزارش‌ها</button>'+
 '<button data-hes-nav="savings">'+icon('<path d="M4 8h16v11H4z"/><path d="M7 8V5h10v3M12 11v5m-2-2 2 2 2-2"/>')+'پس‌انداز</button>'+
 '<button data-hes-nav="bank">'+icon('<path d="m3 9 9-5 9 5M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>')+'بانک</button>'+
 '<button data-hes-nav="more">'+icon('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>')+'بیشتر</button></div>';document.body.appendChild(nav)}
 nav.querySelectorAll('[data-hes-nav]').forEach(b=>b.classList.toggle('active',b.dataset.hesNav===active));
}
function goHome(){active='home';drawNav();render()}

/* Stable horizontal swipe between primary sections; vertical scrolling remains native. */
let swipeStart=null;
const navOrder=['home','accounting','reports','savings','bank','more'];
document.addEventListener('touchstart',e=>{
 if(e.touches.length!==1||$('#sh')?.classList.contains('o')){swipeStart=null;return}
 const t=e.target;
 if(t.closest('button,a,input,select,textarea,.hes-nav-track,.tabs,.accountPager,[data-scroll-horizontal]')){swipeStart=null;return}
 swipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY};
},{passive:true});
document.addEventListener('touchend',e=>{
 if(!swipeStart||$('#sh')?.classList.contains('o')){swipeStart=null;return}
 const dx=e.changedTouches[0].clientX-swipeStart.x,dy=e.changedTouches[0].clientY-swipeStart.y;swipeStart=null;
 if(Math.abs(dx)<72||Math.abs(dy)>48)return;
 const i=navOrder.indexOf(active),next=Math.max(0,Math.min(navOrder.length-1,i+(dx<0?1:-1)));
 if(next!==i)route(navOrder[next]);
},{passive:true});


const bankSections=[['accounts','▣','حساب‌ها'],['checks','▤','چک‌ها'],['installments','◷','اقساط']];
function decorateBankSection(activeKey){
 const sh=$('#sh');if(!sh)return;
 sh.querySelector('.hes-bank-tabs')?.remove();
 const nav=document.createElement('div');nav.className='hes-bank-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','بخش‌های بانکی');
 nav.innerHTML=bankSections.map(([k,ico,label])=>'<button type="button" role="tab" aria-selected="'+(k===activeKey)+'" class="'+(k===activeKey?'active':'')+'" data-hes-bank-section="'+k+'"><span aria-hidden="true">'+ico+'</span> '+label+'</button>').join('');
 const h=sh.querySelector('h2');if(h)h.insertAdjacentElement('afterend',nav);else sh.prepend(nav);
}
function openBankSection(key){
 if(key==='checks'){if(typeof chqSheet==='function')chqSheet();else return}
 else if(key==='installments'){if(typeof listSheet==='function')listSheet('ins');else return}
 else {if(typeof bankSheet==='function')bankSheet();else return;key='accounts'}
 const sh=$('#sh');if(!sh)return;
 sh.classList.add('hes-bank-fullscreen');
 decorateBankSection(key);
 if(!sh.querySelector('[data-hes-bank-close]')){
  const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='hes-bank-close';closeBtn.dataset.hesBankClose='1';closeBtn.setAttribute('aria-label','بستن صفحه بانک');closeBtn.textContent='×';sh.prepend(closeBtn);
 }
}



function hesLegacyAction(action,key,id){const b=document.createElement('button');b.type='button';b.hidden=true;b.dataset.a=action;if(key)b.dataset.k=key;if(id)b.dataset.i=id;document.body.appendChild(b);b.click();b.remove();}
function accountingHub(){
 const tx=Array.isArray(S.tx)?S.tx:[];
 const inc=tx.filter(x=>x.k==='inc'&&x.d===D()).reduce((n,x)=>n+(Number(x.a)||0),0);
 const exp=tx.filter(x=>x.k==='exp'&&x.d===D()).reduce((n,x)=>n+(Number(x.a)||0),0);
 const actions=[
  ['ledger','🧾','ریز تراکنش‌های روزانه','درآمد و هزینه با ساعت دقیق'],
  ['coworkers','🤝','همکاران','حساب مستقل، سهم و تسویه'],
  ['debt','⚖️','طلب و بدهی‌ها','سررسید، پرداخت جزئی و مانده'],
  ['bank-ledger','🏦','ریز تراکنش‌های بانکی','واریز، برداشت و انتقال حساب‌ها'],
  ['day','🕒','حساب روزانه','مرور کامل دریافت و پرداخت روز'],
  ['cash','💵','صندوق و بستن روز','موجودی نقدی و ثبت بستن صندوق'],
  ['due','🔔','سررسید و یادآوری‌ها','اقساط و طلب‌وبدهی‌های موعددار'],
  ['reports','📊','گزارش و خروجی مالی','گزارش دوره‌ای، Excel و PDF']
 ];
 const app=$('#app');if(!app)return;
 app.innerHTML='<section class="hes-accounting">'+
 '<div class="hes-accounting-head"><div><h2>حساب‌کتاب</h2><p>'+ (typeof jf==='function'?jf(D(),{weekday:'long',day:'numeric',month:'long'}):D()) +' · نمای مالی امروز</p></div><button class="hes-accounting-back" data-hes-action="home">خانه</button></div>'+
 '<div class="hes-accounting-total"><div><small>درآمد امروز</small><b style="color:var(--gr)">'+money(inc)+' تومان</b></div><div><small>هزینه امروز</small><b style="color:var(--rd)">'+money(exp)+' تومان</b></div></div>'+
 '<div class="hes-accounting-section">مدیریت مالی</div><div class="hes-accounting-actions">'+actions.map(x=>'<button class="hes-accounting-link" data-hes-action="'+x[0]+'"><span class="ico">'+x[1]+'</span><span class="copy"><b>'+x[2]+'</b><small>'+x[3]+'</small></span><span class="arr">‹</span></button>').join('')+'</div>'+
 '<div class="hes-accounting-section">دسترسی سریع</div><div class="hes-accounting-list">'+
 '<button data-hes-action="bank"><span class="ico">🏛️</span><span>مدیریت حساب‌های بانکی<small>موجودی، حساب‌ها، چک و اقساط</small></span><span>‹</span></button>'+
 '<button data-hes-action="add-income"><span class="ico">＋</span><span>ثبت درآمد جدید<small>ثبت در دفتر کل فقط یک‌بار</small></span><span>‹</span></button>'+
 '<button data-hes-action="add-expense"><span class="ico">－</span><span>ثبت هزینه جدید<small>با انتخاب حساب و زمان دقیق</small></span><span>‹</span></button>'+
 '<button data-hes-action="export-csv"><span class="ico">📥</span><span>دریافت فایل Excel / CSV<small>خروجی قابل بازشدن در اکسل</small></span><span>‹</span></button>'+
 '<button data-hes-action="print-pdf"><span class="ico">📄</span><span>چاپ یا ذخیره PDF<small>گزارش قابل چاپ و ذخیره</small></span><span>‹</span></button>'+
 '</div></section>';
 active='accounting';drawNav();
}
function bankLedgerSheet(){
 const accounts=typeof ACCS==='function'?ACCS():(S.ba||[]);
 const ids=new Set(accounts.map(a=>String(a.id)));
 const rows=(S.tx||[]).filter(x=>(x.k==='inc'||x.k==='exp')&&x.acc&&ids.has(String(x.acc))).map(x=>({date:x.d||'',at:x.at||x.timestamp||'',title:x.t||'تراکنش بانکی',amount:Number(x.a)||0,kind:x.k,account:accounts.find(a=>String(a.id)===String(x.acc))?.n||'حساب بانکی'}));
 const transfers=(typeof TFS==='function'?TFS():(S.tf||[])).map(x=>({date:x.d||'',at:x.at||'',title:'انتقال بین حساب‌ها',amount:Number(x.a)||0,kind:'transfer',account:(accounts.find(a=>String(a.id)===String(x.f))?.n||'مبدأ')+' ← '+(accounts.find(a=>String(a.id)===String(x.t))?.n||'مقصد')}));
 const all=rows.concat(transfers).sort((a,b)=>String(b.date+' '+b.at).localeCompare(String(a.date+' '+a.at)));
 const html=all.length?all.map(x=>'<div class="hes-bank-ledger-row"><b>'+esc(x.title)+' · '+esc(x.account)+'</b><strong style="color:'+(x.kind==='inc'?'var(--gr)':x.kind==='exp'?'var(--rd)':'var(--pr)')+'">'+(x.kind==='inc'?'+':x.kind==='exp'?'−':'')+money(x.amount)+' تومان</strong><small>'+esc(typeof jf==='function'?jf(x.date):x.date)+' · '+(x.at?esc(new Date(x.at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})):'زمان دقیق ثبت نشده')+'</small><small>'+(x.kind==='inc'?'واریز':x.kind==='exp'?'برداشت':'انتقال داخلی')+'</small></div>').join(''):'<div class="empty">تراکنش بانکی ثبت‌شده‌ای وجود ندارد.</div>';
 open('<div class="hes-bank-ledger"><h2>ریز تراکنش‌های بانکی</h2><p style="color:var(--mu);font-size:11px">تراکنش‌های متصل به حساب بانکی و انتقال‌های داخلی · جدیدترین اول</p><div class="hes-accounting-list">'+html+'</div><button class="btn" style="margin-top:12px" data-hes-action="bank">مدیریت حساب‌ها و چک‌ها</button></div>');
}
function dueSheet(){
 const today=D(),limit=D(30);
 const items=(S.tx||[]).filter(x=>{const due=x.k==='ins'?x.d:x.k==='debt'?x.due:'';return (x.k==='debt'||x.k==='ins')&&due&&due<=limit&&((x.k==='ins')||!x.paid||Number(x.paid)<Number(x.a));}).map(x=>({...x,hesDue:x.k==='ins'?x.d:x.due})).sort((a,b)=>String(a.hesDue).localeCompare(String(b.hesDue)));
 const html=items.length?items.map(x=>'<div class="hes-bank-ledger-row"><b>'+esc(x.t||'بدون عنوان')+' · '+esc(x.k==='ins'?'قسط':'طلب و بدهی')+'</b><strong>'+money(x.k==='debt'&&typeof dr==='function'?dr(x):x.a)+' تومان</strong><small>سررسید: '+esc(typeof jf==='function'?jf(x.hesDue):x.hesDue)+'</small><small style="color:'+(x.hesDue<today?'var(--rd)':'var(--mu)')+'">'+(x.hesDue<today?'سررسید گذشته':x.hesDue===today?'سررسید امروز':'سررسید پیش‌رو')+'</small></div>').join(''):'<div class="empty">تا ۳۰ روز آینده سررسید ثبت‌شده‌ای وجود ندارد.</div>';
 open('<h2>سررسید و یادآوری‌ها</h2><div class="hes-accounting-list">'+html+'</div><button class="btn" style="margin-top:12px" data-hes-action="debt">مدیریت طلب و بدهی</button><button class="btn" style="margin-top:8px;background:var(--pr)" data-hes-action="installments">مدیریت اقساط</button>');
}
function exportFinanceCsv(){
 const rows=[['نوع','شرح','مبلغ تومان','تاریخ','ساعت','حساب']];
 (S.tx||[]).filter(x=>x.k==='inc'||x.k==='exp').forEach(x=>{const a=(typeof ACCS==='function'?ACCS():S.ba||[]).find(z=>String(z.id)===String(x.acc));rows.push([x.k==='inc'?'درآمد':'هزینه',x.t||'',Number(x.a)||0,x.d||'',x.at?new Date(x.at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'',a?.n||'']);});
 const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hesabino-finance-'+D()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function printFinanceReport(){
 const rows=(S.tx||[]).filter(x=>x.k==='inc'||x.k==='exp').sort((a,b)=>String(b.d).localeCompare(String(a.d))).map(x=>'<tr><td>'+esc(x.k==='inc'?'درآمد':'هزینه')+'</td><td>'+esc(x.t||'')+'</td><td>'+money(x.a)+'</td><td>'+esc(typeof jf==='function'?jf(x.d):x.d)+'</td><td>'+esc(x.at?new Date(x.at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—')+'</td></tr>').join('');
 const w=window.open('','_blank');if(!w){if(typeof toast==='function')toast('اجازه بازشدن پنجره چاپ را بده');return;}
 w.document.write('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>گزارش مالی حسابینو</title><style>body{font-family:Tahoma,sans-serif;padding:24px;color:#17233b}h2{margin-bottom:4px}small{color:#667}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border-bottom:1px solid #ddd;padding:9px;text-align:right;font-size:12px}</style><h2>گزارش مالی حسابینو</h2><small>تاریخ تهیه: '+esc(typeof jf==='function'?jf(D()):D())+'</small><table><thead><tr><th>نوع</th><th>شرح</th><th>مبلغ تومان</th><th>تاریخ</th><th>ساعت</th></tr></thead><tbody>'+rows+'</tbody></table><script>window.onload=()=>window.print()<\/script></html>');
 w.document.close();
}

function moreHub(){
 sheet('همه امکانات حسابینو',[
  {action:'bank',icon:'🏦',label:'حساب‌های بانکی'},
  {action:'checks',icon:'🧾',label:'چک‌ها'},
  {action:'installments',icon:'📅',label:'اقساط'},
  {action:'savings',icon:'💰',label:'پس‌انداز'},
  {action:'market',icon:'💱',label:'قیمت دلار و طلا'},
  {action:'vault',icon:'🗄️',label:'گاو صندوق'},
  {action:'backup',icon:'💾',label:'پشتیبان‌گیری و بازیابی'},
  {action:'day',icon:'🕒',label:'حساب روزانه'},
  {action:'cash',icon:'💵',label:'بستن صندوق'},
  {action:'vpn',icon:'🛡️',label:'پنل فروش VPN'},
  {action:'sms',icon:'📨',label:'پیامک بانک'},
  {action:'telegram',icon:'✈️',label:'تلگرام و گزارش شبانه'},
  {action:'settings',icon:'⚙️',label:'تنظیمات'}
 ]);
}
function route(name){
 $('#sh')?.classList.remove('o','hes-bank-fullscreen');$('#ov')?.classList.remove('o');
 active=name;drawNav();
 if(name==='home'){goHome();return}
 if(name==='accounting'){accountingHub();return}
 if(name==='bank'){openBankSection('accounts');return}
 if(name==='reports'){if(typeof repSheet==='function')repSheet();return}
 if(name==='savings'){if(typeof listSheet==='function')listSheet('sav');return}
 if(name==='more'){moreHub();return}
}
document.addEventListener('click',e=>{
 const bankClose=e.target.closest('[data-hes-bank-close]');if(bankClose){e.preventDefault();$('#sh')?.classList.remove('hes-bank-fullscreen','o');$('#ov')?.classList.remove('o');return}
 const bs=e.target.closest('[data-hes-bank-section]');if(bs){e.preventDefault();openBankSection(bs.dataset.hesBankSection);return}
 const n=e.target.closest('[data-hes-nav]');if(n){e.preventDefault();route(n.dataset.hesNav);return}
 const a=e.target.closest('[data-hes-action]');if(a){const k=a.dataset.hesAction;$('#ov')?.classList.remove('o');$('#sh')?.classList.remove('o');
 if(k==='home'){goHome();return}
 if(k==='ledger'){if(typeof window.HesabinoTransactions!=='undefined')window.HesabinoTransactions.open();else if(typeof listSheet==='function')listSheet('all');return}
 if(k==='bank-ledger'){bankLedgerSheet();return}
 if(k==='due'){dueSheet();return}
 if(k==='add-income'){addSheet('inc');return}
 if(k==='add-expense'){addSheet('exp');return}
 if(k==='export-csv'){exportFinanceCsv();return}
 if(k==='print-pdf'){printFinanceReport();return}
 if(k==='installments'){if(typeof listSheet==='function')listSheet('ins');return}
 if(k==='backup'){if(typeof window.hesabinoOpenBackup==='function')window.hesabinoOpenBackup();else if(typeof window.backupOnlyHTML==='function'){const sh=$('#sh'),ov=$('#ov');sh.innerHTML='<h2>پشتیبان‌گیری و بازیابی</h2>'+window.backupOnlyHTML();sh.classList.add('o');ov.classList.add('o')}return}
 if(k==='privacy'){if(typeof setSheet==='function')setSheet();return}
 if(k==='debt'){debtSheet();return}
 if(k==='coworkers'){colSheet();return}
 if(k==='savings'){if(typeof listSheet==='function')listSheet('sav');return}
 if(k==='reports'){if(typeof repSheet==='function')repSheet();return}
 if(k==='market'){refreshHesMarket().then(()=>{if(typeof pxSheet==='function')pxSheet()});return}
 if(k==='day'){if(typeof daySheet==='function')daySheet(D());return}
 if(k==='cash'){if(typeof cashSheet==='function')cashSheet();return}
 if(k==='settings'){showSettings();return}
 if(k==='bank'){openBankSection('accounts');return}
 if(k==='checks'){openBankSection('checks');return}
 if(k==='installments'){openBankSection('installments');return}
 if(k==='vault'){if(typeof window.hesSafeOpen==='function')window.hesSafeOpen();else if(!clickStashed('[data-v="safe"]'))toast('گاو صندوق در حال بارگذاری است');return}
 if(k==='safe'){if(typeof window.hesSafeOpen==='function')window.hesSafeOpen();else if(!clickStashed('[data-v="safe"]'))toast('گاو صندوق در حال بارگذاری است');return}
 if(k==='telegram'){if(!clickStashed('[data-v="tg"]'))toast('بخش تلگرام در دسترس نیست');return}
 if(k==='sms'){if(!clickStashed('[data-v="sms"]'))toast('بخش پیامک در دسترس نیست');return}
 if(k==='vpn'){if(typeof vpn==='function'){if(typeof VT!=='undefined')VT='dash';vpn();}else if(!clickStashed('[data-v="open"]'))toast('پنل VPN در دسترس نیست');return}
 if(k==='more'){moreHub();return}

 }
 const p=e.target.closest('[data-hes-palette]');if(p){setPalette(p.dataset.hesPalette);return}
},true);
const oldSetSheet=window.setSheet;
if(typeof oldSetSheet==='function'&&!oldSetSheet.__hesPalette){window.setSheet=function(){oldSetSheet();const sh=$('#sh');if(sh&&!sh.querySelector('[data-hes-palette]')){const box=document.createElement('div');box.innerHTML='<h3 style="font-size:14px;margin:14px 0 7px">رنگ‌بندی حسابینو</h3><div class="hes-theme-row"><button data-hes-palette="gold">سفید و طلایی</button><button data-hes-palette="blue">سرمه‌ای و طلایی</button></div>';sh.appendChild(box);syncThemeButtons()}};window.setSheet.__hesPalette=true}

// TGJU market feed. TGJU quotes Iranian market prices in Rial; the app displays Toman.
let hesMarketBusy=false,hesMarketTimer=null;
const TGJU_FEED='https://hesabino-telegram-cloud.aliboysad2021.workers.dev/market';
async function readTGJUFeed(){
 const response=await fetch(TGJU_FEED,{method:'GET',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000)});
 const payload=await response.json();
 if(!response.ok||payload?.ok!==true||!payload?.prices)throw new Error(payload?.error||'tgju_feed_invalid');
 const usd=Number(payload.prices.usd)||0,gold=Number(payload.prices.gold18)||0;
 if(!(usd>0&&gold>0))throw new Error('tgju_core_price_missing');
 return {usd,gold,eur:Number(payload.prices.eur)||0,coin:Number(payload.prices.coin)||0,half:Number(payload.prices.half)||0,quarter:Number(payload.prices.quarter)||0,stale:!!payload.stale,fetchedAt:payload.fetchedAt,sourceTimes:payload.marketTimes||{}};
}
function marketStamp(t){const d=new Date(t||Date.now());return Number.isNaN(d.getTime())?new Date().toLocaleString('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}):d.toLocaleString('fa-IR-u-ca-persian',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tehran'})}
async function refreshHesMarket(){
 if(hesMarketBusy)return;hesMarketBusy=true;
 const status=document.querySelector('#hes-market-status'),btn=document.querySelector('#hes-market-reload');
 if(status)status.textContent='در حال دریافت قیمت و تاریخ به‌روزرسانی از TGJU…';if(btn)btn.classList.add('loading');
 try{
  const feed=await readTGJUFeed(),received=Date.now(),sourceTimes=[feed.sourceTimes.usd,feed.sourceTimes.gold18].filter(Boolean),stamp=Date.parse(feed.fetchedAt)||received,date=marketStamp(stamp);
  S.px=S.px||{};
  S.px.usd=feed.usd;S.px.gold=feed.gold;S.px.g18=feed.gold;S.px.eur=feed.eur;S.px.sekkeh=feed.coin;S.px.nim=feed.half;S.px.rob=feed.quarter;
  S.px.t=stamp;S.px.gold_t=stamp;S.px.updated=date;S.px.fetchedAt=stamp;
  S.px.source='TGJU';S.px.sourceTime=sourceTimes.join(' / ');S.px.stale=feed.stale;S.px.freshness=feed.stale?'stale':'live';
  try{localStorage.setItem('hesabino-market-last',JSON.stringify({usd:S.px.usd,gold:S.px.gold,t:stamp,updated:date,fetchedAt:stamp,source:'TGJU',sourceTime:S.px.sourceTime,freshness:S.px.freshness}))}catch(_){}
  if(typeof save==='function')save();setupHome();
  const st=document.querySelector('#hes-market-status');
  if(st)st.textContent=(feed.stale?'آخرین داده ذخیره‌شده TGJU · ':'منبع TGJU · ')+(S.px.sourceTime?'زمان ثبت منبع: '+S.px.sourceTime+' · ':'')+(feed.stale?'آخرین دریافت موفق: ':'تاریخ دریافت: ')+date;
 }catch(err){
  const age=S.px&&S.px.fetchedAt?Date.now()-S.px.fetchedAt:Infinity;
  if(S.px&&S.px.updated){S.px.freshness=age>120000?'stale':(S.px.freshness||'unknown');setupHome()}
  const st=document.querySelector('#hes-market-status');
  if(st)st.textContent=S.px&&S.px.updated?'دریافت تازه از TGJU ناموفق · آخرین داده '+(S.px.source||'ذخیره‌شده')+' در '+S.px.updated:'اتصال به TGJU برقرار نشد؛ قیمت زنده نمایش داده نمی‌شود';
 }finally{hesMarketBusy=false;const b=document.querySelector('#hes-market-reload');if(b)b.classList.remove('loading')}
}
window.refreshHesMarket=refreshHesMarket;
document.addEventListener('click',e=>{if(e.target.closest('#hes-market-reload')){e.preventDefault();refreshHesMarket()}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v="pxr"]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 refreshHesMarket().then(()=>{if(typeof pxSheet==='function')pxSheet()});
},true);
let hesSeenIncomeIds=new Set((S.tx||[]).filter(x=>x.k==='inc').map(x=>String(x.id)));
function hesDepositAlert(){
 const fresh=(S.tx||[]).filter(x=>x.k==='inc'&&!hesSeenIncomeIds.has(String(x.id)));
 (S.tx||[]).filter(x=>x.k==='inc').forEach(x=>hesSeenIncomeIds.add(String(x.id)));
 if(!fresh.length)return;
 const bell=document.querySelector('#app header [data-v="bell"]');
 if(bell){bell.classList.remove('hes-bell-ring');void bell.offsetWidth;bell.classList.add('hes-bell-ring');setTimeout(()=>bell.classList.remove('hes-bell-ring'),1900)}
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(AC){const ctx=new AC(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(880,ctx.currentTime);osc.frequency.setValueAtTime(1174,ctx.currentTime+.12);gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.42);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.44);osc.onended=()=>ctx.close()}
 }catch(_){}
}
const oldRender=render;render=function(){oldRender();setupHome();drawNav();hesDepositAlert()};

if(!S.palette)S.palette='gold';document.documentElement.dataset.palette=S.palette;
render();
refreshHesMarket();
hesMarketTimer=setInterval(()=>{if(!document.hidden)refreshHesMarket()},60000);
window.addEventListener('online',refreshHesMarket);

/* Hesabino v122: clear, premium dual palettes — champagne white + midnight navy */
(()=>{const st=document.createElement('style');st.id='hesabino-v122-palettes';st.textContent=`
html[data-palette="gold"]{--bg1:#f6f2e9!important;--bg2:#fffdf8!important;--g:rgba(255,255,255,.78)!important;--gl:rgba(190,157,91,.25)!important;--tx:#30291d!important;--mu:#786e5d!important;--pr:#a77c2c!important;--gr:#16856a!important;--rd:#d34f61!important;--or:#ad7b28!important;--hero1:#fffdf8!important;--hero2:#f0e4c9!important;--surface:#fffdf8!important;--line:rgba(167,124,44,.16)!important;--sh:0 12px 30px rgba(107,83,39,.09)!important;color-scheme:light}
html[data-palette="gold"] body{background:radial-gradient(ellipse at 92% -8%,rgba(224,195,135,.22),transparent 44%),radial-gradient(ellipse at 0 42%,rgba(255,255,255,.9),transparent 48%),linear-gradient(180deg,#f6f2e9,#fffdf8)!important}
html[data-palette="gold"] .hero,html[data-palette="gold"] .hes-balance-card .hero{color:#3a2d18!important;background:linear-gradient(135deg,rgba(255,255,255,.96),rgba(239,225,194,.88))!important;border:1px solid rgba(176,137,62,.32)!important;box-shadow:0 16px 36px rgba(142,111,53,.13),inset 0 1px 0 #fff!important}
html[data-palette="gold"] .hero .date,html[data-palette="gold"] .hero .sub,html[data-palette="gold"] .hes-balance-card .hero .date,html[data-palette="gold"] .hes-balance-card .hero .sub{color:#786747!important;opacity:1!important}
html[data-palette="gold"] .hero .sel{color:#49391e!important;background:rgba(255,255,255,.72)!important;border-color:rgba(176,137,62,.28)!important}
html[data-palette="gold"] .hero .st{color:#44351d!important;background:rgba(255,255,255,.58)!important;border-color:rgba(176,137,62,.2)!important}
html[data-palette="gold"] .hero .st i,html[data-palette="gold"] .hero .st span{color:#786747!important;opacity:1!important}
html[data-palette="gold"] .hes-bottom-nav{background:rgba(255,253,248,.88)!important;border-color:rgba(176,137,62,.22)!important}
html[data-palette="gold"] .hes-bottom-nav button.active{color:#93691f!important;background:rgba(208,174,107,.18)!important}
html[data-palette="gold"] .btn,html[data-palette="gold"] .tabs button.on{background:linear-gradient(135deg,#b68b3b,#d8b96f)!important;color:#fff!important;border-color:#c49c50!important}
html[data-palette="blue"]{--bg1:#0c1729!important;--bg2:#13233a!important;--g:rgba(25,43,67,.82)!important;--gl:rgba(221,190,126,.19)!important;--tx:#f5f0e6!important;--mu:#b8b0a0!important;--pr:#e0bd72!important;--gr:#54d5ae!important;--rd:#ff8291!important;--or:#e0bd72!important;--hero1:#152943!important;--hero2:#263f5e!important;--surface:#192b43!important;--line:rgba(221,190,126,.15)!important;--sh:0 16px 38px rgba(0,0,0,.26)!important;color-scheme:dark}
html[data-palette="blue"] body{background:radial-gradient(ellipse at 92% -8%,rgba(65,111,164,.25),transparent 46%),linear-gradient(180deg,#0c1729,#13233a)!important}
html[data-palette="blue"] .hero,html[data-palette="blue"] .hes-balance-card .hero{color:#fff8e9!important;background:linear-gradient(135deg,#172b45,#294666)!important;border:1px solid rgba(224,189,114,.25)!important;box-shadow:0 16px 38px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.12)!important}
html[data-palette="blue"] .hero .date,html[data-palette="blue"] .hero .sub{color:#d7cdb8!important;opacity:1!important}
html[data-palette="blue"] .btn,html[data-palette="blue"] .tabs button.on{background:linear-gradient(135deg,#9b7535,#d6b66e)!important;color:#171c25!important;border-color:#c49c50!important}
html[data-palette="blue"] .hes-bottom-nav{background:rgba(18,34,54,.9)!important;border-color:rgba(221,190,126,.2)!important}
html[data-palette="blue"] .hes-bottom-nav button.active{color:#e6c982!important;background:rgba(224,189,114,.13)!important}
html[data-palette="gold"] .item,html[data-palette="gold"] .tile,html[data-palette="gold"] .sum,html[data-palette="gold"] .ch,html[data-palette="gold"] .set{border-color:rgba(190,157,91,.2)!important}
`;document.head.appendChild(st)})();
})();
