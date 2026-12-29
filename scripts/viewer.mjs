// Bundle a static demo from the exact engine and the checked public evidence.
// No npm runtime or server is required to open the resulting HTML file.
import { mkdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cards,root,json,read } from './knolo.mjs';
import { inspect } from './evidence.mjs';

const load=f=>read(join(root,f)).replaceAll('\r\n','\n');
const bundle=await inspect();
const cardText=Object.fromEntries(cards.map(([key,file])=>[key,load('cards/'+file)]));
const cases=Object.fromEntries(['mixed','collision','rescan','pad-occupied'].map(k=>[
  k==='pad-occupied'?'busy':k,json(join(root,'examples',k+'.json'))]));
const code=[
  'const {bundle,cardText,cases}='+JSON.stringify({bundle,cardText,cases}).replaceAll('<','\\u003c')+';',
  ...['src/desk.mjs','src/relief.mjs','web/desk.js'].map(f=>load(f).replace(/^export /gm,''))
].join('\n');
if(/<\/script/i.test(code)) throw new Error('Unexpected script boundary');
const html=load('web/desk.html')
  .replace('/* CODE */',()=>code)
  .replace('/* STYLE */',()=>load('web/desk.css'))
  .replace('<!-- NOTICE -->',()=>(load('NOTICE')+'\n'+load('LICENSE'))
    .replaceAll('&','&amp;').replaceAll('<','&lt;'));
mkdirSync(join(root,'review'),{recursive:true});
writeFileSync(join(root,'review','cratecheck.html'),html);
console.log('review/cratecheck.html',Buffer.byteLength(html),'bytes');
