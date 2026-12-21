import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
mkdirSync('.local',{recursive:true});
const live=process.argv.includes('--live');
const result={ok:false,time:new Date().toISOString(),mode:live?'live':'offline'};
function node(args) {
  const child=spawnSync(process.execPath,args,{encoding:'utf8',timeout:30000,windowsHide:true});
  if(child.stdout) console.log(child.stdout.trim());
  if(child.stderr) console.error(child.stderr.trim());
  if(child.status!==0) throw Error('未通过 node '+args.join(' '));
}
try {
  for(const file of ['server.mjs',...['lib','public','test','tools'].flatMap(dir=>readdirSync(dir).filter(f=>/\.m?js$/.test(f)).map(f=>dir+'/'+f))]){
    node(['--check',file]);
  }
  const html=readFileSync('public/index.html','utf8');
  for (const id of ['result','query','submit','form','health','progress']) assert.ok(html.includes('id="'+id+'"'),id);
  node(['--test']);
  if(live) {
    const {catalog,sample,urls}=await import('../lib/catalog.mjs');
    const {loadPages,verify}=await import('../lib/evidence.mjs');
    const {research}=await import('../lib/research.mjs');
    const pages=await loadPages(Object.keys(urls));
    const problems=[];
    let manual=0;
    for (const p of catalog) {
      const v=verify(p,pages,new Date());
      const fields=Object.entries(v.evidence);
      console.log(p.school,p.title,v.live+'/'+fields.length);
      for(const [k,f] of fields) if(f.status==='manual'){ manual++;console.log('  待人工核实',p.id,k,f.url); }else if(f.status!=='live') problems.push([p.id,k,f.status,f.url].join(' '));
    }
    const report=await research(sample,async k=>pages[k]);
    writeFileSync('.local/latest-example.json',JSON.stringify(report,null,2));
    assert.equal(report.programs.length,2);
    console.log('样例结果',report.programs.map(p=>p.id).join(' / '));
    result.fields=catalog.reduce((n,p)=>n+Object.keys(p.facts).length,0);
    result.manual=manual;
    result.verified=result.fields-problems.length-manual;
    if(problems.length) throw Error('以下字段有待复核\n'+problems.join('\n'));
    console.log('本次联网校验完成，'+result.verified+' 项匹配，另有 '+manual+' 项需人工核实。');
  }
  result.ok=true;
} catch(e) {
  console.error(e.message);process.exitCode=1;
} finally {
  result.time=new Date().toISOString();
  writeFileSync('.local/check.json',JSON.stringify(result));
  if(live) writeFileSync('.local/live.json',JSON.stringify(result));
  console.log(result.ok?'PASS 自检通过':'FAIL 自检失败',result.time);
}
