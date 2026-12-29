// The offline view uses a snapshot of the already-checked rule records.
const $=id=>document.getElementById(id);
const put=(id,value)=>{ $(id).textContent=value; };
const idx=n=>String(n).padStart(2,'0');
let zh=navigator.language.toLowerCase().startsWith('zh');
const say=(en,cn)=>zh?cn:en;
const cnNames={RIDGE:'山脊',DELTA:'三角洲',DUNE:'沙丘',CONE:'锥峰',LAKE:'湖泊',FOLD:'褶皱'};
const name=id=>say(id,cnNames[id]);
const {pin,rules,checks}=bundle;
const {order}=rules.layout;
const {check}=createDesk(rules);
const spot=id=>id==='PAD'?say('PAD','暂存垫'):idx(id);
const where=id=>id==='PAD'?spot(id):say('Seat ','槽 ')+spot(id);
let scene=0, step=0, custom, sheet, decision;
function add(parent,tag,cls,value) {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  if (value!==undefined) el.textContent=value;
  parent.append(el);
  return el;
}
function render(){
  document.documentElement.lang=zh?'zh-CN':'en';
  for(const el of document.querySelectorAll('[data-en]')) el.textContent=say(el.dataset.en,el.dataset.zh);
  put('language',say('中文','EN'));
  const names=[say('Mixed tray','错位归还'),say('Duplicate ID','重号漏件'),
    say('Pad occupied','暂存垫被占'),say('Fresh rescan','独立复点')];
  if(custom) names.push(say('Your readings','自定义记录'));
  $('scenes').setAttribute('aria-label',say('Cases','归还案例'));
  $('scenes').replaceChildren();
  names.forEach((label,i)=>{
    const button=add($('scenes'),'button');
    add(button,'small','',idx(i+1));
    button.append(' '+label);
    button.setAttribute('aria-pressed',String(i===scene));
    button.onclick=()=>{ scene=i; step=0; render(); $('scenes').children[scene].focus({preventScroll:true}); };
  });
  sheet=[cases.mixed,cases.collision,cases.busy,cases.rescan,custom][scene];
  decision=scene===3?check(cases.mixed,sheet):check(sheet);
  describe(); draw(); showCards();
}
function describe(){
  const {status,steps,wrong,cycles}=decision;
  const plan=status==='RESEAT',hold=status==='HOLD',rescan=status==='RECHECKED';
  $('controls').hidden=!plan;
  $('status').className=plan?'':hold?'hold':'done';
  put('status',plan?say('RESEAT','重新摆放'):hold?say('HOLD FOR RECOUNT','暂停 · 先复查'):
    rescan?say('RESCAN MATCHED','复点一致'):say('IN PLACE','槽位一致'));
  if(plan){
    put('headline',say(steps.length+' lifts · one pad',steps.length+' 次搬移 · 一个暂存垫'));
    put('detail',say('All six IDs are present. '+wrong.length+' misplaced tiles form '+cycles.length+
      (cycles.length===1?' cycle.':' cycles.')+' Each cycle needs one extra lift through the pad.',
      '六件齐全，'+wrong.length+' 件错位，形成 '+cycles.length+' 个错位环。每个环都要多搬一次，借暂存垫腾出空位。'));
  } else if (hold){
    put('headline',say('Pause the return','暂不安排搬移'));
    put('detail',say('Check these observations before moving any tile. A count alone cannot identify the contents.',
      '先重查下方记录。只看件数，无法确认每一槽中的实物。'));
  } else {
    put('headline',rescan?say('Two separate readings','两份独立记录'):say('All six seats match','六个槽位都正确'));
    put('detail',rescan?say('AM-01 needed seven lifts. PM-01 is a separate simulated return sheet with a different pass ID.',
      'AM-01 需要搬七次。PM-01 是使用另一记录号的模拟复点表。'):
      say('No lift is needed for this observation.','这份记录无需搬移。'));
  }
}
function block(holder,position,tile,next){
  holder.className='slot';
  if(next?.from===position) holder.classList.add('current');
  if(next?.to===position) holder.classList.add('destination');
  if(position!=='PAD' && tile && tile!==order[position-1]) holder.classList.add('miss');
  if(tile==='BUSY'||tile==='UNKNOWN'||tile===null){
    const label=tile==='BUSY'?say('Occupied','垫上有物'):tile==='UNKNOWN'?say('Unknown','未知'):
      position==='PAD'?say('PAD · Empty','暂存垫 · 空'):say('Vacant','空槽');
    add(holder,'div','empty',label);
  } else {
    const obj=add(holder,'div','tile');
    obj.innerHTML=relief(tile); // Only one of the six built-in drawings.
    add(obj,'div','slotname',name(tile));
  }
}
function explain(p){
  switch(p.code){
    case 'repeated_tile':return say(p.tile+' was read at seats '+idx(p.other)+' and '+idx(p.slot)+'. Check both labels.',
      name(p.tile)+' 同时出现在 '+idx(p.other)+' 和 '+idx(p.slot)+' 槽，请重读两处标识。');
    case 'missing_id':return say('No reading for '+p.tile+'. Do not infer its location.', '未读到'+name(p.tile)+'，不能猜测它在哪一槽。');
    case 'unreadable':return say('Read the physical label at '+idx(p.slot)+' again.', '请重查 '+idx(p.slot)+' 槽的实物标识。');
    case 'pad_not_clear':return say('The staging pad is occupied. Clear it and check again.', '暂存垫被占用，清空后再复查。');
    default:return p.code;
  }
}
function draw(){
  const {steps,problems,status}=decision;
  const next=steps[step], plan=steps.length>0;
  const positions=Object.fromEntries(sheet.readings.map(r=>[r.slot,r.tile??'UNKNOWN']));
  positions.PAD=sheet.pad==='EMPTY'?null:'BUSY';
  for(const lift of steps.slice(0,step)){
    positions[lift.to]=positions[lift.from];
    positions[lift.from]=null;
  }
  put('view',step?say('PREVIEW ','模拟 ')+step+' / '+steps.length:say('OBSERVED ','模拟记录 ')+sheet.passId);
  const tray=$('tiles');
  tray.replaceChildren();
  order.forEach((tile,i)=>{
    const box=add(tray,'div');
    const top=add(box,'div','seathead');
    add(top,'span','',idx(i+1));top.append(' '+name(tile));
    block(add(box,'div'),i+1,positions[i+1],next);
  });
  $('pad').replaceChildren();
  block($('pad'),'PAD',positions.PAD,next);
  const hint=$('caption');
  hint.replaceChildren();
  const list=$('plan');list.replaceChildren();
  if(plan){
    if(next){
      add(hint,'b','',say('Next lift ','下一步 ')+idx(step+1)+' · '+name(next.tile));
      hint.append(where(next.from)+' → '+where(next.to));
    }else{
      add(hint,'b','',say('Preview complete','模拟完成'));
      hint.append(say('Take a fresh reading of the real tray.','请另做一次实物复点。'));
    }
    steps.forEach((s,i)=>{
      const btn=add(list,'button','move'+(i===step?' active':i<step?' past':''));
      btn.setAttribute('aria-label',say('Preview lift ','预览第 ')+(i+1)+say(' · ',' 步 · ')+name(s.tile)+' '+spot(s.from)+' → '+spot(s.to));
      add(btn,'span','index',i<step?'✓':idx(i+1));
      add(btn,'span','',name(s.tile));
      const route=add(btn,'span','route',spot(s.from));
      add(route,'i','',' → ');route.append(spot(s.to));
      btn.onclick=()=>{step=i+1;draw();$('plan').children[i].focus({preventScroll:true});};
    });
    $('back').disabled=step===0;
    $('start').disabled=step===0;
    put('forward',next?say('Lift ','执行第 ')+idx(step+1)+say(' →',' 步 →'):say('Replay','再看一遍'));
    put('caution',say('Preview only. Staff must re-read the tray after moving tiles. A plan cannot stand in for that second pass.',
      '这里只演示方案。实物归位后，工作人员须另行复点，模拟结果不能当作复点记录。'));
  }else if(status==='HOLD'){
    add(hint,'b','',say('No move plan','没有搬移方案'));
    hint.append(say('Recount first.','先核对现场。'));
    problems.forEach(p=>add(list,'div','finding',explain(p)));
    put('caution',say('Use Edit readings to try a corrected sheet. No automatic substitution.','可在“编辑记录”中重试，不会自动补齐缺号。'));
  }else{
    add(hint,'b','',say('Position check complete','位置核对完成'));
    hint.append(say('Pad clear · six seats matched','暂存垫为空 · 六槽一致'));
    add(list,'div','finding checked',say('0 misplaced · 0 missing · 0 lifts','0 错位 · 0 缺失 · 0 次搬移'));
    put('caution',say('A distinct pass ID cannot establish who checked the tray. Staff decide whether to lend again.',
      '记录号不同并不能证明由谁复点。能否再次借出由工作人员确认。'));
  }
}
function showCards(){
  const box=$('cards');box.replaceChildren();
  const labels={layout:say('Seat key','槽位表'),intake:say('Intake stop rules','暂停条件'),
    moves:say('Minimum-lift rule','最少搬移规则'),rescan:say('Independent observation','独立复点')};
  for(const key of decision.used){
    const c=checks[key], d=add(box,'details');
    const summary=add(d,'summary','',labels[key]+'  ·  “'+c.query+'”');
    add(summary,'span','',c.receiptId);
    add(d,'pre','',cardText[key]);
    add(d,'pre','',c.path+'\n'+c.receiptId+'\nObject  '+c.objectId+'\nBundle  '+c.bundleSha256);
  }
  put('pins',say('From the source repository','在源码目录运行')+
    '\n\nnpm ci --ignore-scripts --no-audit --no-fund\nnpm test\n\n'+
    'evidence/relief.v5\nSHA-256    '+pin.sha256+'\nState root '+pin.stateRoot);
}
function fillEntries(items){
  const box=$('entries');box.replaceChildren();
  items.forEach((tile,i)=>{
    const label=add(box,'label','',where(i+1));
    const select=add(label,'select');
    for(const id of order) select.append(new Option(name(id),id));
    select.append(new Option(say('Unknown','未知'),''));
    select.value=tile||'';
  });
}
$('edit').onclick=()=>{
  fillEntries(order.map((_,i)=>sheet.readings.find(r=>r.slot===i+1)?.tile));
  $('padClear').checked=sheet.pad==='EMPTY';
  $('editor').showModal();
};
$('cancel').onclick=()=>$('editor').close();
$('mix').onclick=()=>{
  const a=order.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  fillEntries(a);
};
$('run').onclick=()=>{
  custom={kit:rules.layout.kit,passId:'DESK',pad:$('padClear').checked?'EMPTY':'OCCUPIED',
    readings:[...$('entries').querySelectorAll('select')].map((e,i)=>({slot:i+1,tile:e.value||null}))};
  scene=4; step=0; $('editor').close(); render();
};
$('forward').onclick=()=>{step=step<decision.steps.length?step+1:0;draw();};
$('back').onclick=()=>{step=Math.max(0,step-1);draw();};
$('start').onclick=()=>{step=0;draw();};
$('language').onclick=()=>{zh=!zh;render();};
render();
