// 以具体项目为单位。训练目标、公开要求与录取偏好不可互相代替。
export const skillSources={
  cuCSobj:'https://msc.cse.cuhk.edu.hk/?page_id=96&lang=en',
  cuAIobj:'https://mscai.erg.cuhk.edu.hk/objectives',
  hkCScourses:'https://master.cds.hku.hk/msccs/msc-in-computer-science-discipline-courses/'
};
export const skillNames={engineering:'工程实践',programming:'编程与算法',math:'数学与统计',research:'科研与论文',design:'设计思维',data:'数据处理与分析',systems:'系统开发与部署'};
const profiles={
  'hku-ai':{
    training:['hku',/applications of mathematics, statistics and computer science to solve real-life problems/i,'用数学、统计和计算机知识解决现实问题，通过毕业项目把模型应用到具体场景。'],
    teaches:['math','engineering'], foundation:['math','programming']
  },
  'hku-cs':{
    training:['hkCScourses',/COMP7705 Project carries 12 credits\. COMP7706 Computing technology practicum carries 12 credits/i,'可通过项目课或计算技术实践课积累动手经验，需核对分流和选课限制。'],
    teaches:['engineering']
  },
  'ntu-ai':{
    training:['ntu',/design, implement, and manage AI systems.{0,100}project management/i,'设计、实现和管理 AI 系统，并训练项目管理能力。'],
    teaches:['engineering','systems'],foundation:['math']
  },
  'ntu-ds':{
    training:['ds',/entire data science ecosystem.{0,18}from data preparation to data visualization/i,'覆盖数据准备、处理、分析和可视化的完整流程。'],
    teaches:['data','engineering'],foundation:['math']
  },
  'nus-ai':{
    training:['nusAI',/independent study and research in AI/i,'论文路径训练独立研究。授课路径侧重 AI 原理与算法，具体能力取决于所选路径。'],
    preference:['nusReq',/preference will be given to applicants with strong mathematical training and related project or work experience/i,'明确偏好数学训练扎实且有相关项目或工作经验的申请人。单一强项不足以判断录取。'],
    teaches:['research'],preferred:['math','engineering']
  },
  'ust-ai':{
    training:['ustD',/Apply advanced programming skills to develop AI algorithms and models.{0,85}Design and implement AI systems/i,'编写 AI 算法、开发模型并实现 AI 系统，强调运用编程解决实际问题。'],
    teaches:['programming','engineering','systems']
  },
  'ust-bdt':{
    training:['bdtD',/use Big Data infrastructure\. Solve Big Data integration and storage problems\. Perform various data analytic tasks/i,'使用大数据基础设施，处理数据集成、存储与分析任务。'],
    teaches:['data','systems']
  },
  'cuhk-ai':{
    training:['cuAIobj',/Identify and apply appropriate AI technologies to tackle real-life problems/i,'围绕真实问题选择并应用合适的 AI 技术。'],
    preference:['cuhk',/Preferably have obtained a bachelor.s degree in Engineering or Science discipline.{0,60}equivalent professional qualifications/i,'偏好理工科学士背景或同等专业资历，未说明对单项能力的权重。'],
    teaches:['engineering']
  },
  'cuhk-cs':{
    training:['cuCSobj',/written and oral communication skills.{1,95}critical analysis, problem identification, and devising practical solutions/i,'训练文献综述、沟通、批判分析和为实际问题提出解决方案的能力。'],
    teaches:['research','engineering']
  },
  'polyu-ai':{
    training:['poly',/core set of subjects on AIBD programming and practices/i,'以人工智能和大数据计算的编程及实践为核心，培养把算法应用于数据问题的能力。'],
    teaches:['programming','data','engineering']
  },
  'cityu-ai':{
    training:['cityAlt',/technical and practical perspectives.{0,66}research and advanced innovative development work/i,'从技术和应用两方面学习 AI，面向研究与创新开发。'],
    teaches:['research','engineering']
  },
  'cityu-cs':{
    training:['cityCSAlt',/strengthen and upgrade their technical capabilities in computer software development/i,'提升软件开发技术，也可结合项目课开展实践。'],
    teaches:['programming','engineering']
  },
  'sutd-ai':{
    training:['sutd',/technical mastery in artificial intelligence with creative design thinking/i,'把 AI 技术与创造性设计思维结合，通过毕业设计完成真实问题的解决方案。'],
    teaches:['design','engineering']
  }
};
export function attachSkills(program) {
  const profile=profiles[program.id];
  const facts={...program.facts};
  if (profile?.training) facts.training=profile.training;
  if (profile?.preference) facts.preference=profile.preference;
  return {...program,facts};
}
const named=keys=>keys.map(key=>skillNames[key]).join('、');
export function assess(p,intent) {
  const data=profiles[p.id]||{};
  const live=key=>p.evidence[key]?.status==='live';
  const taught=live('training') ? data.teaches||[] : [];
  const preferred=live('preference')?data.preferred||[]:[];
  const foundations=live('entry')?data.foundation||[]:[];
  const goals=intent.goals.filter(key=>taught.includes(key));
  const strengths=intent.strengths.filter(key=>preferred.includes(key));
  const basics=intent.strengths.filter(key=>foundations.includes(key));
  const fit=[];
  if(goals.length) fit.push('培养目标符合你想提升的'+named(goals)+'能力。');
  if(strengths.length) fit.push('你提到的'+named(strengths)+'与公开录取偏好有关，仍需满足其余条件。');
  if(basics.length) fit.push('你的'+named(basics)+'对应入学基础要求，官网未说明其加分权重。');
  if(!fit.length && (intent.goals.length||intent.strengths.length)) fit.push('公开资料尚不能确认与你所述能力的匹配程度。');
  if(!live('training')) fit.push('本轮未核实培养目标，不据此加分。');
  const practical=goals.includes('engineering') && live('course') ? p.practice : 0;
  // 有证据的目标覆盖数优先。明确偏好、基础要求和实践形式用于进一步区分。
  return {...p,skill:{goals,strengths,basics,practical,fit:fit.join(''),taught:named(taught),
    missing:!live('preference')?'已核页面未明确说明更看重哪项能力。':''}};
}
export function skillOrder(a,b) {
  return b.skill.goals.length-a.skill.goals.length ||
    b.skill.strengths.length-a.skill.strengths.length ||
    b.skill.basics.length-a.skill.basics.length ||
    b.skill.practical-a.skill.practical;
}
export function abilityAdvice(list,intent) {
  const [a,b]=list;
  if(!a||!b||a.expired||b.expired||!a.live||!b.live) return null;
  const x=a.skill,y=b.skill;
  const bySchool=a.code!==b.code;
  const label=p=>bySchool?p.school:p.title;
  const detail=p=>p.evidence.training?.status==='live'?p.evidence.training.value:'培养说明未核实。';
  if (x.goals.length>y.goals.length) return label(a)+'的公开课程目标更契合你想加强的'+named(x.goals)+'能力。'+detail(a)+label(b)+'的课程侧重有所不同。'+detail(b);
  if (x.strengths.length>y.strengths.length) return label(a)+'的招生说明明确提到了你具备的'+named(x.strengths)+'相关背景。'+a.evidence.preference.value;
  if (x.basics.length>y.basics.length) return label(a)+'明确列出与你的'+named(x.basics)+'强项相符的入学基础。请先核实是否满足其他门槛，官网未给出单项能力的录取权重。';
  if (x.practical>y.practical) return label(a)+'的实践训练更明确。'+a.evidence.course.value+label(b)+'方面，'+b.evidence.course.value;
  return null;
}
