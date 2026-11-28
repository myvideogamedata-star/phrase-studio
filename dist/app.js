import {renameProject,listProjects,readDraft,writeDraft} from './draft.mjs';
import {library} from './library.mjs';
import {entrance,emphasis,dynamic,exit,combos,defaults} from './motion.mjs';
import {arrangements,paint,font,sampleGroup} from './arrangements.mjs';
import {quietCut} from './segments.mjs';
import {joinNumbers} from './numbers.mjs';
const $=s=>document.querySelector(s),v=$('#video'),file=$('#file'),btn=$('#generate'),status=$('#status'),layer=$('.type'),choices=$('#choices');
let url,groups=[],active=-1,worker,serial=0;
let draftId,restoring=false,phase='processing',lastTimeSave=0;
let projectName='';
function persist(media){
  if(!draftId||restoring)return;
  const state={id:draftId,phase,groups,checkpoint,time:v.currentTime,style:snapshot(),original:originalStyle?.name,
    legacy:selectedArt?null:layer.dataset.look||'default',arrangement:picker.value,motion:motion.value,
    panel:document.querySelector('.rail [aria-pressed=true]')?.getAttribute('aria-controls'),message:status.textContent};
  writeDraft(state,media).catch(()=>{$('#draftWarning').hidden=false});
}
let activeFile, selection=0;
function videoDuration(clip){
  return new Promise((resolve,reject)=>{
    const probe=document.createElement('video'),src=URL.createObjectURL(clip);
    const finish=()=>{
      const duration=probe.duration;
      clearTimeout(timer);probe.onloadedmetadata=probe.onerror=null;
      probe.removeAttribute('src');probe.load();URL.revokeObjectURL(src);
      if(Number.isFinite(duration)&&duration>0)resolve(duration);
      else reject(Error('Could not read the video duration. Try another video.'));
    };
    const timer=setTimeout(finish,15000);
    probe.preload='metadata';probe.onloadedmetadata=probe.onerror=finish;probe.src=src;
  });
}
file.onchange=async()=>{
  const clip=file.files[0],request=++selection;
  if(!clip)return;
  file.value='';
  const notice=$('#uploadNotice');notice.hidden=true;
  try{
    await videoDuration(clip);
    if(request!==selection)return;
    draftId=crypto.randomUUID();phase='processing';openVideo(clip);window.shortAgentsEvent?.("video_upload_success");persist(clip);generateCaptions();
  }catch(error){if(request===selection){notice.textContent=error.message;notice.hidden=false}}
};
function openVideo(f){history.replaceState(null,'',location.pathname);projectName=f.name;activeFile=f;++selection;$('#uploadNotice').hidden=true;$('#welcome').hidden=true;$('.workspace').hidden=false;document.body.classList.add("has-video");document.body.classList.remove("has-captions");document.querySelector('[aria-controls="style-panel"]').click();serial++;cancelJob?.();checkpoint=null;download.hidden=true;worker?.terminate();worker=null;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);v.src=url;v.hidden=false;btn.hidden=false;btn.disabled=false;$('.badge').hidden=true;layer.replaceChildren();choices.replaceChildren();groups=[];active=-1;updateTranscript();status.textContent=f.name;}
function busy(title,detail='',percent=null){
  const panel=$('#busyPanel'),bar=$('#busyProgress');
  panel.hidden=!title;
  if(!title)return;
  $('#busyTitle').textContent=title;$('#busyDetail').textContent=detail;
  if(percent===null)bar.removeAttribute('value');else bar.value=percent;
}
let checkpoint, cancelJob;
btn.onclick=generateCaptions;
async function generateCaptions(){
  const job=serial;
  const selected=activeFile;
  if(!selected||btn.disabled)return;
  phase='processing';persist();btn.textContent='Generating…';
  btn.disabled=true;
  download.hidden=true;
  let input;
  const cancelled=new AbortController();
  cancelJob=()=>cancelled.abort();
  const check=()=>cancelled.signal.throwIfAborted();
  try{
    busy('Creating your captions','Preparing audio…');status.textContent='Opening audio track…';
    if(v.readyState<1)await new Promise((resolve,reject)=>{
      const events=new AbortController();
      const finish=(fn,arg)=>{events.abort();fn(arg)};
      cancelled.signal.addEventListener('abort',()=>finish(reject,Error('Video changed')),{once:true,signal:events.signal});
      v.addEventListener('loadedmetadata',()=>finish(resolve),{once:true,signal:events.signal});
      v.addEventListener('error',()=>finish(resolve),{once:true,signal:events.signal});
      if(v.error)finish(resolve);
    });
    check();
    // Decode short clips once using the browser's media decoder. This avoids
    // seeking into the compressed track separately at every chunk boundary.
    let nativeAudio,sink,duration;
    if(Number.isFinite(v.duration)&&v.duration<=300&&selected.size<=96*1024*1024){
      const context=new AudioContext({sampleRate:16000});
      try{nativeAudio=await context.decodeAudioData(await selected.arrayBuffer())}
      catch(error){check()}
      finally{await context.close()}
    }
    check();
    if(nativeAudio){
      duration=nativeAudio.duration;
    }else{
      const {Input,ALL_FORMATS,BlobSource,AudioBufferSink}=await import('./mediabunny-1.66.2.mjs');
      input=new Input({formats:ALL_FORMATS,source:new BlobSource(selected)});
      const track=await input.getPrimaryAudioTrack();
      if(!track||!await track.canDecode())throw Error('No decodable audio track in this file.');
      duration=await track.computeDuration();
      sink=new AudioBufferSink(track);
    }
    check();
    if(!Number.isFinite(duration)||duration<=0)throw Error('Could not read the audio duration.');
    const state=checkpoint??={words:[],until:0,untimed:[],gaps:[]};
    worker=new Worker('speech.js',{type:'module'});
    while(state.until<duration){
      const start=state.until,right=Math.min(duration,start+25);
      const window={start,left:start,right,end:right};
      check();
      status.textContent='Transcribing '+Math.floor(window.start)+'–'+Math.ceil(window.end)+'s of '+Math.ceil(duration)+'s…';
      busy('Creating your captions','Transcribing audio · '+Math.floor(start)+' of '+Math.ceil(duration)+' seconds processed',100*start/duration);
      const offline=new OfflineAudioContext(1,Math.ceil((window.right-window.left)*16000),16000);
      let decoded=false;
      for await(const {buffer,timestamp} of (nativeAudio?[{buffer:nativeAudio,timestamp:0}]:sink.buffers(window.left,window.right))){
        check();
        const offset=Math.max(0,window.left-timestamp);
        if(offset>=buffer.duration)continue;
        const source=offline.createBufferSource();
        source.buffer=buffer;source.connect(offline.destination);
        source.start(Math.max(0,timestamp-window.left),offset);
        decoded=true;
      }
      if(decoded){
        const samples=(await offline.startRendering()).getChannelData(0);
        const count=quietCut(samples,right===duration);
        window.end=Math.min(right,start+count/16000);
        const audio=samples.subarray(0,count);
        check();
        const result=await new Promise((resolve,reject)=>{
          const abort=()=>reject(new Error('Video changed'));
          cancelled.signal.addEventListener('abort',abort,{once:true});
          const finish=()=>cancelled.signal.removeEventListener('abort',abort);
          worker.onerror=e=>{finish();reject(Error(e.message||'Speech worker stopped'))};
          worker.onmessage=({data})=>{if(data.status){status.textContent=data.status;busy('Creating your captions',data.status);return}finish();data.error?reject(Error(data.error)):resolve(data)};
          worker.postMessage({audio,window},[audio.buffer]);
        });
        check();
        state.words.push(...result.words);
        state.incomplete=Boolean(state.incomplete||result.incomplete);
        state.gaps.push(...result.gaps);
      }
      if(!decoded)state.gaps.push([window.start,window.end]);
      state.until=window.end;persist();
    }
    check();
    phase='ready';groups=compose(joinNumbers(state.words));active=-2;v.currentTime=0;if(groups.length)window.shortAgentsEvent?.('caption_generation_success');
    updateTranscript();draw();document.body.classList.toggle('has-captions',groups.length>0);download.hidden=!groups.length;checkpoint=null;btn.textContent='Regenerate captions';
    status.textContent=!groups.length?'No timed speech found.':state.gaps.length||state.incomplete||state.untimed?.length?'Some speech could not be timed. Review the Words tab.':'Captions ready.';
  }catch(error){
    if(job===serial){phase='retry';btn.textContent='Retry captions'}
    if(job===serial)status.textContent='Stopped at '+Math.floor(checkpoint?.until??0)+'s. '+error.message+' Click Retry captions to continue.';
  }finally{
    input?.dispose();
    if(job===serial){busy(null);worker?.terminate();worker=null;btn.disabled=false;cancelJob=null;persist();}
  }
};
const support=new Set('a the an is are one apne mein hai hain ho jayega banati my in of to it and that'.split(' '));
function compose(words){let out=[],g;for(const w of words){let p=g?.words.at(-1);if(!p||g.words.length===5||w.timestamp[0]-p.timestamp[1]>.38||/[.!?,।]$/.test(p.text)){g={words:[],key:0};out.push(g)}g.words.push(w)}for(const g of out){const score=w=>(support.has(w.text.trim().toLowerCase())?0:2)+Math.min(w.text.trim().length,9)*.05+Math.min(.8,w.timestamp[1]-w.timestamp[0]);g.key=g.words.indexOf(g.words.reduce((a,b)=>score(a)>=score(b)?a:b))}return out}
function draw(){if(selectedArt||custom()){paintPreview();return}if(!groups.length)return;const t=v.currentTime,i=groups.findIndex((g,n)=>t>=g.words[0].timestamp[0]&&t<Math.min(g.words.at(-1).timestamp[1]+.1,groups[n+1]?.words[0].timestamp[0]??Infinity));if(i!==active){active=i;layer.replaceChildren();if(i>=0){const g=groups[i];for(const [a,b,cls] of [[0,g.key,'small'],[g.key,g.key+1,'hero'],[g.key+1,g.words.length,'small']]){const row=document.createElement('div');row.className=cls;for(const w of g.words.slice(a,b)){const s=document.createElement('span');s.textContent=w.text.trim();if(row.childNodes.length)row.append(' ');s.dataset.start=w.timestamp[0];row.append(s)}layer.append(row)}fitCaption()}}for(const s of layer.querySelectorAll('span'))paintWord(s,t)}
function frame(){draw();if(!v.paused)requestAnimationFrame(frame)}v.onplay=frame;v.onseeked=draw;

let transcriptObserver;
function updateTranscript(){
  transcriptObserver?.disconnect();
  choices.replaceChildren();
  choices.scrollTop=0;
  $('#hint').textContent=groups.length ? 'Tap a word to emphasize it. Choose Edit text to change its wording.' : 'Generate captions to see each word and its duration.';
  // Reserve space for each batch so the scrollbar can reach the entire recording.
  // Replace distant batches with measured spacers to bound the live word controls.
  const batchSize=16;
  transcriptObserver=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting&&!target.childElementCount){
        const start=Number(target.dataset.startGroup);
        target.style.height='';
        target.append(...groups.slice(start,start+batchSize).map(transcriptRow));
      }else if(!isIntersecting&&target.childElementCount&&!target.contains(document.activeElement)){
        const height=target.offsetHeight;
        if(height){target.style.height=height+'px';target.replaceChildren()}
      }
    }
  },{root:choices,rootMargin:'400px 0px'});
  const batches=document.createDocumentFragment();
  for(let start=0;start<groups.length;start+=batchSize){
    const batch=document.createElement('div');
    batch.dataset.startGroup=start;
    batch.style.height=Math.min(batchSize,groups.length-start)*78+'px';
    batches.append(batch);transcriptObserver.observe(batch);
  }
  choices.append(batches);
}
function transcriptRow(group){
    const section=document.createElement('section');
    const heading=document.createElement('h3');
    const start=group.words[0].timestamp[0];
    heading.textContent=Math.floor(start/60)+':'+String(Math.floor(start%60)).padStart(2,'0');
    const seek=document.createElement('button');seek.textContent=heading.textContent;heading.textContent='';heading.append(seek);seek.onclick=()=>{v.currentTime=start};section.append(heading);
    group.words.forEach((word,index)=>{
      const button=document.createElement('button');
      const [start,end]=word.timestamp;
      button.textContent=word.text.trim();
      const duration=document.createElement('small');
      duration.textContent=(end-start).toFixed(2)+'s';
      button.className='word';button.dataset.start=start;button.dataset.end=end;button.append(duration);
      button.classList.toggle('active',index===group.key);
      button.setAttribute('aria-pressed',String(index===group.key));
      const editAction=document.createElement('button');
      editAction.type='button';editAction.className='editWordAction';editAction.textContent='Edit text';
      editAction.onclick=editWord;
      button.onclick=()=>{
        choices.querySelector('.editWordAction')?.remove();
        button.after(editAction);
        v.pause();
        choices.querySelector('.selected')?.classList.remove('selected');button.classList.add('selected');group.key=index;
        for(const item of section.querySelectorAll('button.word')){
          item.classList.toggle('active',item===button);
          item.setAttribute('aria-pressed',String(item===button));
        }
        v.currentTime=(start+end)/2;
        active=-2;
        draw();
      };
      function editWord(){
        v.pause();
        const input=document.createElement('input');
        input.className='wordEditor';input.value=word.text.trim();input.setAttribute('aria-label','Edit caption word');
        input.size=Math.max(4,Math.min(24,input.value.length+1));
        editAction.remove();
        const row=document.createElement('span'),save=document.createElement('button'),cancel=document.createElement('button');
        row.className='wordEditRow';save.type=cancel.type='button';save.textContent='Save';cancel.textContent='Cancel';
        row.append(input,save,cancel);button.replaceWith(row);input.focus();input.select();
        save.onclick=()=>finish(true,true);cancel.onclick=()=>finish(false,true);
        let done=false;
        function finish(save,focus){
          if(done)return;
          done=true;
          if(save&&input.value.trim())word.text=input.value.trim();
          button.firstChild.textContent=word.text.trim();row.replaceWith(button);
          active=-2;draw();persist();if(focus)button.focus();
        }
        row.onfocusout=e=>{if(e.relatedTarget&&!row.contains(e.relatedTarget))finish(true,false)};
        input.onkeydown=e=>{
          if(e.isComposing)return;
          if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();finish(e.key==='Enter',true)}
        };
      }
      button.ondblclick=editWord;
      button.onkeydown=e=>{if(e.key==='F2'){e.preventDefault();editWord()}};
      section.append(button,' ');
    });
    return section;
}

const stage = $('.stage');
v.addEventListener('loadedmetadata', () => {
  if (!v.videoHeight) return;
  const ratio = v.videoWidth / v.videoHeight;
  $('#full').hidden=false;
  $('#screen').style.setProperty('--ratio',String(ratio));
  stage.style.aspectRatio = String(ratio);
  stage.style.width = 'min(100%, '+(72*ratio)+'vh)';
  stage.style.marginInline = 'auto';
  layer.classList.add('measured');
  fitCaption();
});

function fitCaption() {
  if (!layer.classList.contains('measured') || !layer.clientWidth) return;
  const target = layer.clientWidth;
  let heroSize = stage.clientWidth * (0.10 * 4 / 3);
  for (const row of layer.children) {
    const hero = row.classList.contains('hero');
    row.style.width='max-content';
    row.style.fontSize = '100px';
    const natural = row.getBoundingClientRect().width;
    const scale = Number(document.querySelector(hero ? '[data-size="hero"]' : '[data-size="small"]').value)/100;
    const overall=Number($('#overall').value)/100;
    const size = Math.min((hero ? heroSize : heroSize * 0.52)*scale*overall,
                          natural ? 99.5 * Math.min(stage.clientWidth*.92,target*scale*overall) / natural : heroSize);
    row.style.fontSize = size + 'px';

  }
  const rows=[...layer.children];
  if(['box','paper','underline'].includes(layer.dataset.look)){
    const total=rows.reduce((sum,row)=>sum+row.offsetWidth,0)+16;
    const ratio=Math.min(1,stage.clientWidth*.9/total);
    for(const row of rows)row.style.fontSize=parseFloat(row.style.fontSize)*ratio+'px';
  }else if(['mint','script','kinetic'].includes(layer.dataset.look)){
    const width=Math.max(...rows.map(row=>row.offsetWidth),0);
    for(const row of rows)row.style.width=width+'px';
  }

}
new ResizeObserver(fitCaption).observe(stage);

const motion = $('#motion');
function paintWord(word,time) {
  const elapsed = time - Number(word.dataset.start);
  word.style.visibility = elapsed >= 0 ? 'visible' : 'hidden';
  const remaining = (1 - Math.min(1, Math.max(0, elapsed / 0.20))) ** 3;
  const distance = 0.65 * remaining;
  const transforms = {
    left: 'translateX('+(-distance)+'em)', right: 'translateX('+distance+'em)',
    top: 'translateY('+(-distance)+'em)', bottom: 'translateY('+distance+'em)',
    in: 'scale('+(1-0.45*remaining)+')', out: 'scale('+(1+0.45*remaining)+')'
  };
  word.style.transform = transforms[motion.value] || 'none';
}
motion.onchange = draw;
for (const input of document.querySelectorAll('[data-color]')) {
  input.oninput = () => layer.style.setProperty('--'+input.dataset.color+'-color', input.value);
}
for (const input of document.querySelectorAll('[data-opacity]')) {
  input.oninput = () => {
    layer.style.setProperty('--'+input.dataset.opacity+'-opacity', Number(input.value)/100);
    input.nextElementSibling.value = input.value+'%';
  };
}

const download = $('#download');
const screenBox = $('#screen');
for(const input of document.querySelectorAll('[data-size]')){
  input.oninput=()=>{
    input.nextElementSibling.value=input.value+'%';
    fitCaption();
  };
}
$('#full').onclick=async()=>{
  if(document.fullscreenElement) return document.exitFullscreen();
  if(screenBox.classList.contains('expanded')) return screenBox.classList.remove('expanded');
  try { await screenBox.requestFullscreen(); }
  catch { screenBox.classList.add('expanded'); }
};
v.ondblclick=e=>{e.preventDefault();$('#full').click()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') screenBox.classList.remove('expanded');
});

// Map the visible animated word rectangles onto the source-resolution canvas.
function renderExportFrame(ctx){
  draw();
  const frame=stage.getBoundingClientRect();
  const scale=v.videoWidth/frame.width;
  ctx.save();
  ctx.scale(scale, v.videoHeight/frame.height);
  ctx.drawImage(v,0,0,frame.width,frame.height);
  if(selectedArt||custom()){paintCurrent(ctx,frame.width,frame.height);ctx.restore();return}
  for(const word of layer.querySelectorAll('span')){
    if(word.style.visibility==='hidden'||!word.offsetWidth) continue;
    const row=getComputedStyle(word.parentElement);
    const box=word.getBoundingClientRect();
    ctx.save();
    ctx.translate(box.left-frame.left,box.top-frame.top);
    ctx.scale(box.width/word.offsetWidth,box.height/word.offsetHeight);
    ctx.font=row.fontWeight+' '+row.fontSize+' '+row.fontFamily;
    ctx.letterSpacing=row.letterSpacing==='normal'?'0px':row.letterSpacing;
    ctx.fillStyle=row.color;
    ctx.globalAlpha=Number(row.opacity);
    ctx.shadowColor='#0008';
    ctx.shadowBlur=5;
    let inset=0;
    const style=getComputedStyle(word);
    const background=style.backgroundColor;
    if(background!=='rgba(0, 0, 0, 0)' && background!=='transparent'){
      inset=parseFloat(style.paddingLeft)||0;
      ctx.shadowColor='transparent';
      ctx.fillStyle=background;
      ctx.beginPath();
      ctx.roundRect(0,0,word.offsetWidth,word.offsetHeight,parseFloat(style.borderRadius)||0);
      ctx.fill();ctx.fillStyle=row.color;
    }
    if(style.borderBottomStyle==='solid'){
      const thickness=parseFloat(style.borderBottomWidth);
      ctx.fillStyle=style.borderBottomColor;
      ctx.fillRect(0,word.offsetHeight-thickness,word.offsetWidth,thickness);
      ctx.fillStyle=row.color;
    }
    ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
    const metrics=ctx.measureText('Mg');
    const ascent=metrics.fontBoundingBoxAscent??parseFloat(row.fontSize)*.8;
    const descent=metrics.fontBoundingBoxDescent??parseFloat(row.fontSize)*.2;
    ctx.fillText(style.textTransform==='uppercase'?word.textContent.toUpperCase():word.textContent,inset,(word.offsetHeight+ascent-descent)/2);
    ctx.restore();
  }
  ctx.restore();
}
let audioGraph;
download.onclick=async()=>{
  if(!groups.length||download.disabled)return;
  const oldTime=v.currentTime,oldRate=v.playbackRate;
  const controls=[...document.querySelectorAll('input,select,button')];
  const disabled=controls.map(el=>el.disabled);
  let stream,recorder,raf,sink,failed;
  v.pause();
  try{
    busy('Exporting your video','Preparing the download…');
    if(!window.MediaRecorder)throw Error('Video export is unavailable in this browser.');
    const mime=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mime)throw Error('This browser has no supported video encoder.');
    controls.forEach(el=>el.disabled=true);v.controls=false;
    if(!audioGraph){
      const context=new AudioContext();
      const source=context.createMediaElementSource(v);
      source.connect(context.destination);
      audioGraph={context,source};
    }
    await audioGraph.context.resume();
    sink=audioGraph.context.createMediaStreamDestination();
    audioGraph.source.connect(sink);
    const canvas=document.createElement('canvas');
    canvas.width=v.videoWidth;canvas.height=v.videoHeight;
    const ctx=canvas.getContext('2d');
    if(v.currentTime!==0){
      const seek=new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true}));
      v.currentTime=0;await seek;
    }
    v.playbackRate=1;renderExportFrame(ctx);
    stream=canvas.captureStream(30);
    stream.addTrack(sink.stream.getAudioTracks()[0]);
    recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});
    const chunks=[];
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    const stopped=new Promise(resolve=>recorder.onstop=resolve);
    const stop=()=>{if(recorder.state!=='inactive')recorder.stop()};
    recorder.onerror=e=>{failed=e.error||Error('Encoder failed');stop()};
    const tick=()=>{
      renderExportFrame(ctx);
      const percent=Math.round(100*v.currentTime/v.duration);
      if($('#busyProgress').value!==percent)busy('Exporting your video',percent+'% rendered',percent);
      status.textContent='Rendering video · '+Math.round(100*v.currentTime/v.duration)+'%';
      if(v.ended)stop();else raf=requestAnimationFrame(tick);
    };
    recorder.start(1000);
    await v.play();tick();await stopped;
    if(failed)throw failed;
    const blob=new Blob(chunks,{type:recorder.mimeType});
    if(!blob.size)throw Error('Encoder returned an empty video.');
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);
    link.download=activeFile.name.replace(/\.[^.]+$/,'')+'-captioned.'+(mime.includes('mp4')?'mp4':'webm');
    link.click();window.shortAgentsEvent?.("video_export_success");setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    status.textContent='Captioned video ready. Download started.';
  }catch(error){status.textContent='Download failed. '+error.message}
  finally{
    busy(null);cancelAnimationFrame(raf);v.pause();
    if(recorder&&recorder.state!=='inactive')recorder.stop();
    stream?.getTracks().forEach(track=>track.stop());
    if(sink)audioGraph.source.disconnect(sink);
    v.playbackRate=oldRate;v.currentTime=oldTime;v.controls=true;
    controls.forEach((el,i)=>el.disabled=disabled[i]);
  }
};

const panelButtons = document.querySelectorAll('.rail button');
for (const button of panelButtons) {
  button.addEventListener('click', () => {
    for (const item of panelButtons) {
      const selected = item === button;
      item.setAttribute('aria-pressed', String(selected));
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}

const roleButtons=document.querySelectorAll('[data-role]');
for(const button of roleButtons){
  button.onclick=()=>{
    for(const other of roleButtons){
      const selected=button===other;
      other.setAttribute('aria-pressed',String(selected));
      document.getElementById('settings-'+other.dataset.role).hidden=!selected;
    }
  };
}

function onWheel(element,adjust){
  let total=0,last=0;
  element.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||!event.deltaY||element.querySelector(':disabled'))return;
    event.preventDefault();
    if(event.timeStamp-last>180||Math.sign(total)!==Math.sign(event.deltaY))total=0;
    last=event.timeStamp;
    total+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?100:1);
    if(Math.abs(total)>=28){adjust(-Math.sign(total));total=0;}
  },{passive:false});
}

for(const range of document.querySelectorAll('.settings input[type=range]')){
  const refresh=()=>range.style.setProperty('--fill',100*(range.value-range.min)/(range.max-range.min)+'%');
  refresh();range.addEventListener('input',refresh);
  onWheel(range.closest('label'),direction=>{
    range.value=Number(range.value)+direction;
    range.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
for(const color of document.querySelectorAll('[data-color]')){
  color.addEventListener('input',()=>color.previousElementSibling.textContent=color.value.toUpperCase());
}
const modes=[...document.querySelectorAll('[data-mode]')];
function selectMotion(index){
  motion.value=modes[index].dataset.mode;
  for(const button of modes)button.setAttribute('aria-pressed',String(button===modes[index]));
  motion.dispatchEvent(new Event('change'));
}
modes.forEach((button,index)=>button.onclick=()=>selectMotion(index));
onWheel($('.motions'),direction=>selectMotion(Math.max(0,Math.min(modes.length-1,motion.selectedIndex-direction))));

const presetColors={default:'#ffffff',mint:'#64ffab',script:'#ff4351',box:'#181818',kinetic:'#cdff39',paper:'#322118',underline:'#ffffff'};
for(const button of document.querySelectorAll('[data-preset]')){
  button.onclick=()=>{
    clearArt();
    const look=button.dataset.preset;
    if(custom()){layer.hidden=true;art.hidden=false}
    layer.dataset.look=look;
    for(const item of document.querySelectorAll('[data-preset]'))item.setAttribute('aria-pressed',String(item===button));
    for(const color of document.querySelectorAll('[data-color]')){
      color.value=color.dataset.color==='hero'?presetColors[look]:'#ffffff';
      color.dispatchEvent(new Event('input',{bubbles:true}));
    }
    if(!activeFile){
      layer.classList.add('measured');
      layer.replaceChildren();
      for(const [cls,text] of [['small','apne'],['hero','school'],['small','me']]){
        const row=document.createElement('div');row.className=cls;
        const span=document.createElement('span');span.textContent=text;row.append(span);layer.append(row);
      }
    }
    fitCaption();draw();
    document.fonts.ready.then(()=>{fitCaption();draw()});
  };
}

const overallSize=$('#overall');
overallSize.oninput=()=>{
  overallSize.nextElementSibling.value=overallSize.value+'%';
  fitCaption();
};
onWheel(overallSize.closest('label'),direction=>{
  overallSize.value=Number(overallSize.value)+direction;
  overallSize.oninput();
});

let selectedArt=null;
const art=document.querySelector('#art'),picker=document.querySelector('#arrangement');
arrangements.forEach((a,i)=>picker.add(new Option((i+1)+'. '+a.name,String(i))));
function clearArt(){
  selectedArt=null;picker.value='';art.hidden=true;layer.hidden=false;active=-2;
}
function paintCurrent(ctx,w,h){
  const a=selectedArt??legacyArt();
  const t=activeFile?v.currentTime:sampleTime;
  const list=activeFile?groups:[sampleGroup(a)];
  let i=list.findIndex((g,n)=>t>=g.words[0].timestamp[0] && t<Math.min(g.words.at(-1).timestamp[1]+.1,list[n+1]?.words[0].timestamp[0]??Infinity));
  const setting=(kind,role)=>document.querySelector('[data-'+kind+'="'+role+'"]').value;
  const cross=custom()&&Object.values(config).some(c=>c.leave===9);
  const prev=i>0?i-1:i<0?list.findLastIndex(g=>g.words.at(-1).timestamp[1]<=t):-1;
  const drawGroup=(index,tail=false)=>{
    const g=list[index];if(!g)return;
    const end=Math.min(g.words.at(-1).timestamp[1]+.1,list[index+1]?.words[0].timestamp[0]??Infinity);
    if(tail&&(!cross||t>end+.25))return;
    const roles=tail?Object.fromEntries(Object.entries(config).map(([key,c])=>[key,c.leave===9?c:{...c,leave:9,out:1}])):config;
    paint(ctx,w,h,a,g,t,{
    accentColor:selectedArt?.accentColor,effects:custom()?roles:null,end,tint:$('#motionTint').value,crossIn:cross&&i>0,
    overall:Number($('#overall').value)/100,focusSize:setting('size','hero')/100,normalSize:setting('size','small')/100,
    focusAlpha:setting('opacity','hero')/100,normalAlpha:setting('opacity','small')/100,
    focusColor:setting('color','hero'),normalColor:setting('color','small'),motion:custom()?'none':motion.value
  });};
  if(prev>=0)drawGroup(prev,true);if(i>=0)drawGroup(i);
}
function paintPreview(){
  if(!selectedArt&&!custom())return;
  const w=Math.max(1,Math.round(stage.clientWidth*devicePixelRatio)),h=Math.max(1,Math.round(stage.clientHeight*devicePixelRatio));
  if(art.width!==w||art.height!==h){art.width=w;art.height=h}
  const ctx=art.getContext('2d');ctx.clearRect(0,0,w,h);paintCurrent(ctx,w,h);
}
picker.onchange=async()=>{
  if(picker.value===''){document.querySelector('[data-preset="default"]').click();return}
  const a=selectedArt=arrangements[Number(picker.value)];
  layer.hidden=true;art.hidden=false;
  for(const button of document.querySelectorAll('[data-preset]'))button.setAttribute('aria-pressed','false');
  for(const role of ['hero','small']){
    const color=document.querySelector('[data-color="'+role+'"]');
    color.value=role==='hero'?a.color:a.layout==='signature'?'#ff3539':'#ffffff';
    color.dispatchEvent(new Event('input',{bubbles:true}));
  }
  paintPreview();
  await Promise.all([document.fonts.load(font(a.normal,36)),document.fonts.load(font(a.focus,64))]);
  paintPreview();
};
new ResizeObserver(paintPreview).observe(stage);
$('#style-panel').addEventListener('input',paintPreview);
file.addEventListener('change',paintPreview);

const config={support:defaults(),focus:defaults(),accent:defaults()};
let sampleTime=2.65,replayFrame;
function custom(){return $('#motionOn').checked}
function legacyArt(){
  const key=layer.dataset.look??'default';
  const index={default:0,mint:5,script:3,box:25,kinetic:4,paper:17,underline:15}[key]??0;
  const a={...arrangements[index]};
  if(key==='default'){a.normal='Arial:650';a.focus='Arial:700'}
  if(key==='mint'||key==='kinetic')a.focus='Anton';
  if(key==='script')a.focus='Yellowtail';
  if(key==='box')a.layout='focusbox';
  return a;
}
const roleSelect=$('#motionRole');
const fields=$('#motionFields');
function field(title,el){
  const label=document.createElement('label');label.className='field';label.append(title,el);fields.append(label);return el;
}
function refreshMotion(){
  fields.replaceChildren();
  const c=config[roleSelect.value];
  const select=(title,options,selected,change)=>{
    const el=field(title,document.createElement('select'));
    options.forEach((item,i)=>el.add(new Option(item,String(i))));
    el.selectedIndex=selected;
    el.onchange=()=>{change(el.selectedIndex);enableMotion();refreshMotion()};
  };
  select('Combination',['Custom',...combos.map(x=>x[0])],c.combo??0,i=>{
    if(!i){c.combo=0;return}
    const [,enter,active,leave,build=0]=combos[i-1];
    Object.assign(c,{enter,active,leave,build,combo:i,level:enter===5?'Letter':'Word'});
  });
  const levels=['Letter','Word','Line','Caption'];
  select('Animate by',levels,levels.indexOf(c.level),i=>{c.level=levels[i];c.combo=0});
  for(const [label,key,options] of [['Entrance','enter',entrance],['Spoken word','active',emphasis],['Composition','build',dynamic],['Exit','leave',exit]]){
    select(label,options,c[key],i=>{c[key]=i;c.combo=0});
  }
  select('Easing',['Cubic','Quint','Expo','Spring'],['Cubic','Quint','Expo','Spring'].indexOf(c.ease||'Cubic'),i=>{c.ease=['Cubic','Quint','Expo','Spring'][i]});
  for(const [title,key,min,max] of [['Entrance ms','duration',150,350],['Exit ms','out',0,250],['Letter stagger ms','letter',15,35],['Word stagger ms','word',30,70]]){
    const el=field(title,document.createElement('input'));
    Object.assign(el,{type:'number',min,max,value:c[key]});
    el.onchange=()=>{c[key]=Math.max(min,Math.min(max,Number(el.value)));el.value=c[key];enableMotion()};
  }
}
function syncMotion(){
  art.hidden=!(custom()||selectedArt);layer.hidden=!art.hidden;active=-2;
  if(art.hidden)draw();else paintPreview();
  $('#replayMotion').hidden=!!activeFile;
}
function enableMotion(){$('#motionOn').checked=true;syncMotion();if(!activeFile)replaySample()}
function replaySample(){
  cancelAnimationFrame(replayFrame);
  const start=performance.now();
  function tick(now){if(activeFile)return;const elapsed=(now-start)/1000;sampleTime=elapsed<3.05?elapsed:Math.max(.6,sampleGroup(selectedArt??legacyArt()).words.length-.4);paintPreview();if(elapsed<3.05)replayFrame=requestAnimationFrame(tick)}
  replayFrame=requestAnimationFrame(tick);
}
roleSelect.onchange=refreshMotion;$('#motionOn').onchange=syncMotion;
$('#motionTint').oninput=enableMotion;$('#replayMotion').onclick=replaySample;
file.addEventListener('change',syncMotion);refreshMotion();

let originalStyle=null,filterStyle='All',customStyles=[];
try{customStyles=JSON.parse(localStorage.getItem('phrase-styles-v1')||'[]').filter(x=>x.art&&x.roles)}catch{}
const copyStyle=structuredClone;
function controlValue(selector,value){
  const el=$(selector);el.value=value;
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
function applyStyle(src){
  try{const old=JSON.parse(localStorage.getItem('phrase-recent')||'[]');localStorage.setItem('phrase-recent',JSON.stringify([src.name,...old.filter(n=>n!==src.name)].slice(0,12)))}catch{}
  originalStyle=src;
  const s=copyStyle(src);
  selectedArt={...s.art,accentColor:s.accentColor};
  picker.selectedIndex=0;
  for(const role of Object.keys(config))Object.assign(config[role],s.roles[role]);

  for(const r of ['hero','small']){
    const focus=r==='hero';
    controlValue('[data-color="'+r+'"]',focus?s.art.color:s.normalColor);
    controlValue('[data-size="'+r+'"]',focus?s.focusSize:s.normalSize);
    controlValue('[data-opacity="'+r+'"]',focus?s.focusAlpha:s.normalAlpha);
  }
  controlValue('#overall',s.overall);$('#motionTint').value=s.tint;$('#motionOn').checked=s.motionOn??true;
  $('#styleName').textContent=s.name;$('#styleNotice').textContent='';
  refreshMotion();syncMotion();props();
  document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));
  for(const b of $('#styleGallery').children)b.setAttribute('aria-pressed',String(b.dataset.name===s.name));
  Promise.all([s.art.normal,s.art.focus,s.art.accent||s.art.normal].map(f=>document.fonts.load(font(f,40)))).then(paintPreview);
  if(!activeFile)replaySample();
}
function snapshot(){
  const value=s=>Number($(s).value);
  const art=copyStyle(selectedArt??legacyArt());art.color=$('[data-color="hero"]').value;
  return {art,roles:copyStyle(config),normalColor:$('[data-color="small"]').value,accentColor:art.accentColor||'#ffffff',tint:$('#motionTint').value,overall:value('#overall'),focusSize:value('[data-size="hero"]'),normalSize:value('[data-size="small"]'),focusAlpha:value('[data-opacity="hero"]'),normalAlpha:value('[data-opacity="small"]'),motionOn:custom()};
}
const filterNames=['All',...new Set(library.map(x=>x.category)),'Custom'];
const previewStates=new WeakMap(), visiblePreviews=new Set();
const reducedPreviews=matchMedia('(prefers-reduced-motion: reduce)');
let previewFrame=0,lastPaint=0;
function animatePreviews(now){
  previewFrame=0;
  if(document.hidden||reducedPreviews.matches||!visiblePreviews.size)return;
  if(now-lastPaint>=50){
    lastPaint=now;
    for(const card of visiblePreviews){
      const state=previewStates.get(card);
      state.draw(Math.min(((now-state.start)/1000)%(state.duration+.7),state.duration-.07));
    }
  }
  previewFrame=requestAnimationFrame(animatePreviews);
}
function schedulePreviews(){
  if(!previewFrame)previewFrame=requestAnimationFrame(animatePreviews);
}
const previewObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const state=previewStates.get(entry.target);
    if(entry.isIntersecting&&entry.target.isConnected){
      state.start=performance.now();visiblePreviews.add(entry.target);
    }else visiblePreviews.delete(entry.target);
  }
  schedulePreviews();
});
document.addEventListener('visibilitychange',schedulePreviews);
reducedPreviews.addEventListener('change',()=>{
  if(reducedPreviews.matches)for(const card of visiblePreviews)previewStates.get(card).draw();
  schedulePreviews();
});
function attachPreview(card,s){
  const canvas=card.querySelector('canvas'),ctx=canvas.getContext('2d');
  const art={...s.art,position:.51},group=sampleGroup(art),duration=group.words.length;
  const style={overall:s.overall/100*1.28,focusSize:s.focusSize/100,normalSize:s.normalSize/100,focusAlpha:s.focusAlpha/100,normalAlpha:s.normalAlpha/100,focusColor:art.color,normalColor:s.normalColor,accentColor:s.accentColor,tint:s.tint,motion:'none',effects:s.roles,end:duration};
  function draw(time=duration-.25){
    ctx.fillStyle='#141416';ctx.fillRect(0,0,360,216);
    paint(ctx,360,216,art,group,time,style);
  }
  previewStates.set(card,{draw,duration,start:performance.now()});draw();previewObserver.observe(card);
  Promise.all([art.normal,art.focus,art.accent||art.normal].map(f=>document.fonts.load(font(f,32)))).then(()=>{if(card.isConnected&&reducedPreviews.matches)draw()});
}
function gallery(){
  for(const card of $('#styleGallery').children){previewObserver.unobserve(card);visiblePreviews.delete(card)}
  $('#styleFilters').replaceChildren();$('#styleGallery').replaceChildren();
  for(const f of filterNames){
    const b=document.createElement('button');b.textContent=f;b.setAttribute('aria-pressed',String(f===filterStyle));
    b.onclick=()=>{filterStyle=f;gallery()};$('#styleFilters').append(b);
  }
  for(const s of [...library,...customStyles].filter(x=>filterStyle==='All'||x.category===filterStyle)){
    const b=document.createElement('button'),canvas=document.createElement('canvas');
    b.dataset.name=s.name;b.setAttribute('aria-pressed',String(originalStyle===s));canvas.width=360;canvas.height=216;
    canvas.setAttribute('aria-hidden','true');b.append(canvas,document.createTextNode(s.name));b.onclick=()=>{applyStyle(s);$('#libraryDialog').close()};$('#styleGallery').append(b);
    attachPreview(b,s);
  }
}
const fontChoices=[...new Set([...library.flatMap(s=>[s.art.normal,s.art.focus]),...arrangements.flatMap(a=>[a.normal,a.focus])])].sort();
function props(){
  const box=$('#presetProps');box.replaceChildren();if(!selectedArt)return;
  const a=selectedArt;
  function section(name){
    let group=Array.from(box.children).find(el=>el.dataset.group===name);
    if(!group){group=document.createElement('details');group.dataset.group=name;group.name='preset-section';const heading=document.createElement('summary');heading.textContent=name;group.append(heading);box.append(group)}
    return group;
  }
  for(const [title,key,choices,initial] of [
    ['Supporting font','normal',fontChoices],['Emphasis font','focus',fontChoices],['Accent font','accent',fontChoices,a.normal],
    ['Layout','layout',[...new Set(arrangements.map(x=>x.layout))]],['Alignment','align',['Preset','Left','Center','Right'],'Preset'],
    ['Emphasis ratio','ratio',[1,1.2,1.5,1.8,2,2.2,2.5],1.8],['Accent ratio','accentSize',[.6,.7,.8,1,1.2],1],
    ['Line spacing','spacing',[.7,1,1.3,1.6,2],1],['Tracking','tracking',[0,.5,1,2,3],0],['Vertical position','position',[.25,.4,.5,.6,.74,.85],.74],
    ['Shadow','shadow',[0,2,4,8],0],['Stroke','stroke',[0,.5,1,2],0],['Background','background',['transparent','#171719','#f3ded0','#924425'],'transparent']
  ]){
    const select=field(title,document.createElement('select'));section(['normal','focus','accent','ratio','accentSize','tracking'].includes(key)?'Typography':key==='position'?'Position':['stroke','shadow','background'].includes(key)?'Appearance':'Layout').append(select.parentElement);
    const current=a[key]??initial;
    [...new Set([...choices,current])].filter(v=>v!==undefined).forEach(v=>select.add(new Option(String(v).replace(':',' · '),String(v))));
    select.value=String(current);
    select.onchange=()=>{a[key]=typeof choices[0]==='number'?Number(select.value):select.value;paintPreview();if(['normal','focus','accent'].includes(key))document.fonts.load(font(a[key],40)).then(paintPreview)};
  }
  const color=field('Accent color',document.createElement('input'));section("Colors").append(color.parentElement);color.type='color';color.value=a.accentColor||'#ffffff';
  color.oninput=()=>{a.accentColor=color.value;paintPreview()};
}
$('#resetStyle').onclick=()=>{if(originalStyle)applyStyle(originalStyle);else applyStyle(library[0])};
const saveDialog=$('#saveDialog'),presetName=$('#presetName');
$('#saveStyle').onclick=()=>{
  presetName.value='';$('#saveError').textContent='';saveDialog.showModal();presetName.focus();
};
$('#cancelSave').onclick=()=>saveDialog.close();
$('#saveForm').onsubmit=e=>{
  e.preventDefault();const name=presetName.value.trim();
  if(!name){$('#saveError').textContent='Enter a preset name.';presetName.focus();return}
  const s={...snapshot(),name:name.trim(),category:'Custom'};const next=[...customStyles,s];
  try{localStorage.setItem('phrase-styles-v1',JSON.stringify(next));customStyles=next;filterStyle='Custom';gallery();applyStyle(s);saveDialog.close();$('#styleNotice').textContent='Saved in this browser.'}
  catch{$('#saveError').textContent='Could not save this preset. Check browser storage and try again.'}
};
document.querySelector('[aria-controls="style-panel"]').addEventListener('click',()=>{
  if(!$('#styleFilters').childElementCount)gallery();
});

v.addEventListener('timeupdate',()=>{
 for(const el of document.querySelectorAll('#choices .word')){
  el.classList.toggle('spoken',v.currentTime>=Number(el.dataset.start)&&v.currentTime<Number(el.dataset.end));
 }
});
v.addEventListener('loadedmetadata',()=>{

 $('#projectTitle').textContent=projectName||'Untitled project';
});
$('#replaceVideo').onclick=()=>file.click();
$('#browse').onclick=()=>{gallery();$('#searchStyles').value='';$('#libraryDialog').showModal()};
$('#closeLibrary').onclick=()=>$('#libraryDialog').close();
function searchStyles(){
 const q=$('#searchStyles').value.trim().toLowerCase();
 for(const card of $('#styleGallery').children){
  const s=[...library,...customStyles].find(x=>x.name===card.dataset.name);
  card.hidden=!((s.name+' '+s.category).toLowerCase().includes(q));
 }
}
$('#searchStyles').oninput=searchStyles;
$('#styleFilters').addEventListener('click',searchStyles);
gallery();
for(const i of [0,12,20,40]){
 const source=$('#styleGallery').children[i],card=source.cloneNode(true);
 attachPreview(card,library[i]);
 card.onclick=()=>{applyStyle(library[i]);if(groups.length){if(v.ended)v.currentTime=groups[0].words[0].timestamp[0];v.play().catch(()=>{})}};$('#quick').append(card);

}
applyStyle(library.find(s=>s.name===new URLSearchParams(location.search).get("style"))||library[12]);

if(location.hash==='#styles') $('#browse').click();

$('#chooseFile').onclick=()=>file.click();
const dropArea=$('#dropArea');
dropArea.ondragover=e=>{e.preventDefault();dropArea.classList.add('dragging')};
dropArea.ondragleave=()=>dropArea.classList.remove('dragging');
dropArea.ondrop=e=>{
  e.preventDefault();dropArea.classList.remove('dragging');
  const clip=e.dataTransfer.files[0];
  if(!clip)return;
  const transfer=new DataTransfer();transfer.items.add(clip);file.files=transfer.files;
  file.dispatchEvent(new Event('change',{bubbles:true}));
};

for(const event of ['click','input','change']){
  document.addEventListener(event,e=>{
    if(e.target.closest('.rail,#choices,#style-panel,#adjust,#libraryDialog')&&!e.target.closest('#searchStyles,.wordEditor'))persist();
  });
}
v.addEventListener('timeupdate',()=>{
  if(!v.paused&&performance.now()-lastTimeSave>2000){lastTimeSave=performance.now();persist()}
});
v.addEventListener('pause',()=>persist());
v.addEventListener('seeked',()=>persist());
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});

async function resumeEditor(id){
  const started=serial;
  const entry=await readDraft(id);
  if(!entry||started!==serial||!entry.file)return;
  if(id){persist();v.pause();busy(null);await writeDraft(entry.state,null,true)}

  const state=entry.state;
  restoring=true;
  try{
    const transfer=new DataTransfer();transfer.items.add(entry.file);file.files=transfer.files;
    draftId=state.id;openVideo(entry.file);phase=state.phase;groups=state.groups||[];checkpoint=state.language&&state.language!=='english'?null:state.checkpoint;
    const saved=(await listProjects()).find(p=>p.id===state.id);
    projectName=saved?.name||entry.file.name;$('#projectTitle').textContent=projectName;
    const base=[...library,...customStyles].find(s=>s.name===state.original);
    applyStyle({...state.style,name:base?.name||'Custom'});originalStyle=base||originalStyle;
    if(state.legacy){clearArt();layer.dataset.look=state.legacy}
    picker.value=state.arrangement;const index=modes.findIndex(b=>b.dataset.mode===state.motion);if(index>=0)selectMotion(index);
    syncMotion();updateTranscript();document.body.classList.toggle('has-captions',groups.length>0);
    download.hidden=!groups.length||phase==='processing';
    btn.textContent=phase==='retry'?'Retry captions':'Regenerate captions';
    const tab=Array.from(panelButtons).find(b=>b.getAttribute('aria-controls')===state.panel);
    if(tab)tab.click();
    status.textContent=state.message?.startsWith('Processed the full audio track')?(state.message.includes('Check caption coverage')||state.message.includes('Recognized words')?'Some speech could not be timed. Review the Words tab.':'Captions ready.'):state.message;
    const job=serial;
    v.addEventListener('loadedmetadata',()=>{if(serial===job&&Number.isFinite(v.duration)){v.currentTime=Math.min(state.time||0,v.duration);draw()}},{once:true});
  }finally{restoring=false}
  if(phase==='processing')generateCaptions();
}

let savedProjects=[];
const list=$('#savedProjects');
function renderHistory(){
  list.replaceChildren();
  const days=Number($('#projectPeriod').value),cutoff=new Date();
  cutoff.setHours(0,0,0,0);cutoff.setDate(cutoff.getDate()-days+1);
  const search=$('#projectSearch').value.trim().toLowerCase();
  let lastDate='';
  for(const project of savedProjects){
    if(!project.name.toLowerCase().includes(search)||(days&&project.updated<cutoff))continue;
    const date=new Date(project.updated),dateLabel=date.toLocaleDateString(undefined,{dateStyle:'long'});
    if(lastDate!==dateLabel){const heading=document.createElement('h3');heading.textContent=lastDate=dateLabel;list.append(heading)}
    const row=document.createElement('div'),open=document.createElement('button'),rename=document.createElement('button');
    row.className='projectRow';open.textContent=project.name;rename.textContent='Rename';
    open.onclick=()=>resumeEditor(project.id).catch(()=>{list.textContent='Could not open project.'});
    rename.onclick=()=>{
      const form=document.createElement('form'),input=document.createElement('input'),save=document.createElement('button'),cancel=document.createElement('button');
      input.value=project.name;input.maxLength=100;input.required=true;input.ariaLabel='Project name';
      save.textContent='Save';cancel.textContent='Cancel';cancel.type='button';cancel.onclick=renderHistory;
      form.append(input,save,cancel);row.replaceChildren(form);input.select();
      form.onsubmit=async e=>{e.preventDefault();const name=input.value.trim();if(!name)return;
        try{await renameProject(project.id,name);project.name=name;renderHistory()}catch{input.setCustomValidity('Could not save. Try again.');input.reportValidity()}};
    };
    row.append(open,rename);list.append(row);
  }
  if(!list.childElementCount)list.textContent=savedProjects.length?'No matching projects.':'Your saved projects will appear here.';
}
$('#projectSearch').oninput=$('#projectPeriod').onchange=renderHistory;
document.querySelector('.homeLink').onclick=()=>persist();
async function startEditor(){
  if(!new URLSearchParams(location.search).has('home'))await resumeEditor();
  if(!activeFile){savedProjects=await listProjects();renderHistory()}
}
startEditor().catch(()=>{$('#draftWarning').hidden=false});

const projectDialog=$('#projectDialog'),projectList=$('#projectList');
$('#previousProjects').onclick=async()=>{
  v.pause();projectDialog.showModal();projectList.textContent='Loading projects…';
  try{
    const projects=await listProjects();projectList.replaceChildren();
    if(!projects.length)projectList.textContent='Upload a video to start your first project.';
    for(const project of projects){
      const button=document.createElement('button'),name=document.createElement('strong'),detail=document.createElement('small');
      button.type='button';name.textContent=project.name;detail.textContent=(project.id===draftId?'Current · ':'')+new Date(project.updated).toLocaleString();
      button.append(name,detail);projectList.append(button);
      button.onclick=async()=>{
        if(project.id===draftId){projectDialog.close();return}
        projectList.inert=true;
        try{await resumeEditor(project.id);projectDialog.close()}
        catch{projectList.textContent='Could not open this project. Close and try again.'}
        finally{projectList.inert=false}
      };
    }
  }catch{projectList.textContent='Browser storage is unavailable.'}
};
$('#closeProjects').onclick=()=>projectDialog.close();
