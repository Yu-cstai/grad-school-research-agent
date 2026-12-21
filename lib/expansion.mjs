// QS 2027 世界大学综合排名。院校排序只有被明确要求时才优先于课程偏好。
export const rankings = {
  "HKU": [
    11,
    "https://www.topuniversities.com/universities/university-hong-kong"
  ],
  "CUHK": [
    18,
    "https://www.topuniversities.com/universities/chinese-university-hong-kong-cuhk"
  ],
  "HKUST": [
    33,
    "https://hkust.edu.hk/news/hkust-leaps-11-places-rank-33rd-globally-qs-world-university-rankings-2027"
  ],
  "POLYU": [
    50,
    "https://www.topuniversities.com/universities/hong-kong-polytechnic-university"
  ],
  "CITYU": [
    52,
    "https://www.topuniversities.com/universities/city-university-hong-kong"
  ],
  "NUS": [
    10,
    "https://www.topuniversities.com/universities/national-university-singapore-nus"
  ],
  "NTU": [
    12,
    "https://www.topuniversities.com/universities/nanyang-technological-university-singapore-ntu"
  ],
  "SUTD": [
    266,
    "https://www.topuniversities.com/universities/singapore-university-technology-design"
  ]
};
export const extraUrls = {
  "cuhk": "https://www.gs.cuhk.edu.hk/programmes/engineering/msc-artificial-intelligence",
  "cuCur": "https://mscai.erg.cuhk.edu.hk/programme-information",
  "cuCS": "https://www.gs.cuhk.edu.hk/programmes/engineering/msc-computer-science",
  "cuFeat": "https://msc.cse.cuhk.edu.hk/?page_id=148&lang=en",
  "poly": "https://www.polyu.edu.hk/study/pg/tpg/2027/62037-fai-pai",
  "cityAlt": "https://www.cb.cityu.edu.hk/en/pg/programme/program-list/2027/college-of-computing/department-of-computer-science/p75",
  "cityCSAlt": "https://www.cb.cityu.edu.hk/en/pg/programme/program-list/2027/college-of-computing/department-of-computer-science/p53",
  "sutd": "https://www.sutd.edu.sg/programme-listing/mtd-artificial-intelligence",
  "sutdF": "https://www.sutd.edu.sg/programme-listing/mtd-artificial-intelligence/financing/fees/",
  "sutdA": "https://www.sutd.edu.sg/programme-listing/mtd-artificial-intelligence/application/"
};

const cityYear=/Normal Study Period Full-time: 1 year;/i;
const cityEntry=/recognised bachelor's degree in a computing discipline such as Computer Science, Information Technology, Computer Engineering/i;
const cityDate=/Year of Entry 2027 Application Deadline 20260915T020000Z 20270531T155900Z/i;
const cityEntryText='认可的计算机、信息技术、计算机工程等学士学位，其他背景另见招生页。';
const cityDateText='2027 年 5 月 31 日，滚动审核。';
const cityCaution='官网收费表未能自动核实。请向院系确认当季学费和项目名额。';
const cityFee=(id,code)=>[id,null,'校方另设收费表，本轮未核实具体金额。','https://www.cityu.edu.hk/sgs/files/fees/tpg/'+code+'/index.htm'];

export const additions=[
  {
    id:'cuhk-ai', school:'香港中文大学', code:'CUHK', title:'人工智能理学硕士', english:'MSc in Artificial Intelligence',
    region:'HK', fields:['cs','ai'], years:1.5, fee:395000, practice:2, source:'cuhk',due:'2027-02-28',
    caution:'院系课程说明页还保留旧季日期。请以研究生院当季页面为准，并确认选修项目安排。',
    facts:{
      course:['cuCur',/Elective Courses 11 UNITS \(including Project\)/i,'选修部分列有项目课，需向院系确认当年选课安排。'],
      duration:['cuhk',/Full-time Part-time Normative Study Period 1\.5 years 3 years/i,'1.5 年'],
      tuition:['cuhk',/Tuition Fee HK\$([\d,]+) by 3 installments/i,'全日制，分三期'],
      entry:['cuhk',/bachelor's degree in Engineering or Science discipline.{1,140}two years of post-qualification working experience/i,'优先考虑工程或理科背景，其他学科申请人需至少两年毕业后工作经验。'],
      timing:['cuhk',/3rd round: 31 December 2026 Final round: 28 February 2027/i,'第三轮 2026 年 12 月 31 日，最后一轮 2027 年 2 月 28 日。']
    }
  },
  {
    id:'cuhk-cs', school:'香港中文大学', code:'CUHK', title:'计算机科学理学硕士', english:'MSc in Computer Science',
    region:'HK', fields:['cs'], years:1, fee:300000, practice:1, source:'cuCS',due:'2027-01-31',
    caution:'方向介绍不代表每学期都会开课，建议向系里查实课程清单和项目机会。',
    facts:{
      course:['cuFeat',/software technology, information technology, project management, computer security, computational finance, artificial intelligence/i,'可探索软件技术、项目管理、计算机安全与人工智能等方向。'],
      duration:['cuCS',/Full-time Part-time Normative Study Period 1 year 2 years/i,'1 年'],
      tuition:['cuCS',/Tuition Fee HK\$([\d,]+) by 2 installments/i,'全日制，分两期'],
      entry:['cuCS',/Bachelor.s degree in Computer Science, Computer Engineering or related fields/i,'要求计算机科学、计算机工程或相关领域学士学位。'],
      timing:['cuCS',/Application Deadline 31 January 2027/i,'2027 年 1 月 31 日']
    }
  },
  {
    id:'polyu-ai', school:'香港理工大学', code:'POLYU', title:'人工智能及大数据计算理学硕士',english:'MSc in Artificial Intelligence and Big Data Computing',
    region:'HK', fields:['cs','ai','data'],years:1,fee:405000,feeUnits:30,practice:2,source:'poly',due:'2027-02-25',
    caution:'总学费按官网学分规则估算。请确认额外选课费用、论文选项和当年可选科目。',
    facts:{
      course:['poly',/core set of subjects on AIBD programming and practices/i,'核心课程涵盖人工智能与大数据计算的编程和实践。'],
      duration:['poly',/DURATION 1 year \(Full-time\) 2 years \(Part-time\) CREDIT REQUIRED 31/i,'1 年 · 共 31 学分'],
      tuition:['poly',/Tuition Fee HK\$([\d,]+) per credit for local and non-local students.{1,85}1-credit Academic Integrity and Ethics subject/i,'估算总额，31 学分中学术诚信与伦理 1 学分免收'],
      entry:['poly',/Bachelor.s degree in Computing\/Computer Science\/Engineering, Information Systems, Mathematics or other related disciplines/i,'计算机、工程、信息系统、数学或相关专业学士，其他专业另有工作经验路径。'],
      timing:['poly',/Non-local - Mixed Mode Sept 2027 Entry Early Round: 2026-10-20 Main Round: 2027-02-25/i,'非本地生主轮 2027 年 2 月 25 日']
    }
  },
  {
    id:'cityu-ai',school:'香港城市大学',code:'CITYU',title:'人工智能理学硕士',english:'MSc Artificial Intelligence',
    region:'HK',fields:['cs','ai'],years:1,fee:null,practice:2,source:'cityAlt',due:'2027-05-31T23:59:00+08:00',
    caution:cityCaution,
    facts:{
      course:['cityAlt',/1 stream elective \(either the Project or Internship course of that stream\)/i,'选择专修方向时，可在对应项目课与实习课中二选一，实际名额需确认。'],
      duration:['cityAlt',cityYear,'1 年'],tuition:cityFee('cityAlt','P75'),
      entry:['cityAlt',cityEntry,cityEntryText],timing:['cityAlt',cityDate,cityDateText]
    }
  },
  {
    id:'cityu-cs',school:'香港城市大学',code:'CITYU',title:'计算机科学理学硕士',english:'MSc Computer Science',
    region:'HK',fields:['cs'],years:1,fee:null,practice:2,source:'cityCSAlt',due:'2027-05-31T23:59:00+08:00',
    caution:cityCaution,
    facts:{
      course:['cityCSAlt',/Project course, which is worth 6 credit units/i,'课程目录列出 6 学分项目课，可进一步了解课题和导师。'],
      duration:['cityCSAlt',cityYear,'1 年'],tuition:cityFee('cityCSAlt','P53'),
      entry:['cityCSAlt',cityEntry,cityEntryText],timing:['cityCSAlt',cityDate,cityDateText]
    }
  },
  {
    id:'sutd-ai',school:'新加坡科技设计大学',code:'SUTD',title:'科技与设计理学硕士（人工智能）',english:'MSc in Technology and Design (Artificial Intelligence)',
    region:'SG',fields:['cs','ai'],years:1,fee:54500,practice:3,source:'sutd',due:'2027-05-31',
    caution:'确认设计项目的企业合作方式、国际学生费用和额外杂费。真实课题不等于保证实习。',
    facts:{
      course:['sutd',/curriculum culminates in a capstone design project, where you will apply your skills to real-world challenges/i,'用毕业设计项目解决现实问题，结合 AI 技术和设计方法。'],
      duration:['sutd',/Full-time \(12 months\) GRADUATE WITH Master of Science in Technology and Design \(Artificial Intelligence\)/i,'1 年（12 个月）'],
      tuition:['sutdF',/AY2027\/28:.{1,201}International Students \(IS\) S\$([\d,]+) \(inclusive of prevailing GST\)/i,'2027/28 国际生，含消费税'],
      entry:['sutdA',/At least a bachelor.s degree in Computer Science or a relevant discipline with a substantial computing element/i,'至少持有计算机科学或包含较多计算机内容的相关专业学士学位。'],
      timing:['sutdA',/September 2027 intake are now open until 31 May 2027/i,'2027 年 9 月入学，申请截至 2027 年 5 月 31 日。']
    }
  }
];
