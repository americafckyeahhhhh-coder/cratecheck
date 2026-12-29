// Rebuild from four public cards, mount the exact distributed V5 artifact,
// then bind each Rule line to a replayed query and an authorized object read.
import { join } from 'node:path';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { cards, root, read, json, write, sandbox } from './knolo.mjs';

const release = join(root,'evidence');
const imageAt = folder => ({
  pack: join(folder,'relief.v5'),
  policy: join(folder,'policy.json'),
  pin: json(join(folder,'pin.json'))
});

export async function inspect(mode='verify',log=console.log) {
  assert.ok(['verify','record','rebuild'].includes(mode));
  const local = sandbox();
  const recording = mode !== 'verify';
  const folder = mode === 'rebuild' ? join(local.dir,'new-evidence') : release;
  const fresh = local.build();
  if (recording) {
    assert.ok(!existsSync(folder),'Refusing to overwrite an existing evidence directory');
    mkdirSync(folder);
    copyFileSync(fresh.pack,join(folder,'relief.v5'));
    copyFileSync(fresh.policy,join(folder,'policy.json'));
    write(join(folder,'pin.json'),fresh.pin);
  }
  const image=imageAt(folder);
  assert.deepEqual(image.pin,fresh.pin,'Fresh source pin differs');
  assert.ok(readFileSync(image.pack).equals(readFileSync(fresh.pack)),'Fresh image differs');
  assert.deepEqual(json(image.policy),json(fresh.policy));
  const config=local.mount(image);
  const checks={}, rules={};
  await local.withMcp(config,async call=>{
    const verification=await call('knolo_verify',{imageId:'relief'});
    const [v]=verification.results;
    assert.ok(v.valid && v.byteSha256===image.pin.sha256 && v.stateRoot===image.pin.stateRoot);
    for(const [key,filename,query] of cards){
      const search=await call('knolo_search',{query,imageIds:['relief'],limit:4});
      assert.equal(search.hits.length,1,query);
      const {imageId,objectId,stateRoot,receiptId,planRoot,resultRoot,match}=search.hits[0];
      assert.equal(imageId,'relief');
      assert.equal(match,'all');
      assert.equal(stateRoot,image.pin.stateRoot);
      assert.equal(search.receipts[0].receiptId,receiptId);
      const {content}=await call('knolo_get',{imageId,objectId,stateRoot});
      const path='cards/'+filename;
      assert.ok(content.startsWith('source: '+path+'\n'));
      assert.equal(content.slice(content.indexOf('\n\n')+2),read(join(root,path)).trim());
      const entries=content.split('\n').filter(line=>line.startsWith('Rule '));
      assert.equal(entries.length,1);
      const rule=JSON.parse(entries[0].slice(5));
      assert.equal(rule.key,key);
      rules[key]=rule;

      const bundle=join(folder,key+'.receipt.json');
      if (recording) local.cli('receipt','export',receiptId,'--config',config,'--out',bundle);
      const verify=local.cli('receipt','verify',bundle,'--pack',image.pack);
      const cite=local.cli('receipt','cite',bundle,'--pack',image.pack);
      const checked=JSON.parse(verify), cited=JSON.parse(cite);
      const {receipt:r}=json(bundle);
      assert.ok(checked.ok && checked.decision==='allow' && checked.integrity==='record-and-replay');
      assert.equal(checked.receiptId,r.receiptId);
      assert.equal(checked.stateRoot,stateRoot);
      assert.equal(checked.byteSha256,image.pin.sha256);
      assert.equal(cited.pack.stateRoot,stateRoot);
      assert.equal(cited.pack.byteSha256,image.pin.sha256);
      // Calls get new receipt IDs and times. Compare the stable retrieval facts.
      assert.equal(r.query,query);
      assert.equal(r.hitCount,1);
      assert.equal(r.queryResult.planRoot,planRoot);
      assert.equal(r.queryResult.resultRoot,resultRoot);
      assert.deepEqual(r.returned,[{objectId,start:0,end:Buffer.byteLength(content)}]);
      const outputs={verify,cite};
      for (const [verb,raw] of Object.entries(outputs)) {
        const out=join(folder,key+'.'+verb+'.json');
        if(recording) writeFileSync(out,raw+'\n');
        assert.deepEqual(json(out),JSON.parse(raw),'Output changed: '+out);
      }
      checks[key]={query,path,objectId,receiptId:r.receiptId,bundleSha256:cited.bundleSha256};
      log('OK',key,JSON.stringify(query),r.receiptId,checked.integrity);
    }
  });
  const result={pin:image.pin,checks,rules};
  const index=join(folder,'index.json');
  if(recording) write(index,result);
  assert.deepEqual(result,json(index));
  log('Canonical image',image.pin.sha256);
  if(mode==='rebuild') log('Fresh local bundles:',folder);
  return result;
}
