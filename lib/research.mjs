import {scopeOf} from './scope.mjs';
import {identifySchools} from './schools.mjs';
import {catalog,urls,recorded} from './catalog.mjs';
import {readPage,verify,loadPages} from './evidence.mjs';
import {parseQuery,rankPrograms} from './selection.mjs';
import {limitations} from './limits.mjs';

export function interpret(input) {
  const text=input.normalize('NFKC').replace(/(\d),(\d{3})/g,'$1$2');
  const prefs=parseQuery(text.replace(/20\d{2}(?!\d)\s*年?(?:\s*\d{1,2}\s*月)?/g,'').replace(/(\d)\s*(?:至|到)\s*(\d)/g,'$1-$2')
    .replace(/(?:不超过|最多|不长于)\s*([一两二\d.]+)\s*(年|个月)/g,'$1$2以内'));

  if (prefs.budget===null && /\d+(?:\.\d+)?\s*万/.test(text)) prefs.budget=Number(text.match(/(\d+(?:\.\d+)?)\s*万/)[1])*10000;
  const scope=scopeOf(text);
  const {include,exclude}=identifySchools(text);
  prefs.schools=include;
  prefs.exclude=exclude;
  prefs.fields=scope.fields;
  prefs.denied=scope.denied;
  prefs.field=scope.fields.length===1 ? scope.fields[0] : scope.fields.includes('cs') && scope.fields.length===2 && scope.fields.includes('ai')?'cs':'any';
  prefs.qs=/QS|综合排名|排名靠前|按排名/i.test(text) && !/(?:不看|不要|不考虑|忽略)\s*(?:QS|排名)/i.test(text);
  if (!scope.supported) return {prefs,notices:['暂时无此类服务'],blocked:true,outOfScope:true};
  const notices=[];
  if (scope.other) notices.push('其他专业暂时无此类服务。本次只核查已识别的计算机、AI 或数据科学方向。');
  if (include.includes('SMU') && include.length===1) return {prefs,notices:['新加坡管理大学暂未收录。可在院校目录查看本次覆盖的八所学校。'],blocked:true};
  if(include.includes('SMU')) notices.push('本次只核查已收录院校，新加坡管理大学不在当前目录中。');
  if (/港校|港五|香港高校/.test(text) && !prefs.regions.includes('HK')) prefs.regions.push('HK');
  if (include.length) prefs.regions=[...new Set(catalog.filter(p=>include.includes(p.code)).map(p=>p.region))];
  if(/(?:不去|不要|排除|不考虑|不想去)\s*香港(?!大学|中文大学|科技大学|城市大学|理工大学)/.test(text)) prefs.regions=['SG'];
  if(/(?:不去|不要|排除|不考虑|不想去)\s*新加坡(?!国立|科技|管理)/.test(text)) prefs.regions=['HK'];
  const unsupported=/美国|加拿大|澳大利亚|英国|日本|韩国|德国|法国|澳门|台湾|马来西亚|澳洲|欧洲|伦敦|悉尼|北京|上海|深圳|内地|大陆|united states|america|australia|\bUK\b/i.test(text);
  if (unsupported && !prefs.regions.length) notices.push('目前只收录新加坡和香港的项目，暂时无法核查该地区。');
  if (unsupported && prefs.regions.length) notices.push('本次只核查已收录的新加坡或香港项目。');
  if (/只要兼职|仅限兼读|非全日制|仅兼读|只看兼读|在职硕士|part.time/i.test(text)) notices.push('目前仅按全日制学制筛选，暂不支持兼读条件。');
  if (/20(?!27)\d{2}\s*(年)?\s*(秋|春|入学|届)/.test(text)) notices.push('当前目录面向 2027/28 学年，请另查其他入学季。');
  if (prefs.budget!==null) {
    const hk=/港币|港元|HKD|HK\$/i.test(text),sg=/新币|新元|新加坡元|SGD|S\$/i.test(text);
    if (/人民币|美元|美金|RMB|CNY|USD/i.test(text) || (hk&&sg)) notices.push('暂不换汇，请分别使用港币或新元设置预算。');
    else if (hk || sg) {
      const region=hk?'HK':'SG';
      if (prefs.regions.length===1 && !prefs.regions.includes(region)) notices.push('预算币种与目标地区不符，请按学校所在地币种填写。');
      else prefs.regions=[region];
    } else if(prefs.regions.length!==1) notices.push('跨地区预算需要写明港币或新元，暂不换汇。');
  }
  return {prefs,notices,blocked:notices.some(n=>!n.startsWith('本次只') && !n.startsWith('其他专业'))};
}

function plan(prefs) {
  const {regions,fields,schools}=prefs;
  return catalog.filter(p=>(!schools.length||schools.includes(p.code))&&(!regions.length || regions.includes(p.region)) && !prefs.exclude.includes(p.code) && fields.some(k=>p.fields.includes(k)) && !prefs.denied.includes(p.fields[0])
    && p.years>=prefs.minYears && p.years<=prefs.maxYears);
}
function advice(list,prefs) {
  if (!list.length) return '暂时没有可推荐的项目';
  const [a,b]=list;
  const name=p=>p.school+'的'+p.title.replace('理学硕士','');
  const why=p=>p.evidence.course.status==='changed'?'实践内容待复核':p.evidence.course.value.replace(/。$/,'');
  if (a.live===0) return '官网暂未连通。以下仅供初筛，重新核验前暂不建议决定申请顺序。';
  if (a.evidence.course.status!=='live' || a.evidence.duration.status!=='live') return '优先项目的课程或学制尚未在本轮核实，请打开官网再确定申请顺序。';
  if (a.expired) return '列出的申请轮次均已结束，建议先核实下一季时间，再决定顺序。';
  if (!b) return '只有'+name(a)+'符合已识别条件。'+why(a)+'。可以放宽地区或学制，增加对照项目。';
  if (b.expired) return name(b)+'列出的轮次已截止，优先向'+a.school+'确认当前名额。';
  if (a.code===b.code && a.practice===b.practice && a.years===b.years && (a.fee===b.fee || a.fee===null || b.fee===null)) return '现有条件不足以区分优先级。'+a.title+'方面，'+why(a)+'。'+b.title+'方面，'+why(b)+'。建议结合本科背景和课题选择。';
  if (a.live>b.live) return name(a)+'有更多信息通过本轮官网核验。'+b.school+'仍有未确认字段，请先补核再定。';
  if (prefs.qs && a.rank<b.rank) return '按你指定的 QS 2027 综合排名，'+a.school+'位列全球第 '+a.rank+'，'+b.school+'位列第 '+b.rank+'。综合排名不衡量项目实践质量或就业率。'+why(a)+'。';
  if (prefs.practical && a.practice===3 && b.practice===3 && a.years<b.years) return '两校都明确安排了真实应用项目。'+a.school+'的全日制学制为 '+a.years+' 年，比'+b.school+'短 '+(b.years-a.years)+' 年，适合希望尽早完成学业的申请人。若想有更长时间打磨作品，可再看后者的课题安排。';
  if (prefs.practical && a.practice>b.practice) {
    if (a.evidence.course.status!=='live'||b.evidence.course.status!=='live') return '项目实践的证据尚不完整，请先核实两校的课程安排。';
    if (a.id==='hku-ai' && b.id==='ntu-ai') return '港大明确要求完成真实应用毕业项目，更符合你对工程实践的偏好。南洋理工的 AI 毕业项目可选修，全日制学制短半年。若时间成本更重要，建议调换顺序。';
    if (a.id==='ntu-ai' && b.id==='nus-ai') return '南洋理工明确列出可选的 AI 毕业项目，学制也短半年。新加坡国立大学提供论文路径，如果你更想做独立研究，可以优先考虑后者。';
    return a.school+'对实践训练的描述更具体。'+why(a)+'。'+b.school+'方面，'+why(b)+'。';
  }
  if (a.years<b.years) return '两个项目都符合筛选条件。若优先节约学习时间，前者的全日制学制更短。请再对照课程内容和入学要求。';
  if(a.region===b.region && a.fee!==null && b.fee!==null && a.fee<b.fee) return '两者学制相同，前者官网列示的学费更低。建议核实学费适用身份、院系要求和实际项目形式。';
  return '现有条件不足以区分优先级。'+a.school+'方面，'+why(a)+'。'+b.school+'方面，'+why(b)+'。建议结合本科背景再选。';
}

export async function research(query,reader=readPage,now=new Date()) {
  const {prefs,notices,blocked,outOfScope=false}=interpret(query);
  const pool=blocked?[]:plan(prefs);
  const keys=[...new Set(pool.flatMap(p=>Object.values(p.facts).map(([id])=>id)))];
  const pages=await loadPages(keys,reader);
  const sources=keys.map(key=>({url:urls[key],ms:pages[key].ms,error:pages[key].error,attempts:pages[key].attempts}));
  const verified=pool.map(p=>verify(p,pages,now));
  const eligible=verified.filter(p=>p.evidence.duration.status!=='changed' && (prefs.budget===null || p.evidence.tuition.status==='live'));
  if (eligible.length!==verified.length) notices.push('学制原文不符或预算所需金额未实时核实的项目已排除。');
  if (prefs.budget!==null && verified.some(p=>p.fee===null && p.code==='CITYU')) notices.push('香港城市大学学费暂未核实，无法判断是否低于预算。');
  const ranked=rankPrograms(eligible,prefs).sort((a,b)=>Number(a.expired)-Number(b.expired)||Number(b.live>0)-Number(a.live>0)||(prefs.qs?a.rank-b.rank:0)||b.live-a.live||b.score-a.score||a.years-b.years||
    (a.region===b.region && a.fee!==null && b.fee!==null ? a.fee-b.fee : 0));
  const first=ranked[0];
  // 当用户点名两个地区，尽可能各取一个同等可核查的项目。
  const available=ranked.slice(1).filter(p=>!p.expired && p.live>=Math.min(4,ranked[1]?.live||0));
  const other=(prefs.regions.length===2 && available.find(p=>p.region!==first.region)) || (prefs.schools.length>1 && available.find(p=>p.code!==first.code));
  const programs=first?[first,other||ranked[1]].filter(Boolean):[];
  if (!programs.length && !blocked) notices.push('没有符合条件的项目。可放宽学制或预算后重试，系统不会用不符合条件的结果补足两个。');
  if (ranked.some(p=>Object.values(p.evidence).some(f=>f.status==='snapshot'))) notices.push('部分官网暂时无法读取，标注为快照的信息来自 '+recorded+'，不代表最新情况。');
  if (ranked.some(p=>Object.values(p.evidence).some(f=>f.status==='changed'))) notices.push('有官网字段未能核对，本轮不沿用旧值。');
  const adviceText=outOfScope?'暂时无此类服务':advice(programs,prefs);
  const recommend=programs.length===2 && !first.expired && first.evidence.course.status==='live' && first.evidence.duration.status==='live' && !adviceText.startsWith('现有条件') && !adviceText.includes('证据尚不完整');
  return {query,prefs,notices,outOfScope,programs,others:ranked.filter(p=>!programs.includes(p)),sources,checkedAt:now.toISOString(),catalogSize:catalog.length,eligible:ranked.length,scanned:pool.length,
    recommend,advice:adviceText,limits:outOfScope?null:limitations(query)};
}
