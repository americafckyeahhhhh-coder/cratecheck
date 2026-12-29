// Real stdio connection. No network, API keys, shell interpolation or model calls.
import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, copyFileSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = file => readFileSync(file,'utf8');
export const json = file => JSON.parse(read(file));
export const write = (file,value) => writeFileSync(file,JSON.stringify(value,null,2)+'\n');
export const cards = [
  ['layout','01-key.md','audio key'],
  ['intake','02-intake.md','seat ledger'],
  ['moves','03-moves.md','empty cradle'],
  ['rescan','04-rescan.md','independent rescan']
];
const binary = (pkg,exe) => join(root,'node_modules','@knolo',pkg,'bin',exe+'.mjs');
const mcp = binary('mcp','knolo-mcp');

export function sandbox() {
  mkdirSync(join(root,'.scratch'),{recursive:true});
  const dir=mkdtempSync(join(root,'.scratch','local-'));
  const env={HOME:dir,USERPROFILE:dir,APPDATA:dir,LOCALAPPDATA:dir,TMP:dir,TEMP:dir,
    TMPDIR:dir,GROK_HOME:join(dir,'empty'),XDG_CONFIG_HOME:dir,NO_COLOR:'1'};
  for (const name of ['SystemRoot','WINDIR','LANG','LC_ALL']) {
    if(process.env[name]) env[name]=process.env[name];
  }
  const opts={cwd:dir,env,windowsHide:true};
  function run(bin,args) {
    const result=spawnSync(process.execPath,[bin,...args],{...opts,encoding:'utf8',timeout:30000});
    if(result.error) throw result.error;
    if(result.status!==0) throw new Error('Knolo command failed: '+result.stderr+result.stdout);
    return result.stdout.trim();
  }
  const cli=(...args)=>run(binary('cli','knolo'),args);
  function build(){
    const output=join(dir,'output'), shared=join(dir,'cards');
    mkdirSync(shared);
    // Stage only these four checked regular files; never index a user's home.
    for(const [,name] of cards){
      const file=join(root,'cards',name);
      assert.ok(lstatSync(file).isFile());
      copyFileSync(file,join(shared,name));
    }
    const config=join(dir,'box.json');
    write(config,{output,agentId:'crate',agents:['crate'],grokHome:env.GROK_HOME,
      scopes:{files:{roots:[shared]},skills:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}}});
    run(binary('box','knolo-box'),['build','--config',config]);
    const pins=json(join(output,'pins.json')).scopes;
    assert.deepEqual(Object.keys(pins),['files']);
    const {sha256,stateRoot}=pins.files;
    return {pack:join(output,'files.v5'),policy:join(output,'policy.json'),pin:{sha256,stateRoot}};
  }
  function mount({pack,policy,pin}) {
    const config=join(dir,'mount.json');
    const auditDir=join(dir,'receipts');
    mkdirSync(auditDir,{recursive:true});
    write(config,{agentId:'crate',auditDir,mounts:[{
      id:'relief',path:pack,policyPath:policy,agents:['crate'],principal:'box:reader',...pin
    }]});
    return config;
  }
  return {dir,build,mount,cli,withMcp:(config,work)=>withMcp(config,opts,work)};
}

async function withMcp(config,opts,work) {
  const child=spawn(process.execPath,[mcp,'--config',config],{...opts,stdio:['pipe','pipe','inherit']});
  const exit=once(child,'close');
  const lines=createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
  let id=0;
  const send=req=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...req})+'\n');
  async function rpc(method,params){
    const requestId=++id;
    send({id:requestId,method,params});
    for(;;){
      const {value,done}=await lines.next();
      assert.ok(!done,'MCP closed before replying to '+method);
      const msg=JSON.parse(value);
      if(msg.id===undefined) continue;
      assert.equal(msg.id,requestId);
      if(msg.error) throw new Error(JSON.stringify(msg.error));
      return msg.result;
    }
  }
  const timer=setTimeout(()=>child.kill(),30000);
  try {
    await rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{},
      clientInfo:{name:'cratecheck',version:'1.0.0'}});
    send({method:'notifications/initialized'});
    const tools=(await rpc('tools/list',{})).tools.map(t=>t.name);
    for(const tool of ['knolo_search','knolo_get','knolo_verify']) assert.ok(tools.includes(tool));
    return await work(async(name,args)=>{
      const out=await rpc('tools/call',{name,arguments:args});
      if(out.isError) throw new Error(out.content[0].text);
      return out.structuredContent ?? JSON.parse(out.content[0].text);
    });
  } finally {
    child.stdin.end();
    const [code]=await exit;
    clearTimeout(timer);
    assert.equal(code,0,'Unexpected MCP exit');
  }
}
