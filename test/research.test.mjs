import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,sample,urls} from '../lib/catalog.mjs';
import {research,interpret} from '../lib/research.mjs';
import {verify,plain,semesterRow,loadPages} from '../lib/evidence.mjs';
import {makeServer} from '../server.mjs';

const now=new Date('2026-12-21T03:00:00Z');
const offline=async()=>({error:'官网未提供正文',ms:1});

test('样例按地区与方向选工具，每个来源仅读取一次',async()=>{
  const seen=[];
  const r=await research(sample,async id=>{seen.push(id);return offline()},now);
  assert.equal(r.programs.length,2);
  assert.deepEqual(r.programs.map(p=>p.id),['sutd-ai','hku-ai']);
  assert.equal(new Set(seen).size,seen.length);
  assert.ok(!seen.includes('ds'));
  assert.equal(r.recommend,false);
  assert.ok(r.programs.every(p=>p.live===0&&p.evidence.course.status==='snapshot'));
  assert.match(r.notices.join(),/快照/);
});
test('换条件只访问所需官网，不用其他地区补足二项',async()=>{
  const r=await research('香港大学18个月的AI硕士',offline,now);
  assert.deepEqual(r.programs.map(p=>p.id),['hku-ai']);
  assert.deepEqual(new Set(r.sources.map(s=>s.url)),new Set([urls.hku,urls.hkua]));
  assert.equal(r.recommend,false);
});
test('无匹配、超出地区、跨币种时不会盲目发出请求',async()=>{
  for(const q of ['新加坡读三年AI','去加拿大读计算机硕士','香港或新加坡 AI 学费30万以内','香港 AI 6万新币','香港医学硕士','香港非全日制AI','香港 2028年秋季入学']){
    const r=await research(q,async()=>assert.fail(q+' 不该联网'),now);
    assert.equal(r.programs.length,0,q);
    assert.ok(r.notices.length);
  }
});
test('只有实时金额能用于预算，快照不可用于卡预算',async()=>{
  const r=await research('香港一年制计算机硕士，40万港币',offline,now);
  assert.equal(r.programs.length,0);
  assert.match(r.notices.join(''),/金额/);
});
test('识别预算单位、年份、月份上限与学制区间',()=>{
  assert.equal(interpret('香港计算机 2027年9月入学，1到2年，预算40万港币').prefs.maxYears,2);
  assert.equal(interpret('新加坡数据科学，18个月以内，学费7万新币').prefs.minYears,0);
  assert.equal(interpret('香港 AI 预算400,000港币').prefs.budget,400000);
  assert.equal(interpret('香港 40 万以内 计算机').prefs.budget,400000);
  assert.equal(interpret('新加坡 预算人民币30万').blocked,true);
});
test('只解析正文，忽略失效注释和脚本',()=>{
  assert.equal(plain('<!--错1--><div>AI&nbsp;学费</div><script>错2</script><style>错3</style>&#36;15'),'AI 学费 $15');
});
test('官网改价后实时提取，不匹配时隐藏旧值',()=>{
  const [hku]=catalog;
  const v=verify(hku,{hku:{text:'tuition fee is HK$430,000 * for students admitted in September 2027'}},now);
  assert.equal(v.fee,430000);
  assert.match(v.evidence.tuition.value,/430,000/);
  assert.equal(v.evidence.duration.status,'changed');
  assert.equal(v.practice,0);
  const changed=verify(hku,{hku:{text:'other content'}},now);
  assert.equal(changed.fee,null);
  assert.doesNotMatch(changed.evidence.tuition.value,/420,000/);
});
test('学院共享日期按 rowspan 还原，年份不符时不沿用',()=>{
  const html='Academic Year 2027-28 Semester Programmes Admission Intake <table><tr><td rowspan="2">August Intake</td><td>Chinese Medicine</td><td rowspan="2">1 October</td><td rowspan="2">31 March</td></tr><tr><td>College of Computing and Data Science</td></tr></table>';
  assert.match(semesterRow(html),/Science · 1 October · 31 March/);
  assert.equal(semesterRow(html.replace('2027-28','2028-29')),'');
  assert.doesNotMatch(semesterRow(html.replaceAll('rowspan="2"','rowspan="1"')),/31 March/);
});
test('截止日按香港及新加坡时间判断，过期后明确标示',()=>{
  const v=verify(catalog[0],{},new Date('2027-02-01T04:01:00Z'));
  assert.equal(v.expired,true);
  assert.match(v.evidence.timing.value,/已截止/);
});
test('窗口外的项目不上首位',async()=>{
  const r=await research(sample,offline,new Date('2027-02-02T00:00:00Z'));
  assert.ok(!r.programs[0].expired);
});
test('申请建议对排名、论坛和就业留出证据边界',async()=>{
  const r=await research('香港 AI 看重就业排名和论坛',offline,now);
  assert.match(r.limits,/样本/); assert.match(r.limits,/签证/);assert.match(r.limits,/论坛/);
});
test('本地网页、健康检查、错误请求和重跑',async t=>{
  const srv=makeServer(q=>research(q,offline,now));
  await new Promise(done=>srv.listen(0,'127.0.0.1',done));
  t.after(()=>srv.close());
  const base='http://127.0.0.1:'+srv.address().port;
  const api=(query,origin=base)=>fetch(base+'/api/research',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({query})});
  for (const path of ['/','/app.js','/app.css','/city.svg','/shore.svg']) assert.equal((await fetch(base+path)).status,200);
  assert.equal((await fetch(base+'/.local/claude-01.json')).status,404);
  assert.equal((await api('  ')).status,400);
  assert.equal((await api('字'.repeat(401))).status,400);
  assert.equal((await api(sample,'https://example.org')).status,403);
  assert.equal((await (await api(sample)).json()).programs.length,2);
  assert.equal((await (await api('香港数据科学')).json()).programs[0].id,'ust-bdt');
  const state=await (await fetch(base+'/api/health')).json();
  assert.equal(state.status,'ok');assert.equal(state.last.total,10);
});
test('新加坡筛出三校后择二、别名或排除地区时重选项目',async()=>{
  const sg=await research('新加坡的AI硕士，1至2年，偏实践',offline,now);
  assert.equal(sg.eligible,3);
  assert.deepEqual(sg.programs.map(p=>p.code),['SUTD','NTU']);
  const one=await research('想读港科大的大数据硕士',offline,now);
  assert.deepEqual(one.programs.map(p=>p.code),['HKUST']);
  const noHK=await research('不去香港，只考虑新加坡的AI',offline,now);
  assert.ok(noHK.programs.every(p=>p.region==='SG'));
});
test('同域并发至多两个，瞬时故障重试一次且不吞掉持续失败',async()=>{
  let open=0,peak=0;
  const seen={};
  const pages=await loadPages(['nusAI','nusApp','nusFees','nusReq'],async key=>{
    seen[key]=(seen[key]||0)+1;
    open++;peak=Math.max(open,peak);await new Promise(r=>setTimeout(r,5));open--;
    return key==='nusReq'||(key==='nusApp' && seen[key]===1)?{error:'官网响应超时'}:{text:'available'};
  });
  assert.equal(peak,2);
  assert.equal(seen.nusAI,1);
  assert.equal(seen.nusApp,2);
  assert.equal(seen.nusReq,2);
  assert.equal(pages.nusApp.text,'available');
  assert.match(pages.nusReq.error,/超时/);
});
