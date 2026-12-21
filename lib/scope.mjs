// 先识别支持的专业。没有正向命中时，不以“全方向”做默认查询。
const fields = {
  ai:/人工智能|机器学习|深度学习|神经网络|自然语言处理|计算机视觉|强化学习|生成式智能|大语言模型|大模型|(?<![a-z])(?:ai|ml|nlp|llm|artificial intelligence|machine learning|computer vision|deep learning)(?![a-z])/gi,
  cs:/计算机(?!视觉)|电脑科学|软件(?:工程|开发|技术|系统)?|计算科学|网络安全|信息安全|计算机工程|(?<![a-z])(?:cs|computer science|computing|computer engineering|software engineering|cybersecurity)(?![a-z])/gi,
  data:/数据科学|数据工程|数据挖掘|大数据|数据分析|数据技术|数据智能|(?<![a-z])(?:ds|data science|big data|data analytics|data engineering)(?![a-z])/gi
};
const unrelated=/金融|会计|经济学?|医学|医药|建筑|法学|律师|法律|管理学|教育|艺术|人文|历史|文学|心理|材料|生物|机械|电子工程|土木|化学|物理|商科|市场营销|新闻|传媒|护理|物流|环境工程|国际关系|数学|统计学|设计专业|\b(?:mba|finance|law|medicine|business|accounting|marketing|economics)\b/i;
export function scopeOf(input) {
  let text=input.normalize('NFKC').replace(/^(?:请)?\s*(?:AI\s*(?:助手|agent)?\s*[,，:：]?\s*)(?=帮我|给我|推荐一下)/i,'');
  // 诸如“本科是计算机，想读金融”中的背景不能被当作申请意向。
  const target=text.match(/(?:跨考|转申|想转到|改申|想转专业到|计划申请|想申请|想读|只想读|目标是)(.{1,100})/);
  if (target && unrelated.test(target[1]) && !/不(?:想读|想申请)/.test(text)) text=target[1];
  if(/法学|法律|\blaw\b/i.test(text)) text=text.replace(/\bLLM\b/gi,'');
  const matches=[];
  for(const [key,re] of Object.entries(fields)){
    for(const hit of text.matchAll(re)) matches.push({key,i:hit.index,end:hit.index+hit[0].length});
  }
  const requested=new Set();
  const denied=new Set();
  for(const {key,i,end} of matches.sort((a,b)=>a.i-b.i)){
    const left=text.slice(0,i).split(/[，,。；;！!？?]|但|只看|只要|想读|优先|改为|考虑读|想学|还是/).at(-1);
    const right=text.slice(end);
    if (/^\s*(?:本科|专业背景|背景|出身)/.test(right) && unrelated.test(text)) continue;
    const negative=/(?:不考虑|排除|不选|不读|不要|不学|不含|拒绝|不申请|不再考虑)(?:的)?\s*(?:[a-zA-Z一-龥]+[、和与及/]\s*)?$/.test(left) ||
      /(?:不想读|不想学|不打算读|不是)\s*$/.test(text.slice(0,i)) || /^\s*(?:除外|以外|不要|不考虑)/.test(right);
    (negative?denied:requested).add(key);
  }
  for(const key of denied) requested.delete(key);
  return {fields:[...requested],denied:[...denied],other:unrelated.test(text),supported:requested.size>0};
}
