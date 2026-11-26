import {recognizeWindow} from './windows.mjs';
let recognizer;
self.onmessage=async({data:{audio,window}})=>{
  try{
    if(!recognizer){
      const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      recognizer=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny');
    }
    const result=await recognizeWindow(audio,{...window,right:window.end},async samples=>{
      const output=await recognizer(samples,{language:'english',task:'transcribe',return_timestamps:'word'});
      return output.chunks??[];
    });
    self.postMessage(result);
  }catch(error){self.postMessage({error:error.message})}
};
