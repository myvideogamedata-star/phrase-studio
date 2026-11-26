import {animatedText} from './motion.mjs';
// Fonts are listed in display order: supporting words, then the focus word.
const rows = [
['Center Keyword','Poppins:500','Anton','center',2.5,'#ffda38','you need to|STOP|wasting time'],
['Type Stairs','Outfit:700','Playfair Display:700i','stairs',1.8,'#ffffff',"take|one|step"],
['Heavy Punch','Manrope:700','Archivo Black','center',1.2,'#ffffff','this is|EVERYTHING|you need'],
['Center Hand','DM Sans:500','Caveat:700','center',2,'#ff3448','tum ek|video|banao'],
['Condensed Stack','Bebas Neue','Anton','left',2.2,'#c8fa35','PURE|KINETIC|ENERGY'],
['Opposite Corners','Oswald:700','Anton','stairs',2.5,'#60ffab','apne|school|me'],
['Italic Frame','Playfair Display:400i','Poppins:800','center',1.8,'#ff9923','So|Incredibly|Good'],
['Script Accents','Great Vibes','Manrope:800','center',2.5,'#ffffff','just|Unbelievable|RIGHT?'],
['Hand Signature','Anton','Allison','signature',1.8,'#ffffff','BUT YOU NEED TO|Believe|'],
['Script Introduction','Great Vibes','Bebas Neue','center',2,'#ff383e','The|REAL LESSONS|'],
['Wide Impact','Inter:500','League Spartan:900','center',2.5,'#ffffff','make it|HAPPEN|today'],
['Comic Scatter','Poppins:500','Bangers','scatter',1.8,'#ffda38','never|GIVE UP|on yourself'],
['Bodoni Editorial','General Sans:500','Bodoni Moda:700i','center',2,'#ffe0ad','this feels|Different|somehow'],
['Glow Caps','Montserrat:700','Montserrat:800','glow',1.5,'#ffffff','WHAT DO|YOU ALL|THINK?'],
['Bottom Heavy','Outfit:500','Outfit:900','bottom',2.5,'#ffffff','you are|ENOUGH|'],
['Ink Underline','Kalam','Kalam:700','underline',1.5,'#ffffff','the|algorithm|knows'],
['Offset Headline','DM Sans:500','Archivo Black','stairs',2,'#ff8052',"it’s|TIME|to change"],
['Slab Tags','Roboto Slab:500','Roboto Slab:800','tags',1,'#ffffff',"made|by|hand"],
['Neon Stack','Space Grotesk:500','Sora:800','glow',2.2,'#51eaff','this is|MAGIC|'],
['Rounded Script','Plus Jakarta Sans:500','Pacifico','center',2,'#ffacd8','make it|beautiful|again'],
['Achievement Stack','Oswald:700','Anton','left',2.2,'#ffd634','ONE|MILLION|VIEWS'],
['Pill Beat','DM Sans:500','DM Sans:700','pills',1,'#29df8b',"find|your|rhythm"],
['Weight Contrast','Urbanist:500','Urbanist:900','center',1.5,'#ffffff','you deserve|BETTER|than this'],
['Display Offset','Cabinet Grotesk:500','Clash Display:700','stairs',2,'#dbff51','think|BIGGER|dream more'],
['Marker Scatter','Inter:500','Permanent Marker','scatter',1.8,'#ffb041','what a|Crazy|idea'],
['Active Block','Poppins:600','Poppins:800','block',1,'#21dc83',"make|it|count"],
['Spaced Serif','Manrope:500','Fraunces:900i','airy',2,'#ffdaaa','the art of|Living|slowly'],
['Growing Stack','Montserrat:500','Archivo Black','grow',2.2,'#ffffff','small steps|BIG|RESULTS'],
['Clean Karaoke','Outfit:500','Outfit:700','karaoke',1,'#20e489',"follow|the|beat"],
['Cinema Signature','Anton','Great Vibes','signature',1.8,'#ffd28e','THIS IS YOUR|Moment|']
];
export const arrangements=rows.map(([name,normal,focus,layout,ratio,color,sample])=>({name,normal,focus,layout,ratio,color,sample}));

export function font(spec,size){
  const [name,weight='400']=spec.split(':');
  return (weight.endsWith('i')?'italic ':'')+parseInt(weight)+' '+size+'px "'+name+'"';
}

export function paint(ctx,width,height,a,group,time,style){
  const {layout}=a;
  const inline=['tags','pills','block','karaoke','focusbox'].includes(layout);
  let focus=group.key;
  if(a.name==='Achievement Stack'){
    const number=group.words.findIndex(w=>/\d|^(million|billion|thousand)$/i.test(w.text.trim()));
    if(number>=0)focus=number;
  }
  const active=group.words.findLastIndex(w=>w.timestamp[0]<=time);
  const items=group.words.map((w,i)=>{
    const main=i===focus,accent=!main && i>focus;
    const size=36*(accent?(a.accentSize??1):1)*(main?a.ratio:layout==='grow'&&accent?1.4:accent&&['stairs','scatter'].includes(layout)?.8:!main&&['Script Accents','Italic Frame'].includes(a.name)?.7:1)*(main?style.focusSize:style.normalSize);
    const face=font(main?a.focus:accent?(a.accent||a.normal):a.normal,size);
    const caps=['Condensed Stack','Achievement Stack','Glow Caps','Wide Impact','Heavy Punch','Neon Stack','Bottom Heavy','Display Offset','Weight Contrast'].includes(a.name);
    const text=(caps&&(main||layout==='left'||layout==='glow')||layout==='signature'&&!main)?w.text.trim().toUpperCase():w.text.trim();
    ctx.font=face;ctx.letterSpacing=layout==='glow'?size*.07+'px':(a.tracking||0)+'px';
    const m=ctx.measureText(text);
    const pad=inline&&layout!=='karaoke'?size*.28:size*.07;
    return {i,main,text,face,size,start:w.timestamp[0],end:w.timestamp[1],pad,width:Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)+2*pad,
      ascent:Math.max(size*.7,m.actualBoundingBoxAscent),descent:Math.max(size*.14,m.actualBoundingBoxDescent)};
  });
  const before=items.slice(0,focus),after=items.slice(focus+1),hero=[items[focus]];
  const lines=(inline?[items]:layout==='bottom'?[[...before,...after],hero]:[before,hero,after]).filter(line=>line.length);
  const gap=(inline?4:6)*(a.spacing??1);
  const widths=lines.map(line=>line.reduce((n,w)=>n+w.width,0)+(line.length-1)*gap);
  const max=Math.max(...widths);
  let top=0;
  lines.forEach((line,j)=>{
    const rise=Math.max(...line.map(w=>w.ascent)),fall=Math.max(...line.map(w=>w.descent));
    let x=(max-widths[j])/2;
    if(['left','grow'].includes(layout))x=0;
    if(['stairs','scatter'].includes(layout))x+=line===before?-max*.18:line===after?max*.18:0;
    if(a.align==='Left')x=0;if(a.align==='Center')x=(max-widths[j])/2;if(a.align==='Right')x=max-widths[j];
    if(layout==='signature'&&j===1)top-=rise*.45;
    for(const w of line){
      w.lineIndex=j;w.lineStart=Math.min(...line.map(item=>item.start));w.lineEnd=Math.max(...line.map(item=>item.end));w.lineX=line[0]===w?x+widths[j]/2:line[0].lineX;w.x=x+w.width/2;w.y=top+rise; x+=w.width+gap;
      w.angle=layout==='tags'?(w.i%2?3:-3):layout==='scatter'&&w.main?-7:0;
    }
    top+=rise+fall+(layout==='airy'?17:layout==='signature'?0:5)*(a.spacing??1);
  });
  const xmin=Math.min(...items.map(w=>w.x-w.width/2)),xmax=Math.max(...items.map(w=>w.x+w.width/2));
  const unit=Math.min(width*.004*style.overall,width*.9/(xmax-xmin+22),height*.45/(top+22));
  ctx.save();ctx.translate(width/2,height*(a.position??.74));ctx.scale(unit,unit);ctx.translate(-(xmin+xmax)/2,-top/2);
  for(const w of items){
    if(time<w.start)continue;
    ctx.save();const t=Math.max(0,1-(time-w.start)/.2)**3;
    let dx=0,dy=0;
    if(style.motion==='left')dx=-1;if(style.motion==='right')dx=1;
    if(style.motion==='top')dy=-1;if(style.motion==='bottom')dy=1;
    ctx.translate(w.x+dx*t*w.size*.65,w.y+dy*t*w.size*.65);
    ctx.rotate(w.angle*Math.PI/180);
    const zoom=style.motion==='in'?1-.45*t:style.motion==='out'?1+.45*t:1;
    ctx.scale(zoom,zoom);ctx.globalAlpha=w.main?style.focusAlpha:style.normalAlpha;
    ctx.font=w.face;ctx.textAlign='center';ctx.letterSpacing=layout==='glow'?w.size*.07+'px':(a.tracking||0)+'px';
    let ink=w.main?style.focusColor:w.i>focus?(style.accentColor??style.normalColor):style.normalColor;
    const current=w.i===active;
    if(layout==='tags'||layout==='pills'||layout==='block'&&current||layout==='focusbox'&&w.main){
      const h=w.ascent+w.descent+8;
      ctx.fillStyle=layout==='focusbox'?'#ffc247':layout==='tags'?'#ad603d':current?style.focusColor:'#2c2c30';
      ctx.save();if(layout==='pills')ctx.scale(1-.15*t,1-.15*t);
      ctx.beginPath();ctx.roundRect(-w.width/2,-w.ascent-4,w.width,h,layout==='pills'?h/2:layout==='block'?5:0);ctx.fill();ctx.restore();
      ink=current&&layout!=='tags'?'#121315':style.normalColor;
    }else if(layout==='block'||layout==='karaoke')ink=current?style.focusColor:style.normalColor;
    if(layout==='signature'&&!w.main)ink=style.normalColor;
    if(a.background&&a.background!=='transparent'){ctx.fillStyle=a.background;ctx.fillRect(-w.width/2,-w.ascent,w.width,w.ascent+w.descent)}
    if(a.shadow){ctx.shadowBlur=a.shadow*unit;ctx.shadowColor='#000a'}
    if(a.stroke){ctx.strokeStyle=a.strokeColor||'#161616';ctx.lineWidth=a.stroke;ctx.strokeText(w.text,0,0)}
    ctx.fillStyle=ink;
    if(layout==='glow'&&w.main){ctx.shadowColor=ink;ctx.shadowBlur=w.size*.12*unit}
    if(style.effects){
      const role=w.main?'focus':w.i>focus?'accent':'support';
      animatedText(ctx,w,{time,phraseStart:items[0].start,phraseEnd:style.end??items.at(-1).end,
        lineStart:w.lineStart,lineEnd:w.lineEnd,lineIndex:w.lineIndex,lineX:w.lineX,wordCount:items.length,
        centerX:(xmin+xmax)/2,centerY:top/2,accent:style.tint,pixelScale:width/1080,crossIn:style.crossIn},style.effects[role]);
    }else ctx.fillText(w.text,0,0);
    if(layout==='underline'&&w.main){
      ctx.strokeStyle='#ff454e';ctx.lineWidth=3;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(-w.width*.46,w.descent+1);ctx.lineTo(-w.width*.46+w.width*.92*(1-t),w.descent+2);ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function sampleGroup(a){
  const [before,focus,after]=a.sample.split('|');
  const words=[before,focus,after].filter(Boolean).map((text,i)=>({text,timestamp:[i,i+1]}));
  return {words,key:before?1:0};
}
