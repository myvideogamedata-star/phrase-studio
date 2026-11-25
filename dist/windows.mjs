export function* windows(duration){
  for(let start=0;start<duration;start+=20){
    const end=Math.min(duration,start+20);
    yield {start,end,left:Math.max(0,start-2),right:Math.min(duration,end+2)};
  }
}

export function ownedWords(chunks,window){
  const words=[];
  let incomplete=0;
  for(const chunk of chunks){
    if(!chunk.text?.trim())continue;
    const [start,end]=chunk.timestamp??[];
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<start){
      const anchor=Number.isFinite(start)?start:end;
      if(!Number.isFinite(anchor)||(window.left+anchor>=window.start && window.left+anchor<window.end))incomplete++;
      continue;
    }
    const middle=window.left+(start+end)/2;
    if(middle>=window.start && middle<window.end)
      words.push({text:chunk.text,timestamp:[window.left+start,Math.min(window.right,window.left+end)]});
  }
  return {words,incomplete};
}

// Look for sustained audible signal inside gaps between recognized word onsets.
// Onsets also expose a single token stretched across an entire phrase.
export function audibleGaps(audio,window,words){
  const anchors=[window.start,...words.map(w=>w.timestamp[0]).filter(t=>t>window.start&&t<window.end),window.end].sort((a,b)=>a-b);
  const gaps=[];
  for(let i=1;i<anchors.length;i++){
    const start=anchors[i-1],end=anchors[i];
    if(end-start<3)continue;
    let activeFrames=0;
    const first=Math.max(0,Math.round((start-window.left)*16000));
    const last=Math.min(audio.length,Math.round((end-window.left)*16000));
    for(let frame=first;frame+320<=last;frame+=320){
      let power=0;
      for(let j=frame;j<frame+320;j+=4)power+=audio[j]*audio[j];
      if(power/80>0.000004)activeFrames++;
    }
    if(activeFrames>=30)gaps.push([start,end]);
  }
  return gaps;
}

export async function recognizeWindow(audio,window,recognize){
  const first=ownedWords(await recognize(audio),window);
  const gaps=audibleGaps(audio,window,first.words);
  if(!first.incomplete&&!gaps.length)return {...first,gaps:[]};
  const result={words:[],incomplete:0};
  for(let start=window.start; start<window.end; start+=8){
    const end=Math.min(start+8,window.end);
    const original=first.words.filter(({timestamp:[a,b]})=>(a+b)/2>=start&&(a+b)/2<end);
    if(!first.incomplete&&!gaps.some(([a,b])=>a<end&&b>start)){
      result.words.push(...original);
      continue;
    }
    const left=Math.max(window.left,start-1),right=Math.min(window.right,end+1);
    const clip=audio.subarray(Math.round((left-window.left)*16000),Math.round((right-window.left)*16000));
    const retry=ownedWords(await recognize(clip),{start,end,left,right});
    const chosen=retry.words.length>=original.length?retry.words:original;
    const other=chosen===original?retry.words:original;
    const merged=[...chosen];
    for(const word of other){
      const [a,b]=word.timestamp;
      if(chosen.every(w=>w.timestamp[1]+.12<a||w.timestamp[0]-.12>b))merged.push(word);
    }
    result.words.push(...merged.sort((a,b)=>a.timestamp[0]-b.timestamp[0]));
    result.incomplete+=retry.incomplete;
  }
  result.gaps=audibleGaps(audio,window,result.words);
  return result;
}
