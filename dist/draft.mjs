// Keep the media separate so changing a word never rewrites the video.
let connection;
async function database(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const request=indexedDB.open('shortagents-editor',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('draft');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return connection;
}
export async function readDraft(){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('draft'),store=tx.objectStore('draft');
    const media=store.get('media'),state=store.get('state');
    tx.oncomplete=()=>resolve(media.result&&state.result?{file:media.result,state:state.result}:null);
    tx.onabort=()=>reject(tx.error);
  });
}
export async function writeDraft(state,file){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('draft','readwrite'),store=tx.objectStore('draft');
    if(file){store.put(file,'media');store.put(state,'state');store.put(state.id,'id')}
    else{
      const owner=store.get('id');
      owner.onsuccess=()=>{if(owner.result===state.id)store.put(state,'state')};
    }
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
  });
}
