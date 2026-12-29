// npm run review -- examples/mixed.json [examples/rescan.json]
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { json } from './knolo.mjs';
import { inspect } from './evidence.mjs';
import { createDesk } from '../src/desk.mjs';

const paths=process.argv.slice(2);
if(paths.length<1 || paths.length>2) {
  console.error('Usage: node scripts/review.mjs RETURN.json [FOLLOW_UP.json]');
  process.exitCode=2;
} else {
  try {
    const sheets=paths.map(file=>{
      const stat=statSync(resolve(file));
      if(!stat.isFile() || stat.size>64*1024) throw new Error('Expected a JSON file up to 64 KiB');
      return json(file);
    });
    const {pin,checks,rules}=await inspect('verify',console.error);
    const result=createDesk(rules).check(...sheets);
    const citations=Object.fromEntries(result.used.map(key=>[key,checks[key]]));
    console.log(JSON.stringify({result,citations,pin},null,2));
    process.exitCode=({IN_PLACE:0,RECHECKED:0,RESEAT:1,HOLD:2})[result.status];
  } catch(err) {
    console.error('No report:',err.message);
    process.exitCode=3;
  }
}
