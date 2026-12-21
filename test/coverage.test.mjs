import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalog,directory} from '../lib/catalog.mjs';
import {research} from '../lib/research.mjs';
import {verify} from '../lib/evidence.mjs';
const offline=async()=>({error:'离线'});
const now=new Date('2026-12-21T03:00:00Z');
const ask=q=>research(q,offline,now);

test('QS 2027 港五新三使用世界综合排位，项目和排名均有出处',()=>{
  assert.deepEqual(directory.map(s=>[s.code,s.rank]),[['HKU',11],['CUHK',18],['HKUST',33],['POLYU',50],['CITYU',52],['NUS',10],['NTU',12],['SUTD',266]]);
  assert.equal(catalog.length,13);
  for(const s of directory) {
    assert.ok(s.programs.some(p=>p.fields.includes('ai')));
    assert.ok(s.programs.every(p=>p.url.startsWith('https://')));
    assert.ok(s.rankUrl.startsWith('https://'));
  }
});
test('未提供服务的方向不检索、不展示结果、不生成建议',async()=>{
  for(const q of ['香港金融硕士','我想读MBA','英国建筑设计','新加坡法律','港大护理硕士','医学、新闻、心理学','香港电子工程','历史研究','加拿大经济学','法学','考古学','会计','想申请酒店管理','帮我写首诗','我不想读计算机，只读金融','AI助手，帮我推荐文学硕士']){
    const r=await research(q,async()=>assert.fail('不该取证 '+q),now);
    assert.equal(r.outOfScope,true,q);
    assert.deepEqual(r.notices,['暂时无此类服务']);
    assert.equal(r.advice,'暂时无此类服务');
    assert.equal(r.programs.length,0);
    assert.equal(r.sources.length,0);
  }
});
test('混合查询只检索支持的方向，并逐项说明边界',async()=>{
  const r=await ask('新加坡人工智能和金融硕士');
  assert.ok(r.notices.some(n=>n.includes('暂时无此类服务')));
  assert.ok(r.programs.length>0 && r.programs.every(p=>p.fields.includes('ai')));
});
test('计算机、AI 和数据科学的常用别称',async()=>{
  for(const q of ['AI','机器学习','人工智能','计算机','CS','计算机科学','大数据','数据科学','数据分析','Data Science','软件工程']){
    const r=await ask('香港或新加坡 '+q);
    assert.ok(!r.outOfScope && r.programs.length,q);
  }
});
test('一次查询能覆盖八校，也能指定或排除具体学校',async()=>{
  const r=await ask('按 QS 排名比较五所港校与三所新加坡学校的计算机和 AI');
  assert.equal(new Set([...r.programs,...r.others].map(p=>p.code)).size,8);
  assert.deepEqual(r.programs.map(p=>p.code),['NUS','HKU']);
  const pair=await ask('比较 HKU 和 CUHK 计算机/AI');
  assert.deepEqual(new Set(pair.programs.map(p=>p.code)),new Set(['HKU','CUHK']));
  const except=await ask('香港AI，不考虑港大');
  assert.ok(except.programs.length && [...except.programs,...except.others].every(p=>p.code!=='HKU'));
});
test('港理工学费按收费学分计算，城大无金额只能手工确认',async()=>{
  const poly=catalog.find(p=>p.id==='polyu-ai');
  const v=verify(poly,{poly:{text:'Tuition Fee HK$13,500 per credit for local and non-local students (Note: There is no tuition charge for the 1-credit Academic Integrity and Ethics subject.)'}},now);
  assert.equal(v.fee,405000);
  assert.match(v.evidence.tuition.value,/约/);
  const r=await ask('只看城大AI');
  assert.equal(r.programs[0].evidence.tuition.status,'manual');
  assert.equal(r.programs[0].fee,null);
  assert.equal((await ask('城大 AI 预算50万港币')).programs.length,0);
});
test('只有本科背景提到计算机时，按实际申请方向判断',async()=>{
  for(const q of ['本科计算机，想申请金融硕士','我学的是AI，现在跨考法学','法学 LLM 硕士','我想读管理学，计算机背景']) {
    assert.ok((await ask(q)).outOfScope,q);
  }
  assert.equal((await ask('本科金融，想申请香港大学的 AI 硕士')).outOfScope,false);
});
