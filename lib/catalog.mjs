import {additions,extraUrls,rankings} from './expansion.mjs';
// 仅数据维护者能够增加取证地址。用户输入从不拼接到 URL 中。
export const urls = Object.freeze({
  ...extraUrls,
  nusAI: 'https://www.comp.nus.edu.sg/programmes/pg/mcomp-ai/',
  nusFees: 'https://www.comp.nus.edu.sg/programmes/pg/mcomp-ai/scholarships/',
  nusApp: 'https://www.comp.nus.edu.sg/programmes/pg/mcomp-ai/application/',
  nusReq: 'https://www.comp.nus.edu.sg/programmes/pg/mcomp-ai/admissions/',
  "ntuGuide": "https://www.ntu.edu.sg/admissions/graduate/cwadmissionguide",
  "ntu": "https://www.ntu.edu.sg/computing/admissions/graduate-programmes/detail/master-of-science-in-artificial-intelligence",
  "hku": "https://www.mscai.hku.hk/programme/",
  "hkua": "https://www.mscai.hku.hk/admissions/",
  "hkcs": "https://master.cds.hku.hk/msccs/about/msc-in-computer-science-application-procedure-2027-28/",
  "ds": "https://www.ntu.edu.sg/admissions/graduate/programme/master-of-science-in-data-science-%28msds%29",
  "ustD": "https://prog-crs.hkust.edu.hk/pgprog/2027-28/msc-ai",
  "bdtD": "https://prog-crs.hkust.edu.hk/pgprog/2027-28/msc-bdt",
  "hkcsC": "https://master.cds.hku.hk/msccs/admission/application-details/"
});

export const sample = '帮我找两个位于新加坡或香港、偏工程实践且学制 1–2 年的计算机/AI 硕士项目，给出最新公开证据，并建议我优先申请哪一个？';
export const recorded = '2026-12-21';

// 每一行关联官网、原文匹配条件和中文释义。金额取自实时匹配的第一个捕获组。
const ntuEntry = /good honours degree in computer science, computer engineering or a related discipline with solid mathematical training or B\).{0,160}2 years relevant industry experience/i;
const ntuFee = /Academic Year 2027\/2028 and after are as follows: Tuition Fees S\$([\d,]+(?:\.\d+)?)/i;
const ustYear = /Normative Program Duration Full-time\s*:\s*1 year/i;
const ustDeadline = /For 2027\/28 Fall Term Intake.{0,100}Full-time: 1 Dec 2026 \(Round 1\); 1 Mar 2027 \(Round 2\)/i;
const ntuEligibility = '相关专业、数学基础扎实的良好荣誉学位，或相关良好学士学位并有两年相关行业经验。';
const ntuRound = ['ntuGuide',/2027-28 · August Intake · College of Computing and Data Science · 1 October · 31 March/i,'2027 年 8 月入学，计算学院学期制申请截至 3 月 31 日。'];

export const catalog = [
  {
    id:'hku-ai', school:'香港大学', code:'HKU', title:'人工智能理学硕士', english:'MSc in Artificial Intelligence',
    region:'HK', fields:['ai','cs'], years:1.5, fee:420000, practice:3, source:'hku',
    due:'2027-02-01T12:00:00+08:00', caution:'主轮申请优先。补录前先确认剩余名额和最终获批学费。',
    facts:{
      course:['hku',/Students will conduct a capstone project with real-life applications/i,'学生将完成面向真实应用的毕业项目（Capstone）。'],
      duration:['hku',/Programme Duration Full-time:\s*1\.5 years/i,'1.5 年'],
      tuition:['hku',/Tuition fee is HK\$([\d,]+)\s*\*? for students admitted in September 2027/i,'2027 年 9 月入学，待校方批准'],
      entry:['hkua',/knowledge of linear algebra, calculus, probability theory, introductory statistics, and computer programming/i,'应具备线性代数、微积分、概率、统计和编程基础。'],
      timing:['hkua',/Clearing Round\s*:\s*12:00 noon \(GMT \+8\), 1 February 2027/i,'补录轮 2027 年 2 月 1 日中午 12 点（香港时间）']
    }
  },
  {
    id:'ntu-ai', school:'南洋理工大学', code:'NTU', title:'人工智能理学硕士', english:'MSc in Artificial Intelligence',
    region:'SG', fields:['ai','cs'], years:1, fee:65748.80, practice:2, source:'ntu', due:'2027-03-31',
    caution:'向院系确认可选项目的导师、名额和实习安排。实习机会不等于保证获配。',
    facts:{
      course:['ntu',/one-year project with 6 AUs\. The master project is not a compulsory component/i,'为期一年的 AI 毕业项目占 6 学分，可自选。'],
      duration:['ntu',/intensive one-year full-time \(or 2-year part-time\)/i,'1 年'],
      tuition:['ntu',ntuFee,'2027/28 学年起，按最短修读期'],
      entry:['ntu',ntuEntry,ntuEligibility], timing:ntuRound
    }
  },
  {
    id:'ust-ai', school:'香港科技大学', code:'HKUST', title:'人工智能理学硕士', english:'MSc in Artificial Intelligence',
    region:'HK', fields:['ai','cs'], years:1, fee:400000, practice:2, source:'ustD',due:'2027-03-01',
    caution:'滚动审核，需另查剩余学位。提前开展独立项目须获批准。',
    facts:{
      course:['ustD',/Practicum Training: ARIN 6900.{0,110}Independent Project/i,'选修课包含 ARIN 6900 实践训练，可申请在首学期开展独立项目。'],
      duration:['ustD',ustYear,'1 年'],
      tuition:['ustD',/Program Fee HK\$([\d,]+)/i,'2027/28 学年'],
      entry:['ustD',/Computer Engineering, Computer Science or a related discipline, or.{1,150}two years of post-qualification work experience/i,'计算机工程、计算机科学或相关学位，其他学科要求毕业后至少两年相关经验。'],
      timing:['ustD',ustDeadline,'第二轮 2027 年 3 月 1 日']
    }
  },
  {
    id:'hku-cs', school:'香港大学', code:'HKU', title:'计算机科学理学硕士', english:'MSc in Computer Science',
    region:'HK', fields:['cs'], years:1, fee:375000, practice:2, source:'hkcs',due:'2027-04-30T12:00:00+08:00',
    caution:'核对所选分流的课程安排、实际项目形式与最终获批费用。',
    facts:{
      course:['hkcsC',/Candidates must successfully complete a 12-credit capstone course/i,'课程要求完成 12 学分的毕业综合课程，具体形式需查分流大纲。'],
      duration:['hkcs',/full-time study within the normative period of study \(one year\)/i,'1 年'],
      tuition:['hkcs',/Non-local full-time HK\$([\d,]+)/i,'2027/28 非本地生，待批准'],
      entry:['hkcs',/Graduate transcript\(s\) with grading system of all tertiary level studies/i,'申请材料包括高等教育阶段的成绩单及评分制度说明。'],
      timing:['hkcs',/Clearing Round Deadline: 30 Apr 2027 \(HKT noon\)/i,'补录轮 2027 年 4 月 30 日中午 12 点（香港时间）']
    }
  },
  {
    id:'nus-ai', school:'新加坡国立大学', code:'NUS', title:'人工智能计算硕士', english:'Master of Computing in Artificial Intelligence',
    region:'SG', fields:['ai','cs'], years:1.5, fee:69215, practice:1, source:'nusAI', due:'2027-01-31',
    caution:'想做研究，请确认论文导师与选题要求。授课路径也不能推导出一定有企业实习。',
    facts:{
      course:['nusAI',/Coursework option or Dissertation option/i,'可选授课路径或论文路径，官网未据此承诺企业实习。'],
      duration:['nusAI',/normal candidature period for full-time and part-time students is 1\.5 years and 2\.5 years respectively/i,'1.5 年'],
      tuition:['nusFees',/AY2027\/2028 \(August 2027 Intake\) onwards.{0,105}S\$([\d,]+)/i,'2027 年 8 月入学起，含消费税'],
      entry:['nusReq',/A good honours degree in computing; or A good honours degree in a related discipline with 2 years IT industry experience/i,'可凭良好的计算机荣誉学位申请。相关专业荣誉学位路径要求两年 IT 行业经验，其他路径另见官网。'],
      timing:['nusApp',/August 2027 1 October 2026 31 January 2027/i,'2027 年 8 月入学，申请截至 2027 年 1 月 31 日']
    }
  },
  {
    id:'ntu-ds', school:'南洋理工大学', code:'NTU', title:'数据科学理学硕士', english:'MSc in Data Science',
    region:'SG', fields:['data'], years:1, fee:65748.80, practice:3, source:'ds', due:'2027-03-31',
    caution:'最短学制不代表所有人都能按期完成。请再确认毕业项目选题和企业合作名额。',
    facts:{
      course:['ds',/capstone project is a one-year project with 6 AU/i,'项目页列出一个为期一年的 6 学分毕业项目。'],
      duration:['ds',/Full Time Study 1 year \(2 semesters\) 2\.5 years/i,'最短 1 年，最长 2.5 年'],
      tuition:['ds',ntuFee,'2027/28 学年起，按最短修读期'],
      entry:['ds',ntuEntry,ntuEligibility],timing:ntuRound
    }
  },
  {
    id:'ust-bdt', school:'香港科技大学', code:'HKUST', title:'大数据科技理学硕士', english:'MSc in Big Data Technology',
    region:'HK', fields:['data'], years:1, fee:350000, practice:1, source:'bdtD',due:'2027-03-01',
    caution:'学习目标不能证明存在企业实习，请查明企业课题与导师实际供给。',
    facts:{
      course:['bdtD',/Solve Big Data integration and storage problems/i,'学习目标包括解决大数据集成和存储问题。'],
      duration:['bdtD',ustYear,'1 年'],
      tuition:['bdtD',/Program Fee Full-time: HK\$([\d,]+)/i,'2027/28 学年全日制'],
      entry:['bdtD',/Computer Engineering, Computer Science, Mathematics or a related area/i,'相关背景包括计算机工程、计算机科学或数学，其他背景另有经验要求。'],
      timing:['bdtD',ustDeadline,'第二轮 2027 年 3 月 1 日']
    }
  },
  ...additions
].map(p=>({...p,rank:rankings[p.code][0],rankUrl:rankings[p.code][1]}));

export const directory=Object.entries(rankings).map(([code,[rank,rankUrl]])=>{
  const group=catalog.filter(p=>p.code===code);
  const {school,region}=group[0];
  return {code,school,region,rank,rankUrl,programs:group.map(({title,source,fields})=>({title,url:urls[source],fields}))};
});
