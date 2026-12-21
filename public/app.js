const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=time=>new Date(time).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' ↗</a>';
const labels={course:'实践课程',duration:'全日制',tuition:'学费',entry:'申请要求',timing:'申请时间'};
const region={HK:'香港',SG:'新加坡'};
const examples=['','我想读香港一年制计算机硕士，学费不超过 40 万港币，请比较两个项目。','比较新加坡或香港一年制的数据科学硕士，优先考虑实践项目，就业还要核实什么？'];
let report=null, running=false;
$('#schools').onclick=()=>$('#directory').scrollIntoView({block:'start',behavior:'smooth'});
function showDirectory(schools){
  if($('#lists').childElementCount || !schools) return;
  $('#lists').innerHTML=['HK','SG'].map(key=>{
    const list=schools.filter(s=>s.region===key);
    return '<section><h3>'+region[key]+' <small>'+list.length+' 所</small></h3>'+list.map(s=>
      '<div class="rowSchool"><button data-campus="'+esc(s.code)+'"><span>'+esc(s.school)+'</span> <small>'+esc(s.code)+'</small></button>'+
      '<span class="number">'+link(s.rankUrl,'#'+s.rank)+'</span></div>').join('')+'</section>';
  }).join('');
  document.querySelectorAll('[data-campus]').forEach(b=>b.onclick=()=>{
    if(running) return;
    const s=schools.find(x=>x.code===b.dataset.campus);
    $('#query').value='请核实'+s.school+'的计算机/AI 硕士项目，学制 1–2 年，偏工程实践。';
    reset();$('#form').scrollIntoView({block:'center'});$('#query').focus({preventScroll:true});
  });
}

function dialog(title,body) {
  $('#dialogTitle').textContent=title;
  $('#dialogBody').innerHTML=body;
  if (!$('#dialog').open) $('#dialog').showModal();
}
$('#close').onclick=()=>$('#dialog').close();
$('#method').onclick=()=>dialog('如何调研和排序',
  '<p><b>01　识别条件</b><br>用本地规则识别中英文地区、学制、计算机 / AI / 数据方向和本币学费上限。从 QS 2027 综合排名靠前的香港五校、新加坡三校中选择了 13 个全日制项目。跨币种不换算。</p>'+
  '<p><b>02　读取官网</b><br>每次运行都重新请求候选项目的官方网页，校验对应原句并提取金额。抓取失败会标注过往快照。文字变化时提示复核，学制不明或预算无法核实则排除。</p>'+
  '<p><b>03　比较依据</b><br>优先考虑未过已知截止日且核实字段更完整的项目。偏好实践时，明确的应用项目优先于可选训练和概括的课程目标。同等条件优先较短学制，再比较同币种费用。点名两地时尽量各选一个。明确要求 QS 排序时，优先比较院校综合排名。</p>'+
  '<p>结果按规则生成，范围限于已收录项目。申请时间、录取及签证以对应官方机构最终答复为准。</p>');
async function health(show=false) {
  try {
    const s=await fetch('/api/health',{signal:AbortSignal.timeout(3000)}).then(r=>r.json());
    if(s.app!=='shore') throw Error();
    examples[0]=s.sample;
    showDirectory(s.directory);
    if(!$('#query').value && !report && !show) $('#query').value=s.sample;
    $('#health').className='ok';
    $('#health span').textContent='服务在线';
    if(!show) return;
    const row=(a,b)=>'<div class="healthRow"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>';
    dialog('运行与检测',row('本地服务','在线 · '+s.active+' 个运行中')+row('收录范围',s.catalog+' 个项目')+row('保存后自动检查',s.watching?'监测中':'未运行')+
      row('最近运行',s.last?when(s.last.time):'待首次调研')+row('官网读取',s.last?s.last.read+' / '+s.last.sources+' 页':'尚未检测')+
      row('展示字段核实',s.last?s.last.verified+' / '+s.last.total:'尚未检测')+
      row('全目录联网自检',s.live?(s.live.verified??0)+' / '+(s.live.fields??'–')+' 项 · '+(!s.live.ok?'部分异常':s.live.manual?s.live.manual+' 项待查':'通过'):'未运行')+
      row('最近代码自检',s.check?(s.check.ok?'通过 · ':'失败 · ')+when(s.check.time):'尚未运行')+
      '<p>在 VS Code 按 Ctrl + Shift + B 进行代码自检。运行 npm run watch 可以在保存代码后自动检查。</p>');
  } catch {
    $('#health').className='';$('#health span').textContent='服务离线';
    if(show) dialog('服务未连接','<p>请双击 D:\\实习\\启动选校.cmd，稍后刷新页面。</p>');
  }
}
$('#health').onclick=()=>health(true);
health();
window.addEventListener('focus',()=>{if(!running && !report && $('#query').value) health()});
function reset(){
  report=null; $('#result').hidden=true;$('#welcome').hidden=false;
  $('#progress').textContent='';$('#submit span').textContent='开始调研';
}
$('#query').oninput=reset;
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{
  $('#query').value=examples[b.dataset.example]; reset(); $('#query').focus();
});
$('#query').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)) $('#form').requestSubmit()};
function describe(prefs){
  let {regions,schools,field,practical,minYears:min,maxYears:max,budget}=prefs;
  const duration=min===max?min+' 年':max===99?(min?min+' 年以上':'不限学制'):min?min+'–'+max+' 年':max+' 年以内';
  return [regions.length?regions.map(r=>region[r]).join(' / '):'两地均可',schools?.join(' / '),
    prefs.fields.map(f=>({ai:'AI',cs:'计算机',data:'数据科学'})[f]).join(' / '),prefs.qs?'QS 2027 优先':null,prefs.exclude.length?'排除 '+prefs.exclude.join('、'):null,duration,
    practical?'偏好实践':null,budget!==null?'学费上限 '+(regions.length===1?(regions[0]==='HK'?'HK$':'S$'):'')+budget.toLocaleString('en-US'):null].filter(Boolean);
}
function label(p,k){return labels[k]}
function school(p){
  return '<article class="school"><div class="name"><div class="seal">'+esc(p.code)+'</div><div><div>'+
    link(p.url,p.school)+' · <span>'+esc(region[p.region])+'</span> · '+link(p.rankUrl,'QS 2027 #'+p.rank)+'</div><h3>'+esc(p.title)+'</h3><small>'+esc(p.english)+'</small></div></div>'+
    Object.entries(p.evidence).map(([key,f])=>'<div class="field"><span>'+label(p,key)+'</span><div>'+
    (f.status==='live'?'':'<em>'+(f.status==='snapshot'?'快照 '+esc(f.checked):'待确认')+'</em>')+
    esc(f.value)+' '+link(f.url,'官网')+
    (f.quote?'<details><summary>'+(f.url.includes('cwadmissionguide')?'查看表格对应项':'查看原文')+'</summary><blockquote lang="en">'+esc(f.quote)+'</blockquote></details>':'')+'</div></div>').join('')+'</article>';
}
function render(data){
  report=data;
  if(data.outOfScope){
    $('#result').innerHTML='<div class="unavailable" role="status">暂时无此类服务</div>';
    $('#result').hidden=false;
    $('#result').scrollIntoView({block:'nearest'});
    return;
  }
  const {programs,prefs,notices,sources,scanned,catalogSize,eligible,recommend}=data;
  const count=programs.reduce((s,p)=>s+p.live,0);
  const first=programs[0];
  const header=first?(recommend?'建议优先申请'+first.school+' · '+first.title:programs.length===1?'找到一个匹配项目':'申请顺序仍需确认'):'未找到匹配项目';
  const lines=programs.length?'<div class="summary"><div class="eyebrow">申请建议　/　基于官网资料的判断</div><h2>'+esc(header)+'</h2><p>'+esc(data.advice)+'</p><div class="cites">'+
    programs.map(p=>link(p.evidence.course.url,(p.code===first.code && programs[1]?.code===first.code?p.title:p.code)+' 课程依据')).join('')+'</div></div>':'';
  const reportTools=first?'<div class="reportTools"><button id="save">导出报告</button><button id="print">打印 / PDF</button></div>':'';
  $('#result').innerHTML='<div class="sectionTitle"><h2>'+(first?'选校调研结果':header)+'</h2>'+reportTools+'</div>'+
   '<div class="meta">'+describe(prefs).map(s=>'<span class="tag">'+esc(s)+'</span>').join('')+
   '<span>'+esc(when(data.checkedAt))+'（北京时间）'+(first?' · 已核实 '+count+'/'+programs.length*5+' 项':'')+'</span></div>'+
   notices.map(s=>'<p class="notice">'+esc(s)+'</p>').join('')+lines+
   '<div class="compare">'+programs.map(school).join('')+'</div>'+
   (first?'<div class="notes"><article><h3>还需要问学校什么？</h3>'+programs.filter((p,i)=>i===0||p.caution!==first.caution).map(p=>'<p><b>'+esc(p.code)+'</b>　'+esc(p.caution)+'</p>').join('')+
     '</article><article><h3>就业判断的局限</h3><p>排名和论坛经验无法代表整个项目。'+esc(data.limits)+'</p></article></div>':'')+
   (data.others.length?'<details class="trace more"><summary>查看其余 '+data.others.length+' 个匹配项目与证据</summary><div class="compare">'+data.others.map(school).join('')+'</div></details>':'')+
   '<details class="trace"><summary>查看调研过程　·　读取 '+sources.filter(s=>!s.error).length+' / '+sources.length+' 个官网页面</summary>'+
    '<p>从 '+catalogSize+' 个项目中初筛 '+scanned+' 个，复核后符合条件的有 '+eligible+' 个。优先对比两个，更多项目可展开查看。</p>'+
    sources.map(s=>'<p>'+link(s.url,new URL(s.url).hostname+new URL(s.url).pathname)+'　'+esc(s.error||'成功')+' · '+esc(s.ms)+' ms'+(s.attempts>1?' · 已重试':'')+'</p>').join('')+'</details>';
  $('#result').hidden=false;
  if(first){$('#save').onclick=download;$('#print').onclick=()=>window.print()}
  $('#result').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
function download(){
  if(!report) return;
  const r=report;
  const md=['# 硕士选校调研','核查时间 '+when(r.checkedAt)+'（北京时间）',r.query,describe(r.prefs).join(' · '),...r.notices,
    '## 申请建议（推断）',r.recommend?'优先考虑'+r.programs[0].school+'的'+r.programs[0].title+'。':'',r.advice];
  for(const p of r.programs){
    md.push('## ['+p.school+' · '+p.title+']('+p.url+')');
    md.push('[QS 2027 世界大学综合排名 #'+p.rank+']('+p.rankUrl+')');
    for(const [k,f] of Object.entries(p.evidence)){
      md.push('- '+label(p,k)+'　'+f.value+' ['+({live:'官网已匹配',changed:'需核实',manual:'收费表待查',snapshot:'历史快照 '+f.checked})[f.status]+']('+f.url+')');
      if(f.quote) md.push('  > '+f.quote);
    }
    md.push('待确认　'+p.caution);
  }
  md.push('## 证据局限','排名与个别论坛经验不足以推断就业表现。'+r.limits);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([md.join('\n\n')],{type:'text/markdown;charset=utf-8'}));
  a.download='岸线-选校调研-'+Date.now()+'.md';a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
$('#form').onsubmit=async e=>{
 e.preventDefault();
 if(running) return;
 const query=$('#query').value.trim();
 if(!query){$('#progress').textContent='请先写下选校需求。';return}
 running=true; report=null; $('#result').hidden=true; $('#welcome').hidden=true;
 $('#query').readOnly=true;document.querySelectorAll('form button').forEach(b=>b.disabled=true);
 $('#submit span').textContent='调研中';
 $('#progress').innerHTML='<span class="spinner"></span>正在识别专业与筛选条件，核对匹配项目的学校官网…';
 try {
   const response=await fetch('/api/research',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(16000)});
   const data=await response.json();
   if(!response.ok) throw Error(data.error);
   $('#progress').textContent=''; render(data);
 } catch(err){
   $('#progress').innerHTML='<span class="error">'+esc(err.name==='TypeError'?'未连接本地服务，请检查服务状态。':err.message)+' 请重试。</span>';
 } finally {
   running=false; $('#query').readOnly=false;document.querySelectorAll('form button').forEach(b=>b.disabled=false);
   $('#submit span').textContent='重新调研';health();
 }
};
