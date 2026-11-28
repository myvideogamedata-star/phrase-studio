let connection;
const key=(type,id)=>type+':'+id;
function database(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const request=indexedDB.open('shortagents-editor',2);
    request.onupgradeneeded=event=>{
      const db=request.result,tx=request.transaction;
      const drafts=event.oldVersion===0?db.createObjectStore('draft'):tx.objectStore('draft');
      const projects=db.createObjectStore('projects',{keyPath:'id'});
      if(event.oldVersion===1){
        const state=drafts.get('state'),media=drafts.get('media');
        media.onsuccess=()=>{
          const file=media.result,s=state.result;
          if(!file||!s?.id)return;
          drafts.put(file,key('media',s.id));drafts.put(s,key('state',s.id));
          projects.put({id:s.id,name:file.name,updated:Date.now()});
          drafts.delete('state');drafts.delete('media');
        };
      }
    };
    request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result)};
    request.onerror=()=>reject(request.error);
  });
  return connection;
}
export async function listProjects(){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const request=db.transaction('projects').objectStore('projects').getAll();
    request.onsuccess=()=>resolve(request.result.sort((a,b)=>b.updated-a.updated));
    request.onerror=()=>reject(request.error);
  });
}
export async function readDraft(id){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('draft'),store=tx.objectStore('draft');
    let media,state;
    function read(selected){if(selected){media=store.get(key('media',selected));state=store.get(key('state',selected))}}
    if(id)read(id);else{const active=store.get('id');active.onsuccess=()=>read(active.result)}
    tx.oncomplete=()=>resolve(media?.result&&state?.result?{file:media.result,state:state.result}:null);
    tx.onabort=()=>reject(tx.error);
  });
}
export async function writeDraft(state,file,activate=false){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['draft','projects'],'readwrite'),store=tx.objectStore('draft'),projects=tx.objectStore('projects');
    if(file||activate)store.put(state.id,'id');
    if(file){
      store.put(file,key('media',state.id));store.put(state,key('state',state.id));
      projects.put({id:state.id,name:file.name,updated:Date.now()});
    }else{
      const project=projects.get(state.id);
      project.onsuccess=()=>{if(project.result){store.put(state,key('state',state.id));projects.put({...project.result,updated:Date.now()})}};
    }
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  });
}

export async function renameProject(id,name){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects'),request=store.get(id);
    request.onsuccess=()=>{if(request.result)store.put({...request.result,name})};
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  });
}
