import assert from 'node:assert/strict';
import {recognizeWindow,windows} from '../dist/windows.mjs';
const output=[];
const calls=[];
for(const window of windows(65)){
  let n=0;
  const audio=new Float32Array(Math.round((window.right-window.left)*16000));
  const result=await recognizeWindow(audio,window,async()=>{
    n++;
    if(window.start===40 && n===1)return [{text:'edge',timestamp:[3,null]}];
    return [{text:'speech',timestamp:[2,3]}];
  });
  calls.push(n);
  output.push(...result.words);
}
assert.deepEqual(calls,[1,1,4,1]);
assert(output.some(w=>w.timestamp[0]===48+1));
assert(output.at(-1).timestamp[0]>=60);
const missing=await recognizeWindow(new Float32Array(160000),{start:0,end:10,left:0,right:10},async()=>[{text:'missing',timestamp:[null,null]},{text:'valid',timestamp:[2,3]}]);
assert(missing.incomplete>0 && missing.words.length>0);

// A lone valid timestamp at 59s used to bypass recovery for the entire window.
const section={start:40,end:60,left:38,right:62};
const signal=new Float32Array(24*16000).fill(.02);
let passes=0;
const recovered=await recognizeWindow(signal,section,async()=>{
  passes++;
  if(passes===1)return [{text:'last',timestamp:[21,21.4]}];
  return [{text:'recovered',timestamp:[1.5,2]}];
});
assert.equal(passes,4);
assert(recovered.words.some(w=>w.timestamp[0]<45));
assert(recovered.words.some(w=>w.text==='last'));
assert(recovered.gaps.length>0);
const silence=await recognizeWindow(signal.fill(0),section,async()=>[]);
assert.deepEqual(silence.gaps,[]);
