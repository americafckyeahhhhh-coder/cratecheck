// Exercise the actual command as an agent host would. Only JSON belongs on stdout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { json, root } from '../scripts/knolo.mjs';
import { join } from 'node:path';

const index=json(join(root,'evidence','index.json'));
const run=(...paths)=>spawnSync(process.execPath,['scripts/review.mjs',...paths],{
  cwd:root,encoding:'utf8',windowsHide:true,timeout:60000
});

for(const [code,status,keys,files] of [
  [1,'RESEAT','layout intake moves rescan',['mixed']],
  [2,'HOLD','layout intake',['collision']],
  [2,'HOLD','layout intake',['pad-occupied']],
  [0,'IN_PLACE','layout intake rescan',['rescan']],
  [0,'RECHECKED','layout intake rescan',['mixed','rescan']],
  [2,'HOLD','layout intake rescan',['mixed','mixed']]
]){
  test(files.join(' + ')+' returns '+status+' with just the relevant receipts',()=>{
    const p=run(...files.map(f=>'examples/'+f+'.json'));
    assert.ifError(p.error);
    assert.equal(p.status,code,p.stderr);
    const {result,citations,pin}=JSON.parse(p.stdout);
    assert.equal(result.status,status);
    assert.equal(result.release,false);
    assert.equal(result.steps.length,status==='RESEAT'?7:0);
    assert.deepEqual(Object.keys(citations),keys.split(' '));
    for(const k of result.used) assert.deepEqual(citations[k],index.checks[k]);
    assert.deepEqual(pin,index.pin);
  });
}

test('invalid usage, missing file, directory and invalid JSON produce no report',()=>{
  for(const args of [[],['LICENSE'],['examples/no-such-file.json'],['examples'],['a','b','c']]){
    const p=run(...args);
    assert.ifError(p.error);
    assert.equal(p.status,3);
    assert.equal(p.stdout,'');
    assert.ok(p.stderr.trim());
  }
});
