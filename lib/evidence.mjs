import {urls,recorded} from './catalog.mjs';

export function plain(html) {
  const entities = {nbsp:' ', amp:'&', apos:"'",quot:'"',rsquo:"'",lsquo:"'",ndash:'–',ge:'≥',le:'≤'};
  return html.replace(/<!--[\s\S]*?-->/g,' ')
    .replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<[^>]+>/g,' ')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi,(original,key)=>{
      if (key[0]!=='#') return entities[key] ?? original;
      const n=/^#x/i.test(key)?parseInt(key.slice(2),16):Number(key.slice(1));
      return n>=0 && n<=0x10ffff ? String.fromCodePoint(n):' ';
    }).replace(/[\u200b-\u200d\ufeff]/g,'').replace(/\s+/gu,' ').trim();
}

// 计算学院和其他院系共享招生时间表里的合并单元格，先还原行再匹配，避免错读相邻院系。
export function semesterRow(html) {
  const visible=html.replace(/<!--[\s\S]*?-->/g,' ');
  const scope=plain(visible);
  if(!/Academic Year 2027-28.{0,2500}Semester Programmes Admission Intake/i.test(scope)) return '';
  const tables=visible.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi)||[];
  for (const table of tables) {
    if(!plain(table).includes('Chinese Medicine') || !plain(table).includes('August Intake')) continue;
    const grid=[];
    let index=0;
    for(const row of table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]){
      const cells=grid[index]??=[];
      let col=0;
      for(const [,attrs,content] of row.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi)){
        while(cells[col]!==undefined) col++;
        const span=Math.min(100,Number(attrs.match(/rowspan=["']?(\d+)/i)?.[1]||1));
        for(let i=0;i<span;i++) (grid[index+i]??=[])[col]=plain(content);
        col++;
      }
      if (cells[0]==='August Intake' && cells[1]==='College of Computing and Data Science') return ['2027-28',...cells].join(' · ');
      index++;
    }
  }
  return '';
}

const pending = new Map();
// 同一域名同时最多两次读取。暂时性错误只重试一次，排队和重试共享总时限。
export async function loadPages(keys,reader=readPage) {
  const start=Date.now();
  const deadline=start+13500;
  const groups=Map.groupBy(keys,id=>new URL(urls[id]).hostname);
  const pages={};
  async function worker(queue){
    while(queue.length){
      const id=queue.shift();
      const before=Date.now();
      for(let attempt=0;attempt<2;attempt++) {
        const remaining=deadline-Date.now();
        if(remaining<100) {pages[id]={error:'本轮检索超时',ms:Date.now()-before};break;}
        const response=await reader(id,Math.min(attempt===0?5000:7300,remaining));
        pages[id]={...response,ms:Date.now()-before,attempts:attempt+1};
        if(!/超时|网络不可用|HTTP 50[234]/.test(response.error||'')) break;
      }
    }
  }
  await Promise.all([...groups.values()].flatMap(queue=>[worker(queue),worker(queue)]));
  return pages;
}
// 只合并同时进行的同一请求，重跑会再次访问学校官网。
export async function readPage(id,timeout=8500) {
  if (!Object.hasOwn(urls,id)) throw Error('未知来源');
  if (pending.has(id)) return pending.get(id);
  const task=(async()=>{
    const started=Date.now();
    try {
      const res=await fetch(urls[id], {redirect:'error',signal:AbortSignal.timeout(timeout),
        headers:{Accept:'text/html','User-Agent':'ShoreStudy/1.0 (university programme research)'}});
      if (!res.ok) throw Error('HTTP '+res.status);
      if (!res.headers.get('content-type')?.includes('text/html')) throw Error('非 HTML 页面');
      let size=0; const chunks=[];
      for await (const chunk of res.body) {
        size+=chunk.length;
        if (size>3000000) throw Error('页面过大');
        chunks.push(chunk);
      }
      const html=Buffer.concat(chunks).toString('utf8');
      const body=plain(html);
      const text=id==='ntuGuide'?semesterRow(html):body;
      if (body.length<350) throw Error('未读到完整正文');
      return {text,ms:Date.now()-started};
    } catch(e) {
      return {error:e.name==='TimeoutError'?'官网响应超时':e.message==='fetch failed'?'网络不可用或官网跳转':e.message,ms:Date.now()-started};
    }
  })();
  pending.set(id,task);
  try { return await task; } finally { pending.delete(id); }
}

export function verify(program,pages,now) {
  const {facts,...p}=program;
  const evidence={};
  const expired=p.due && Date.parse(p.due.length===10?p.due+'T23:59:59+08:00':p.due)<now.getTime();
  for (const [key,[id,re,description,manualUrl]] of Object.entries(facts)) {
    if(manualUrl) {
      evidence[key]={url:manualUrl,value:description,status:'manual',quote:null,checked:null};
      continue;
    }
    const page=pages[id] || {error:'未访问'};
    const found=page.text?.match(re);
    const status=found?'live':page.error?'snapshot':'changed';
    let value=description;
    if (key==='tuition') {
      if (found) p.fee=Number(found[1].replaceAll(',',''))*(p.feeUnits||1);
      if (status==='changed') p.fee=null;
      const money=p.fee?.toLocaleString('en-US',{minimumFractionDigits:p.region==='SG'?2:0});
      value=(p.feeUnits?'约 ':'')+(p.region==='SG'?'S$':'HK$')+money+' · '+description;
      if (p.feeUnits && found) value+='（每学分 HK$'+found[1]+' × '+p.feeUnits+'）';
    }
    if (status==='changed') value='官网文字已变或未匹配，请打开原文确认。';
    if (key==='timing' && expired && status!=='changed') value+='（该轮已截止）';
    evidence[key]={url:urls[id],value,status,quote:found?.[0] ?? null,
      checked:status==='live'?now.toISOString():status==='snapshot'?recorded:null};
  }
  p.expired=!!expired;
  p.live=Object.values(evidence).filter(f=>f.status==='live').length;
  p.url=urls[p.source];
  if (evidence.course.status==='changed') p.practice=0;
  return {...p,evidence};
}
