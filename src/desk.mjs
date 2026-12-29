// Apache-2.0. A sheet describes an observation, never the projected end of a plan.
// Only the four declarative records in the checked cards are consumed as data.
const shape = (x,keys) => !!x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).length === keys.length && keys.every(k=>Object.hasOwn(x,k));

export function createDesk({layout,intake,moves,rescan}) {
  if (!layout || !Array.isArray(layout.order) || !layout.order.length ||
      layout.order.length > 64 || new Set(layout.order).size !== layout.order.length ||
      layout.order.some(id=>typeof id !== 'string' || !/^[A-Z][A-Z0-9-]{0,31}$/.test(id)) ||
      typeof layout.kit !== 'string' || !layout.kit ||
      ![intake.unknown,intake.duplicates,intake.missing,intake.foreign].every(x=>x==='HOLD') ||
      intake.pad !== 'EMPTY' || moves.capacity !== 1 || moves.buffer !== 'PAD' ||
      moves.start !== 'lowest-misplaced-slot' || moves.destination !== 'vacant-only' ||
      rescan.freshPass !== true || rescan.requireCorrectSlots !== true ||
      rescan.requireEmptyPad !== true || rescan.autoRelease !== false) {
    throw new Error('Unsupported card set');
  }
  const order=[...layout.order], n=order.length;
  const slots=order.map((_,i)=>i+1);
  const fail=(problems,used=['layout','intake'])=>({
    status:'HOLD', problems, used, steps:[], cycles:[], release:false
  });

  function observe(sheet){
    const problems=[];
    if (!shape(sheet,['kit','passId','pad','readings']) || !Array.isArray(sheet.readings))
      return {problems:[{code:'sheet_shape'}]};
    if (sheet.kit!==layout.kit) problems.push({code:'wrong_kit'});
    if (typeof sheet.passId!=='string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,47}$/.test(sheet.passId))
      problems.push({code:'pass_id'});
    if (sheet.pad!==intake.pad) problems.push({code:'pad_not_clear'});
    if (sheet.readings.length>2*n) return {problems:[...problems,{code:'too_many_rows'}]};
    const seats=new Map(), byTile=new Map();
    for (const [i,r] of sheet.readings.entries()){
      const row=i+1;
      if (!shape(r,['slot','tile']) || !Number.isInteger(r.slot) || r.slot<1 || r.slot>n){
        problems.push({code:'invalid_row',row});
        continue;
      }
      const {slot,tile}=r;
      if (seats.has(slot)) problems.push({code:'repeated_slot',row,slot,first:seats.get(slot).row});
      else seats.set(slot,{tile,row});
      if (tile===null) problems.push({code:'unreadable',slot,row});
      else if (!order.includes(tile)) problems.push({code:'foreign_tile',slot,row});
      else if (byTile.has(tile))
        problems.push({code:'repeated_tile',tile,slot,row,first:byTile.get(tile).row,other:byTile.get(tile).slot});
      else byTile.set(tile,{row,slot});
    }
    for (const slot of slots) if (!seats.has(slot)) problems.push({code:'missing_slot',slot});
    for (const tile of order) if (!byTile.has(tile)) problems.push({code:'missing_id',tile});
    return problems.length ? {problems} : {problems,tiles:slots.map(slot=>seats.get(slot).tile)};
  }

  function arrange(tiles){
    // This is a permutation. Walk each cycle by following the tile
    // needed in the vacant socket, using the single pad once per cycle.
    const state=[...tiles,null], steps=[], cycles=[];
    const place=i=>i===n ? moves.buffer : i+1;
    function lift(from,to){
      if (from<0 || !state[from] || state[to]!==null) throw new Error('Invalid proposed lift');
      steps.push({tile:state[from],from:place(from),to:place(to)});
      state[to]=state[from]; state[from]=null;
    }
    for(let i=0;i<n;i++){
      if (order[i]===state[i]) continue;
      const cycle=[i+1];
      lift(i,n);
      let vacancy=i;
      while (state[n]!==order[vacancy]){
        const origin=state.indexOf(order[vacancy]);
        lift(origin,vacancy);
        vacancy=origin;
        cycle.push(vacancy+1);
      }
      lift(n,vacancy);
      cycles.push(cycle);
    }
    return {steps,cycles};
  }

  // A second pass is accepted only as a separate observation, never generated here.
  function check(first, followUp=undefined){
    const start=observe(first);
    if(start.problems.length) return fail(start.problems);
    const wrong=slots.filter(slot=>order[slot-1]!==start.tiles[slot-1]);
    const used=['layout','intake'];
    if (followUp!==undefined) {
      used.push('rescan');
      const after=observe(followUp);
      if(followUp?.passId===first.passId) after.problems.push({code:'reused_pass'});
      if (after.tiles) for (const slot of slots) {
        if(after.tiles[slot-1]!==order[slot-1]) after.problems.push({code:'rescan_misplaced',slot});
      }
      if(after.problems.length) return fail(after.problems,used);
      return {status:'RECHECKED',used,release:false,problems:[],steps:[],cycles:[]};
    }
    if(wrong.length) used.push('moves');
    used.push('rescan');
    return {status:wrong.length?'RESEAT':'IN_PLACE',wrong,used,release:false,
      problems:[],...arrange(start.tiles)};
  }
  return {check};
}
