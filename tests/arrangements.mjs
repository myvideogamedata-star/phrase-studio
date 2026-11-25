import assert from 'node:assert/strict';
import fs from 'node:fs';
import {arrangements,paint,sampleGroup} from '../dist/arrangements.mjs';
assert.equal(arrangements.length,30);
const css=fs.readFileSync('dist/typefaces.css','utf8');
for(const m of css.matchAll(/src:url\("([^"]+)"\)/g))assert(fs.statSync('dist/'+m[1]).size>1000);
for(const a of arrangements){
  for(const spec of [a.normal,a.focus]){
    const family=spec.split(':')[0];
    assert(family==='Anton'||css.includes('font-family:"'+family+'"'),family);
  }
  for(const [w,h] of [[1080,1920],[1920,1080],[1080,1080]]){
    let visible=0;
    const ctx=new Proxy({measureText:t=>({width:t.length*25,actualBoundingBoxLeft:1,actualBoundingBoxRight:t.length*25,actualBoundingBoxAscent:30,actualBoundingBoxDescent:5}),fillText(){visible++}}, {get:(o,k)=>o[k]??(()=>{})});
    const group=sampleGroup(a);
    paint(ctx,w,h,a,group,Infinity,{overall:1,focusSize:1,normalSize:1,focusAlpha:1,normalAlpha:1,focusColor:a.color,normalColor:'white',motion:'none'});
    assert.equal(visible,group.words.length);
  }
}
