import assert from 'node:assert/strict';
import {animatedText,entrance,emphasis,dynamic,exit,combos,defaults} from '../dist/motion.mjs';
assert.equal(entrance.length+emphasis.length+dynamic.length+exit.length-4,55);
const word={i:1,main:true,text:'Café',x:40,y:20,start:.1,end:.6,size:36,width:100,ascent:28,descent:7};
let depth=0;
const ctx=new Proxy({globalAlpha:1,fillStyle:'#fff',save(){depth++},restore(){depth--},measureText:s=>({width:s.length*10}),createLinearGradient:()=>({addColorStop(n){assert(n>=0&&n<=1)}})},{get:(o,k)=>o[k]??((...args)=>args.filter(a=>typeof a==='number').forEach(n=>assert(Number.isFinite(n))))});
for(const level of ['Letter','Word','Line','Caption']){
 for(const [key,options] of [['enter',entrance],['active',emphasis],['build',dynamic],['leave',exit]]){
  for(let i=0;i<options.length;i++)for(const time of [.11,.3,.78,.97,1.1]){
    animatedText(ctx,word,{time,phraseStart:0,phraseEnd:1,lineStart:.05,lineEnd:.7,lineIndex:0,wordCount:3,lineX:50,centerX:50,centerY:20,accent:'#ffc871',pixelScale:1},{...defaults(),level,[key]:i});
    assert.equal(depth,0);
  }
 }
}
assert.equal(combos.length,12);
