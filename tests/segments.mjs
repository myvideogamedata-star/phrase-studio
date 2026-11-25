import assert from 'node:assert/strict';
import {quietCut,captionWords} from '../dist/segments.mjs';
const samples=new Float32Array(25*16000).fill(.3);
samples.fill(0,22*16000,22*16000+800);
assert.equal(quietCut(samples,false),22*16000+400);
assert.equal(quietCut(samples,true),samples.length);
const chunks=[{text:'middle',timestamp:[1,null]},{text:'words',timestamp:[1.5,2]},{text:'end',timestamp:[2,null]},{text:'unknown',timestamp:[null,null]}];
assert.deepEqual(captionWords(chunks,40,60),{words:[{text:'middle',timestamp:[41,41.5]},{text:'words',timestamp:[41.5,42]},{text:'end',timestamp:[42,60]}],untimed:['unknown']});
