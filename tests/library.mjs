import assert from 'node:assert/strict';
import fs from 'node:fs';
import {library} from '../dist/library.mjs';
assert.equal(new Set(library.map(s=>s.name)).size,50);
assert.equal(new Set(library.map(s=>s.category)).size,5);
const css=fs.readFileSync('dist/typefaces.css','utf8');
for(const s of library){
 for(const spec of [s.art.normal,s.art.focus]){
  const [family,w='400']=spec.split(':');
  assert(family==='Anton'||css.split('@font-face').some(f=>f.includes('"'+family+'"')&&f.includes('font-weight:'+parseInt(w)+';')),spec);
 }
 assert.equal(s.vfx,undefined);assert.equal(Object.keys(s.roles).length,3);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
}
