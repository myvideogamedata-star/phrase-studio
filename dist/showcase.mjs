import {library} from './library.mjs';
import {paint,font,sampleGroup} from './arrangements.mjs';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch{return []}};
const favKey='phrase-favorites',recentKey='phrase-recent';
function preview(canvas,s){
 const g=sampleGroup(s.art),a={...s.art,position:.52},ctx=canvas.getContext('2d');let frame;
 function render(t){ctx.fillStyle='#181a18';ctx.fillRect(0,0,640,320);paint(ctx,640,320,a,g,t,{overall:1.18,focusSize:1,normalSize:1,focusAlpha:1,normalAlpha:1,focusColor:a.color,normalColor:s.normalColor,accentColor:s.accentColor,tint:s.tint,motion:'none',effects:s.roles,end:g.words.at(-1).timestamp[1]+.5})}
 const still=()=>render(g.words.at(-1).timestamp[0]+.22);
 const play=()=>{cancelAnimationFrame(frame);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return still();const start=performance.now();function tick(now){if(!canvas.isConnected)return;const t=(now-start)/1000;render(t);if(t<g.words.at(-1).timestamp[0]+.3)frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick)};
 canvas.width=640;canvas.height=320;still();Promise.all([a.focus,a.normal].map(f=>document.fonts.load(font(f,48)))).then(still);canvas.onpointerenter=play;return play;
}
const hero=document.querySelector('#demoCanvas');if(hero){let i=0;function show(){const s=library[[12,20,21,35][i]];document.querySelector('#demoName').textContent=s.name;preview(hero,s)()}show();document.querySelector('#nextDemo').onclick=()=>{i=(i+1)%4;show()}}
for(const grid of document.querySelectorAll('[data-gallery]')){
 const full=grid.dataset.gallery==='all',list=full?library:[library[12],library[21],library[40]];
 function display(){grid.replaceChildren();const q=document.querySelector('#query')?.value.toLowerCase()||'',category=document.querySelector('#category')?.value||'All';
 for(const s of list.filter(s=>(s.name+' '+s.category).toLowerCase().includes(q)&&(category==='All'||category===s.category||category==='Favorites'&&read(favKey).includes(s.name)||category==='Recently used'&&read(recentKey).includes(s.name)))){
 const card=document.createElement('article');card.className='tile stylecard';const c=document.createElement('canvas');c.className='sample';c.setAttribute('aria-label',s.name+' caption preview');const link=document.createElement('a');link.href='editor.html?style='+encodeURIComponent(s.name);link.textContent=s.name+' ↗';card.append(c,link);if(full){const b=document.createElement('button');b.textContent=read(favKey).includes(s.name)?'★':'☆';b.setAttribute('aria-label','Toggle favorite '+s.name);b.onclick=()=>{const current=read(favKey);try{localStorage.setItem(favKey,JSON.stringify(current.includes(s.name)?current.filter(n=>n!==s.name):[...current,s.name]))}catch{}display()};card.append(b)}grid.append(card);const play=preview(c,s);link.onfocus=play}
 if(!grid.children.length)grid.textContent='No matching styles.'}
 if(full){const sel=document.querySelector('#category');for(const cat of ['Favorites','Recently used',...new Set(library.map(s=>s.category))])sel.add(new Option(cat));sel.onchange=display;document.querySelector('#query').oninput=display}display()
}
const search=document.querySelector('#articles');if(search){const cat=document.querySelector('#articleCat');function filter(){for(const card of document.querySelectorAll('[data-topic]'))card.hidden=!(card.textContent.toLowerCase().includes(search.value.toLowerCase())&&(cat.value==='All'||cat.value===card.dataset.topic))}search.oninput=filter;cat.onchange=filter}
