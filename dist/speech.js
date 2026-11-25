import {captionWords} from './segments.mjs';
import {audibleGaps} from './windows.mjs';
let recognizer;
self.onmessage=async({data:{audio,window}})=>{
  try{
    if(!recognizer){
      const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      recognizer=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny');
    }
    const output=await recognizer(audio,{language:'english',task:'transcribe',return_timestamps:'word'});
    const result=captionWords(output.chunks??[],window.start,window.end);
    self.postMessage({...result,gaps:audibleGaps(audio,window,result.words)});
  }catch(error){self.postMessage({error:error.message})}
};
