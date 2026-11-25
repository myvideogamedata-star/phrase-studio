export const entrance='None|Soft Slide Up|Soft Slide Down|Slide Left|Slide Right|Staggered Letter Rise|Staggered Word Rise|Soft Horizontal Wipe|Soft Vertical Wipe|Masked Slide Up|Masked Slide Down|Blur Reveal|Blur Slide|Soft Fade|Scale Reveal|Elastic Pop|Cinematic Zoom|Tracking Reveal|Center-Out Reveal|Diagonal Reveal|Handwriting Reveal'.split('|');
export const emphasis='None|Soft Punch|Bold Punch|Color Sweep|Glow Pulse|Active Box|Pill Expand|Underline Draw|Marker Highlight|Focus Reveal|Micro Bounce|Micro Wiggle|Shadow Pulse|Gradient Sweep|Karaoke Fill|Keyword Lift|Elastic Pop'.split('|');
export const dynamic='None|Staircase Build|Kinetic Stack|Word Scatter|Signature Draw|Sequential Lockup|Split Direction|Typography Cascade|Hero Word Reveal|Progressive Build|Editorial Reveal'.split('|');
export const exit='Instant Cut|Soft Fade Out|Slide Up Out|Slide Down Out|Soft Blur Out|Masked Wipe Out|Scale Down Out|Staggered Letter Exit|Staggered Word Exit|Crossfade'.split('|');
export const combos=[
 ['Premium creator',5,1,1],['Cinematic',7,3,5],['Modern editorial',9,15,2],['Luxury',11,4,4],['Clean podcast',13,5,9],['High-energy reels',0,2,0,2],['Dynamic typography',0,1,8,1],['Handwritten',20,7,1],['Premium mixed-size',0,13,4,5],['Energetic creator',0,16,6,3],['Cinematic uppercase',17,4,1],['Luxury storytelling',0,3,9,10]
];
export const defaults=()=>({level:'Word',enter:0,active:0,build:0,leave:0,duration:240,out:160,letter:22,word:45});
const clamp=x=>Math.max(0,Math.min(1,x));
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
function cut(ctx,x,y,w,h){ctx.beginPath();ctx.rect(x,y,Math.max(0,w),Math.max(0,h));ctx.clip()}

export function animatedText(ctx,w,clock,c){
  const {time,phraseStart,phraseEnd,lineStart,lineEnd,lineIndex,wordCount,lineX,centerX,centerY,accent}=clock;
  const {size,width,ascent,descent}=w;
  const duration=Math.max(.025,w.end-w.start);
  const live=time>=w.start&&time<w.end;
  const spoken=clamp((time-w.start)/duration),pulse=live?Math.sin(Math.PI*spoken):0;
  const enter=c.enter,build=c.build,leave=c.leave,act=c.active;
  const wordMode=['Word','Letter'].includes(c.level);
  let start=wordMode?w.start:c.level==='Line'?lineStart:phraseStart;
  const finish=phraseEnd;
  const inTime=Math.max(.035,Math.min(c.duration/1000,(wordMode?duration:c.level==='Line'?lineEnd-lineStart:finish-start)*.72));
  const outTime=Math.max(.025,Math.min(c.out/1000,(finish-phraseStart)*.32));
  if(enter===6||build===1||build===7)start=Math.max(start,phraseStart+(build===7?lineIndex:w.i)*c.word/1000);
  if((build===5||build===8)&&w.main)start+=Math.min(.08,duration*.2);
  const split=c.level==='Letter'||enter===5||leave===7||enter===17||enter===20||build===4;
  const pieces=split?[...segmenter.segment(w.text)].map(g=>g.segment):[w.text];
  const textWidth=ctx.measureText(w.text).width;
  let prefix='';
  ctx.save();
  if(act===9&&!live)ctx.filter='blur(1px)';
  const ink=ctx.fillStyle;
  if(live && [5,6,8].includes(act)){
    ctx.save();ctx.fillStyle=accent;ctx.globalAlpha*=.75;
    let extent=act===8?clamp(spoken*3):act===6?.65+.35*clamp(spoken*4):1;
    ctx.beginPath();ctx.roundRect(-width/2,-ascent,width*extent,ascent+descent,act===6?size/2:size*.1);ctx.fill();ctx.restore();
  }
  for(let i=0;i<pieces.length;i++){
    const part=pieces[i],lastWidth=prefix?ctx.measureText(prefix).width:0;
    prefix+=part;
    const fullWidth=ctx.measureText(prefix).width;
    const x=split?(lastWidth+fullWidth-textWidth)/2:0;
    const glyphDelay=Math.min(c.letter/1000,duration*.48/Math.max(1,pieces.length-1));
    const delay=(c.level==='Letter'||enter===5||enter===20||build===4)?i*glyphDelay:0;
    if(time<start+delay)continue;
    const p=clamp((time-start-delay)/inTime),q=c.ease==='Quint'?(1-p)**5:c.ease==='Expo'?(p===1?0:2**(-10*p)):c.ease==='Spring'?Math.exp(-6*p)*Math.cos(6*p)*(1-p):(1-p)**3;
    const rank=leave===7?i/Math.max(1,pieces.length-1):leave===8?w.i/Math.max(1,wordCount-1):0;
    const exitTime=leave===9?finish:finish-outTime;
    const out=leave?clamp((time-exitTime-rank*outTime*.42)/(outTime*(1-rank*.42)))**3:0;
    let dx=0,dy=0,scale=1,angle=0;
    if([1,5,6,9,12].includes(enter))dy+=q*.35;
    if([2,10].includes(enter))dy-=q*.35;
    if(enter===3||enter===4)dx+=(enter===3?1:-1)*q*.45;
    if(enter===14)scale-=q*.15;
    if(enter===16)scale+=q*.15;
    if(enter===15)scale+=Math.sin(p*Math.PI*1.6)*(1-p)*.16-q*.12;
    if(enter===17)dx+=(i-(pieces.length-1)/2)*q*.09;
    if(build===1){dx-=q*.2;dy+=q*.28}
    if(build===2)dy+=q*(w.main?.45:-.25);
    if(build===3){dx+=q*(w.i%2?.38:-.38);dy+=q*(w.i%3-.8)*.2}
    if(build===6)dx+=q*(w.i%2?-.5:.5);
    if(build===7||build===5)dy+=q*.22;
    if(build===8&&w.main)scale-=q*.14;
    if(build===10){dx+=w.main?0:-q*.25;dy+=w.main?q*.25:0}
    if(leave===2||leave===3)dy+=(leave===2?-1:1)*out*.32;
    if(leave===6)scale-=out*.12;
    if(act===1||act===16)scale+=pulse*(act===1?.065:.10);
    if(act===10||act===15&&w.main)dy-=pulse*.12;
    if(act===11)angle=pulse*Math.sin(spoken*2*Math.PI)*.045;
    ctx.save();
    if(enter||build||clock.crossIn)ctx.globalAlpha*=1-q;
    ctx.globalAlpha*=1-out;
    const pivot=c.level==='Caption'?centerX-w.x:c.level==='Line'?lineX-w.x:0;
    const pivotY=c.level==='Caption'?centerY-w.y:-ascent*.45;
    ctx.translate(pivot,pivotY);ctx.scale(scale,scale);ctx.rotate(angle);ctx.translate(-pivot,-pivotY);
    const blur=([11,12].includes(enter)?q*5:0)+(leave===4?out*5:0);
    if(blur>.1)ctx.filter='blur('+blur*clock.pixelScale+'px)';
    if(enter===9||enter===10)cut(ctx,-width/2,-ascent,width,ascent+descent);
    if(leave===5)cut(ctx,-width/2,-ascent,width*(1-out),ascent+descent);
    if(enter===18)cut(ctx,-width*p/2,-ascent,width*p,ascent+descent);
    if(enter===19){const edge=-width/2+(width+size)*p;ctx.beginPath();ctx.moveTo(-width/2,-ascent);ctx.lineTo(edge,-ascent);ctx.lineTo(edge-size,descent);ctx.lineTo(-width/2,descent);ctx.clip()}
    ctx.translate(dx*size+x,dy*size);
    if(enter===20||build===4){const gw=fullWidth-lastWidth;cut(ctx,-gw*.6,-ascent,gw*1.2*clamp(p*2),ascent+descent)}
    if((enter===7||enter===8)&&p<1){
      const horizontal=enter===7,span=horizontal?width:ascent+descent;
      const grad=horizontal?ctx.createLinearGradient(-width/2-x,0,width/2-x,0):ctx.createLinearGradient(0,descent,0,-ascent);
      const edge=clamp(p*1.15);grad.addColorStop(0,ink);grad.addColorStop(clamp(edge-.14),ink);grad.addColorStop(edge,'transparent');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;
    }
    if(live){
      if(act===2){ctx.lineWidth=size*.025*pulse;ctx.strokeStyle=ink;if(pulse>.01)ctx.strokeText(part,0,0)}
      if(act===4||act===12){ctx.shadowColor=act===4?accent:'#101018';ctx.shadowBlur=8*pulse*clock.pixelScale;ctx.shadowOffsetY=act===12?3*pulse:0}
      if([3,13,14].includes(act)){
        const gradient=ctx.createLinearGradient(-width/2-x,0,width/2-x,0);
        if(act===13){gradient.addColorStop(0,ink);gradient.addColorStop(clamp(spoken),accent);gradient.addColorStop(1,ink)}
        else{gradient.addColorStop(0,accent);gradient.addColorStop(spoken,accent);gradient.addColorStop(Math.min(1,spoken+(act===3?.16:.001)),ink);gradient.addColorStop(1,ink)}
        ctx.fillStyle=gradient;
      }
      if([5,6,8].includes(act))ctx.fillStyle='#131519';
    }
    ctx.fillText(part,0,0);ctx.restore();
  }
  if(act===7&&live){ctx.strokeStyle=accent;ctx.lineWidth=size*.055;ctx.beginPath();ctx.moveTo(-width*.48,descent+2);ctx.lineTo(-width*.48+width*.96*spoken,descent+2);ctx.stroke()}
  ctx.restore();
}
