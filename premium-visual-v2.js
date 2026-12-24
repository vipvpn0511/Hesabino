/* Hesabino visual assistant enhancements v2 — presentation only */
(()=>{'use strict';
if(window.__hesVisualV2)return;window.__hesVisualV2=true;
const addAssistantDecor=()=>{
 const chat=document.getElementById('hes-ai-chat');
 const sheet=document.getElementById('sh');
 if(!chat||!sheet||sheet.dataset.hesAiDecor==='1')return;
 sheet.dataset.hesAiDecor='1';
 const orb=document.createElement('div');orb.id='hes-ai-orb';orb.setAttribute('aria-hidden','true');
 const title=sheet.querySelector('h2');if(title)title.insertAdjacentElement('afterend',orb);
 const q=document.createElement('div');q.className='hes-ai-prompts';
 q.innerHTML='<button type="button" data-hes-ai-prompt="آیا با موجودی فعلی می‌توانم برای خرید برنامه‌ریزی کنم؟">💡 برای خرید برنامه‌ریزی کن</button><button type="button" data-hes-ai-prompt="هزینه‌های این ماه را تحلیل کن و راهکار بده">📊 تحلیل هزینه‌های من</button><button type="button" data-hes-ai-prompt="چطور می‌توانم این ماه بیشتر پس‌انداز کنم؟">✨ پیشنهاد پس‌انداز</button><button type="button" data-hes-ai-prompt="وضعیت مالی من را خلاصه کن">🧭 خلاصه وضعیت مالی</button>';
 chat.insertAdjacentElement('afterend',q);
};
const mo=new MutationObserver(addAssistantDecor);
const start=()=>{const sh=document.getElementById('sh');if(sh)mo.observe(sh,{childList:true,subtree:true});addAssistantDecor()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
document.addEventListener('click',e=>{
 const p=e.target.closest('[data-hes-ai-prompt]');if(!p)return;
 const input=document.getElementById('hes-ai-question');if(!input)return;
 input.value=p.dataset.hesAiPrompt;input.focus();
},true);
})();
