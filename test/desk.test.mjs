import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDesk } from '../src/desk.mjs';

const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const {rules}=load('evidence/index.json');
const {check}=createDesk(rules);
const good=load('examples/rescan.json');
const mixed=load('examples/mixed.json');
const order=['RIDGE','DELTA','DUNE','CONE','LAKE','FOLD'];
const observe=tiles=>({kit:'RELIEF-06',pad:'EMPTY',passId:'test',
  readings:tiles.map((tile,i)=>({slot:i+1,tile}))});
function expectHold(result,code){
  assert.equal(result.status,'HOLD');
  assert.ok(result.problems.some(p=>p.code===code),code);
  assert.equal(result.release,false);
  assert.deepEqual(result.steps,[]);
}

test('two disjoint cycles need seven lifts, even with every ID present',()=>{
  const before=structuredClone(mixed);
  const r=check(mixed);
  assert.deepEqual(r.cycles,[[1,3,2],[4,5]]);
  assert.deepEqual(r.steps.map(s=>[s.from,s.to]),
    [[1,'PAD'],[3,1],[2,3],['PAD',2],[4,'PAD'],[5,4],['PAD',5]]);
  assert.deepEqual(mixed,before);
  assert.deepEqual(check({...mixed,readings:[...mixed.readings].reverse()}),r);
  assert.equal(r.release,false);
});

test('six rows, repeated ID, missing label: no invented replacement',()=>{
  const r=check(load('examples/collision.json'));
  expectHold(r,'repeated_tile'); expectHold(r,'missing_id');
  assert.deepEqual(r.problems[0],{code:'repeated_tile',tile:'CONE',row:6,slot:6,other:5,first:5});
  assert.equal(r.problems[1].tile,'FOLD');
  assert.deepEqual(r.used,['layout','intake']);
});

test('incomplete sheets, missing slots, unknown spelling and an occupied pad stop the plan',()=>{
  for(const x of [null,{},[],{...good,unchecked:'field'}]) expectHold(check(x),'sheet_shape');
  expectHold(check({...good,kit:'other'}),'wrong_kit');
  expectHold(check({...good,passId:''}),'pass_id');
  expectHold(check({...good,readings:Array(13).fill(good.readings[0])}),'too_many_rows');
  expectHold(check(load('examples/pad-occupied.json')),'pad_not_clear');
  expectHold(check(observe(order.slice(0,5))),'missing_slot');
  for (const bad of ['ridGe','RIDGE ',0,'ALIEN',undefined]) {
    expectHold(check(observe([bad,...order.slice(1)])),'foreign_tile');
  }
  expectHold(check(observe([null,...order.slice(1)])),'unreadable');
  for(const slot of [0,7,2.1,'1',undefined]) {
    const s=structuredClone(good); s.readings[0].slot=slot;
    expectHold(check(s),'invalid_row');
  }
  const dup=structuredClone(good);
  dup.readings[0].slot=2;
  expectHold(check(dup),'repeated_slot');
  expectHold(check(dup),'missing_slot');
});

test('repair plan, mis-seated follow-up and independent observation stay distinct',()=>{
  assert.equal(check(good).status,'IN_PLACE');
  assert.equal(check(mixed,good).status,'RECHECKED');
  assert.equal(check(mixed,good).release,false);
  expectHold(check(mixed,{...good,passId:mixed.passId}),'reused_pass');
  expectHold(check(mixed,{...mixed,passId:'new'}),'rescan_misplaced');
  expectHold(check(mixed,{...good,pad:null}),'pad_not_clear');
  expectHold(check(mixed,null),'sheet_shape');
  expectHold(check(load('examples/collision.json'),good),'repeated_tile');
});

test('a valid alternative layout changes the plan; unsupported policies are refused',()=>{
  const alt=structuredClone(rules);
  alt.layout.order=mixed.readings.map(r=>r.tile);
  assert.equal(createDesk(alt).check(mixed).status,'IN_PLACE');
  assert.equal(createDesk(alt).check(good).steps.length,7);
  alt.moves.capacity=2;
  assert.throws(()=>createDesk(alt),/Unsupported/);
  const unsupported=structuredClone(rules);
  unsupported.rescan.autoRelease=true;
  assert.throws(()=>createDesk(unsupported),/Unsupported/);
});

test('every ordered substitution of one existing ID for another is held',()=>{
  let checked=0;
  for(let i=0;i<6;i++) for(let j=0;j<6;j++) if(i!==j){
    const tiles=[...order]; tiles[i]=tiles[j];
    const r=check(observe(tiles));
    expectHold(r,'repeated_tile');
    expectHold(r,'missing_id');
    checked++;
  }
  assert.equal(checked,30);
});

test('minimum lifts for all 720 returns, checked independently over 5,040 states',()=>{
  // Breadth-first distances from the goal. Explore every legal lift, even
  // temporarily moving already-correct tiles. No cycle code from the planner.
  const goal=[...order,null], key=v=>v.join('|');
  const queue=[goal], distances=new Map([[key(goal),0]]);
  for (let head=0;head<queue.length;head++){
    const state=queue[head], empty=state.indexOf(null);
    for(let i=0;i<state.length;i++){
      if(i===empty) continue;
      const next=state.slice(); next[empty]=state[i]; next[i]=null;
      if(distances.has(key(next))) continue;
      queue.push(next); distances.set(key(next),distances.get(key(state))+1);
    }
  }
  assert.equal(queue.length,5040);
  const idx=s=>s==='PAD'?6:s-1;
  let count=0;
  for(const initial of queue){
    if(initial[6]!==null) continue;
    const result=check(observe(initial.slice(0,6))), trial=initial.slice();
    assert.equal(result.steps.length,distances.get(key(initial)));
    assert.equal(result.status,result.steps.length?'RESEAT':'IN_PLACE');
    assert.equal(result.release,false);
    for(const {from,to,tile} of result.steps){
      assert.ok(tile);
      assert.equal(trial[idx(from)],tile);
      assert.equal(trial[idx(to)],null);
      if(from!=='PAD') assert.notEqual(tile,goal[idx(from)]);
      trial[idx(to)]=tile;
      trial[idx(from)]=null;
    }
    assert.deepEqual(trial,goal);
    count++;
  }
  assert.equal(count,720);
});
