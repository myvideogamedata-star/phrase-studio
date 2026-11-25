export function quietCut(samples, final){
  if(final)return samples.length;
  let best=samples.length,minimum=Infinity;
  for(let i=20*16000;i+800<=samples.length;i+=800){
    let energy=0;
    for(let j=i;j<i+800;j++)energy+=samples[j]*samples[j];
    if(energy<minimum){minimum=energy;best=i+400}
  }
  return best;
}

export function captionWords(chunks,start,end){
  const words=[],untimed=[];
  for(const chunk of chunks){
    const text=chunk.text.trim();
    if(!text)continue;
    const [a,b]=chunk.timestamp??[];
    const onset=start+Math.max(0,a);
    if(!Number.isFinite(a)||onset>=end||onset<(words.at(-1)?.timestamp[0]??start)){
      untimed.push(text);
      continue;
    }
    const previous=words.at(-1);
    if(previous && onset>previous.timestamp[0])previous.timestamp[1]=Math.min(previous.timestamp[1],onset);
    words.push({text,timestamp:[onset,Number.isFinite(b)&&b>a?Math.min(end,start+b):end]});
  }
  return {words,untimed};
}
