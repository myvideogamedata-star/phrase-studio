import clips from './reels/data.mjs';
import {library} from './library.mjs';
import {paint,font} from './arrangements.mjs';
const $=s=>document.querySelector(s), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let position=clips.findIndex(clip=>clip.scene==="New York"),muted=true,paused=reduced,raf=0,inView=true;
const cards=Array.from({length:clips.length*2},(_,i)=>{
 const k=i%clips.length,c=clips[k],s=library.find(p=>p.name===c.style),card=document.createElement('button'),v=document.createElement('video'),canvas=document.createElement('canvas');
 card.type='button';card.setAttribute('aria-label','Preview '+c.style+' captions · '+c.scene);card.className='reelCard';card.onclick=()=>{paused=false;select(i===position?1:i-position)};v.playsInline=true;v.muted=true;v.preload='none';v.poster='reels/'+k+'.jpg';v.src='reels/'+k+'.mp4';canvas.width=384;canvas.height=684;card.append(v,canvas);$('.cards').append(card);
 function draw(time){const ctx=canvas.getContext('2d');ctx.clearRect(0,0,384,684);const group=c.groups.find(g=>time>=g.words[0].timestamp[0]&&time<g.words.at(-1).timestamp[1]);if(!group)return;paint(ctx,384,684,s.art,group,time,{overall:s.overall/100,focusSize:s.focusSize/100,normalSize:s.normalSize/100,focusAlpha:1,normalAlpha:1,focusColor:s.art.color,normalColor:s.normalColor,accentColor:s.accentColor,tint:s.tint,motion:'none',effects:s.roles,end:group.words.at(-1).timestamp[1]})}
 const poster=()=>draw(c.groups[0].words.at(-1).timestamp[0]+.12);poster();Promise.all([s.art.focus,s.art.normal].map(f=>document.fonts.load(font(f,42)))).then(()=>{if(v.paused)poster()});
 return {card,v,draw,poster,c};
});
const current=()=>cards[position];
function tick(){const {v}=current();for(const item of cards)if(!item.v.paused)item.draw(item.v.currentTime);if(!v.paused)raf=requestAnimationFrame(tick)}
function playback(){const {v}=current();for(const item of cards){if(item.v===v)continue;item.v.muted=true;item.v.loop=true;if(!paused&&inView&&Math.abs(Number(item.card.style.getPropertyValue('--offset')))<=2)item.v.play().catch(()=>{});else item.v.pause()}v.loop=false;cancelAnimationFrame(raf);if(paused||!inView){v.pause()}else{v.play().then(()=>{if(v===current().v){cancelAnimationFrame(raf);tick()}}).catch(()=>{if(v===current().v&&inView){paused=true;buttons()}})}buttons()}
function buttons(){$('#playReel').textContent=paused?'Play':'Pause';$('#audioReel').textContent=muted?'Sound off':'Sound on';$('#audioReel').setAttribute('aria-pressed',String(!muted))}
function select(dir){const old=current();old.v.onended=null;old.v.pause();old.v.muted=true;old.poster();position=(position+dir+cards.length)%cards.length;
 cards.forEach(({card},i)=>{let offset=(i-position+cards.length+3)%cards.length-3;card.style.setProperty('--offset',offset);card.classList.toggle('center',offset===0);card.tabIndex=Math.abs(offset)<=2?0:-1;card.setAttribute('aria-label',offset===0?'Preview next video':'Preview '+clips[i%clips.length].scene);card.style.visibility=Math.abs(offset)>3?'hidden':'visible'});
 const {v,c}=current();v.currentTime=0;v.muted=muted;v.onended=()=>select(1);$('#activeName').textContent=c.style;v.setAttribute('aria-label',c.scene+' — '+c.groups.flatMap(g=>g.words).map(w=>w.text).join(' '));playback()}
$('#backReel').onclick=()=>select(-1);$('#nextReel').onclick=()=>select(1);$('#audioReel').onclick=()=>{muted=!muted;current().v.muted=muted;buttons()};$('#playReel').onclick=()=>{paused=!paused;playback()};
new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;playback()}).observe($('.runway'));
const split=$('#compareSplit');
function setSplit(){
  $('.runway').style.setProperty('--raw',split.value+'%');
  split.setAttribute('aria-valuetext',split.value+' percent raw footage');
}
split.oninput=setSplit;setSplit();
select(0);
