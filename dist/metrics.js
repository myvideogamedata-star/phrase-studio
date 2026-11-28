// Only event names enter the queue. Media, transcript text and project names stay local.
window.dataLayer=window.dataLayer||[];
window.shortAgentsEvent=name=>window.dataLayer.push({event:name});
document.addEventListener('click',e=>{
  if(e.target.closest('a[href*="editor.html"]'))window.shortAgentsEvent('generator_cta_click');
});
try{
  if(!sessionStorage.getItem('sa-session')){
    if(localStorage.getItem('sa-visited'))window.shortAgentsEvent('return_visit');
    localStorage.setItem('sa-visited','1');sessionStorage.setItem('sa-session','1');
  }
}catch{}
fetch('/metrics-config.json').then(r=>r.json()).then(({measurementId:id})=>{
  if(!/^G-[A-Z0-9]+$/.test(id)||navigator.globalPrivacyControl)return;
  const queued=window.dataLayer.filter(item=>typeof item.event==='string');
  function gtag(){window.dataLayer.push(arguments)}
  gtag('js',new Date());gtag('config',id);
  window.shortAgentsEvent=name=>gtag('event',name);
  queued.forEach(item=>window.shortAgentsEvent(item.event));
  const tag=document.createElement('script');tag.async=true;
  tag.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(tag);
}).catch(()=>{});
