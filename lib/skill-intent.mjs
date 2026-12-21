// 从用户文本中识别：
// - goals：希望培养的能力 / 偏好
// - strengths：明确声称已经具备的能力

const TAG_ORDER = [
  'engineering',
  'programming',
  'math',
  'research',
  'design',
  'data',
  'systems',
];

const TAG_TERMS = {
  engineering: [
    '工程实践', '项目落地', '项目实践', '项目经验', '动手', '实习',
    'hands-on', 'internship', 'internships', 'engineering practice', 'project delivery', 'project experience',
  ],
  programming: [
    '编程', '算法', '代码', '写代码', '开发',
    'programming', 'coding', 'algorithm', 'algorithms', 'software development', 'development',
  ],
  math: [
    '数学', '概率统计', '概率论', '数理统计', '统计学', '线性代数', '线代', '高等数学', '微积分',
    'mathematics', 'math', 'probability', 'statistics', 'linear algebra', 'calculus',
  ],
  research: [
    '科研', '论文', '读博', '学术研究',
    'research', 'paper', 'papers', 'phd', 'doctorate', 'publication', 'publications',
  ],
  design: [
    '产品设计', '设计思维', '交互设计', '用户体验设计',
    'product design', 'design thinking',
  ],
  data: [
    '数据工程', '数据分析', '数据处理', '数据挖掘',
    'data engineering', 'data analysis', 'data analytics', 'data processing',
  ],
  systems: [
    '系统部署', '系统开发', '架构', '数据存储', '分布式系统',
    'system deployment', 'system development', 'systems development', 'architecture', 'data storage',
  ],
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const TERM_PATTERNS = TAG_ORDER.map((code) => {
  const source = TAG_TERMS[code]
    .map((term) => {
      const escaped = escapeRegExp(term);
      return /^[\x00-\x7F]+$/.test(term)
        ? `(?<![a-z0-9])${escaped}(?![a-z0-9])`
        : escaped;
    })
    .join('|');
  return { code, regex: new RegExp(source, 'gi') };
});

// 否定 / 弱项表达的前缀。
const GUARDED_BU = String.raw`不(?!错|仅|但|断|同|少|久|管|论|如|过|只|妨|禁|由|失)`;
const GUARDED_WU = String.raw`无(?!论|锡|妨)`;
const GUARDED_WEI = String.raw`未(?!来)`;
const NEG_PREFIX = `(?:${GUARDED_BU}|没(?:有)?|${GUARDED_WU}|${GUARDED_WEI}|缺乏|缺少|欠缺|零基础|避免|讨厌|反感|并非|并不是|绝非)`;

const NEG_BEFORE_SHORT_RE = new RegExp(
  `${NEG_PREFIX}[^，。；;,.!?！？]{0,2}$`,
  'i',
);

const NEG_BEFORE_VERB_RE = new RegExp(
  NEG_PREFIX +
    String.raw`(?:是|算)?(?:太|够|很|怎么|特别)?[^，。；;,.!?！？]{0,1}` +
    String.raw`(?:擅长|善于|愿意|在行|拿手|会|懂|熟悉|掌握|精通|喜欢|感兴趣|想|要|打算|计划|准备|偏好|偏爱|倾向|看重|重视|注重|侧重|考虑|需要|适合|具备|具有|拥有|做过|学过|学习过|接触过?|做|学)` +
    String.raw`[^，。；;,.!?！？]{0,2}$`,
  'i',
);

const NEG_BEFORE_LONG_RE = new RegExp(
  `(?:没(?:有)?|${GUARDED_WEI}|${GUARDED_WU}|缺乏|缺少|欠缺)` +
    String.raw`[^，。；;,.!?！？]{0,4}?(?:学过|学习过|接触过?|做过|经验|基础|背景|兴趣|擅长|熟悉|掌握|精通|喜欢|想|打算|计划|考虑|看重|重视|偏好|倾向|优势|能力|具备|具有|拥有)` +
    String.raw`[^，。；;,.!?！？]{0,2}$`,
  'i',
);

const NEG_BEFORE_COORD_RE = new RegExp(
  NEG_PREFIX +
    String.raw`(?:太|够|很|怎么)?(?:擅长|善于|会|懂|熟悉|掌握|精通|喜欢|感兴趣|想|要|打算|计划|准备|偏好|倾向|看重|重视|注重|侧重|考虑|学过|学习过|接触过?|做过)` +
    String.raw`[^，。；;,.!?！？]{0,14}(?:和|与|及|、)$`,
  'i',
);

const NEG_POSSESSION_BEFORE_RE = new RegExp(
  `(?:没(?:有)?|缺乏|缺少|欠缺|${GUARDED_WU})[^，。；;,.!?！？]{0,8}$`,
  'i',
);

const NEG_EN_BEFORE_RE =
  /\b(?:not|no|never|don[’']?t|do\s+not|doesn[’']?t|didn[’']?t|can[’']?t|cannot|haven[’']?t|hasn[’']?t|hadn[’']?t|isn[’']?t|aren[’']?t|wasn[’']?t|weren[’']?t|without|lack(?:ing)?|dislike|avoid|hate|weak|poor|bad)\b[^,.;!?]{0,18}$/i;

const NEG_EN_MODAL_BEFORE_RE =
  /\b(?:don[’']?t|do\s+not|doesn[’']?t|didn[’']?t|never|not|no)\s+(?:really\s+|actually\s+)?(?:want|wish|plan|intend|hope|like|prefer|need|consider|aim|look|have|has|know|possess)\b[^,.;!?]{0,40}$/i;

const NEG_EN_COORD_RE =
  /\b(?:not|no|never|don[’']?t|do\s+not|doesn[’']?t|didn[’']?t|can[’']?t|cannot|without|lack(?:ing)?|dislike|avoid|hate|weak|poor|bad)\b[^,.;!?]{0,30}\b(?:and|or)\s*$/i;

const NEG_AFTER_RE = new RegExp(
  [
    // 不好 / 基础不扎实 / 没有经验 / 不是强项
    String.raw`^(?:的)?(?:基础|成绩|能力|水平|功底|表现|掌握|理解)?(?:都|均|也)?(?:并)?(?:不(?:是|算)?|没(?:有)?|未)(?:太|够|很|怎么|特别)?(?:好|行|强|够|足|扎实|理想|优秀|突出|擅长|善于|熟悉|精通|会|懂|喜欢|感兴趣|想|打算|计划|准备|偏好|偏向|倾向|看重|重视|注重|侧重|考虑|需要|适合|具备|具有|拥有|做|学|学过|学习过|接触过?|优势|经验|经历|基础|背景|强项|长项|拿手|能力)`,
    // 差 / 弱 / 薄弱 / 一般
    String.raw`^(?:的)?(?:基础|成绩|能力|水平|功底|表现|掌握|理解)?(?:都|均|也)?(?:很|比较|较|太|挺|特别|非常|十分)?(?:差|弱|薄弱|不好|不佳|不行|不足|不够|欠缺|一般|平庸|零基础)`,
    // 方面我不感兴趣 / 都不感兴趣 / 没有兴趣
    String.raw`^(?:方面|方向|领域|上)?(?:我|本人)?(?:都|均|也)?(?:并)?(?:不(?:太|够|怎么|是很)?|没(?:有)?|无|未)(?:什么)?(?:感兴趣|兴趣|喜欢|想|打算|准备|偏好|倾向|看重|重视|注重|考虑|经验|基础|背景|优势|能力|天赋)`,
    // 不是我的强项 / 并非强项
    String.raw`^(?:方面|上)?(?:并)?(?:不(?:是|算)|并非|绝非)(?:我的|我)?(?:强项|优势|长项|拿手|兴趣|偏好|目标|方向|专长|擅长)`,
    // 我掌握得不好
    String.raw`^(?:我|本人)?(?:都|均|也|比较|很|非常|挺)?(?:擅长|熟悉|掌握|精通|学|做|写)(?:得)?(?:不(?:太|够|怎么)?(?:好|行|够|扎实)|很差|较差|不好|不行|一般)`,
    // 和编程都不感兴趣 / 都不好
    String.raw`^(?:和|与|及|、)[^，。；;,.!?！？]{0,20}?(?:都|均|也)?(?:并)?(?:不(?:太|够|怎么)?|没(?:有)?|无|未)(?:太|够|很|怎么)?(?:感兴趣|兴趣|喜欢|想|打算|计划|准备|偏好|倾向|看重|重视|注重|考虑|好|强|行|扎实|擅长|熟悉|掌握|精通)`,
    // 是我的弱项 / 弱项 / 短板
    String.raw`^(?:是)?(?:我的?|我)?(?:的)?(?:弱项|短板|劣势)`,
    // English
    String.raw`^\s*(?:background|foundation|basis|skills?|knowledge|ability|abilities|experience)?\s*(?:(?:is|are|was|were)?\s*(?:not(?!\s+only)|never|weak|poor|bad|limited|lacking|below\s+average)\b|(?:isn[’']?t|aren[’']?t|wasn[’']?t|weren[’']?t)\b)`,
  ].join('|'),
  'i',
);

const POSSESSION_AFTER_RE =
  /^(?:的)?(?:基础|经验|经历|背景|能力|优势|成绩|知识|功底)/;

const GOAL_BEFORE_RE =
  /(?:(?<![理梦思联猜设幻空])想(?:要)?|希望|打算|计划|准备|期待|渴望|愿意|偏好|偏向|偏爱|倾向|喜欢|感兴趣|有兴趣|看重|重视|注重|侧重|关注|青睐|优先(?:考虑)?|加强|提升|提高|培养|锻炼|增强|补强|补齐|积累|学习(?!能力)|学会|从事|偏(?:好|向)?|主攻|专攻|致力于|专注于|着重|(?<![重主必需])要(?!求|点|素|是|么))|\b(?:want|wants|wanting|wish|wishes|hope|hopes|hoping|plan|plans|planning|intend|intends|aim|aims|would\s+like|prefer|prefers|interested\s+in|keen\s+on|focus(?:ing)?\s+on|emphasi[sz]e|value|prioriti[sz]e|improve|improving|strengthen|strengthening|build|building|develop|developing|learn|learning|gain|gaining|pursue|pursuing|looking\s+to)\b/i;

const STRENGTH_BEFORE_RE =
  /(?:擅长|精通|熟练掌握|熟练运用|熟练使用|熟练|熟悉|掌握|善于|具备|具有|拥有|有过|做过|参与过|完成过|发表过|获得过|拿过|获过|学过|学习过|接触过|(?:我的?|自己的?)(?:强项|优势|拿手)(?:是|为)?$|(?:拿手|在行)|\b(?:good|strong|skilled|proficient|experienced|expert|well[- ]versed|competent|familiar)\s+(?:at|in|with)\b|\b(?:strong|solid|good|rich)\s+(?:background|foundation|basis|experience|skills?|knowledge|expertise)\s+in\b|\b(?:have|has|had|with)\s+(?:a\s+)?(?:very\s+|quite\s+|really\s+)?(?:strong\s+|solid\s+|good\s+|rich\s+)?(?:experience|background|skills?|knowledge|expertise)\s+in\b|\b(?:have|has|had|with)\s+(?:a\s+)?(?:very\s+|quite\s+|really\s+)?(?:strong|solid|good|deep|excellent)\s*$|\b(?:strong|solid|deep|excellent)\s*$|\b(?:i\s+)?(?:have|has|had|possess)\s+(?:some\s+|much\s+|rich\s+|strong\s+|solid\s+|good\s+|valuable\s+|relevant\s+|hands-on\s+|a\s+)?$|\b(?:my\s+)?(?:strength|forte|advantage)\s+(?:is|lies\s+in)\s*$|\b(?:i\s+)?(?:know|can\s+(?:do|use|write|code|program|analy[sz]e|design|build))\b)/i;

const GOAL_GOVERNS_RE = new RegExp(
  [
    // 想掌握 / 希望熟悉 / 想有……（能力词被愿望动词支配，应算目标）
    String.raw`(?:(?<![理梦思联猜设幻空])想(?:要)?|希望|打算|计划|准备|期待|渴望|愿意|需要|(?<![重主必需])要(?!求|点|素|是|么))(?:\s*(?:能|可以|多|尽快|早日|进一步|好好|认真|系统|努力|把))?(?:\s*(?:熟练掌握|学习|学|掌握|熟悉|精通|擅长|具备|具有|拥有|有|取得|获得|打好|练好|提高|提升|加强))?(?:好)?\s*$`,
    // want to improve / hope to gain experience in ...
    String.raw`\b(?:want|wants|would\s+like|hope|hopes|plan|plans|aim|aims|wish|wishes|need|needs|prefer|prefers)\b[^,.;!?]{0,32}\b(?:build|develop|gain|get|obtain|acquire|improve|strengthen|learn|study|master|know|have|be|become)\b[^,.;!?]{0,40}$`,
    // want strong math
    String.raw`\b(?:want|wants|would\s+like|hope|hopes|plan|plans|aim|aims|wish|wishes|need|needs|prefer|prefers)\b[^,.;!?]{0,24}\b(?:strong|solid|good|better|great|deep|excellent)\s*$`,
  ].join('|'),
  'i',
);

const STRENGTH_AFTER_RE = new RegExp(
  [
    // 基础好 / 能力强 / 都很好
    String.raw`^(?:的)?(?:基础|成绩|能力|水平|功底|经验|经历|表现|知识)?(?:都|均|也)?(?:很|非常|比较|较|挺|特别|相当|十分|超|还)?(?:好|强|不错|扎实|优秀|优异|突出|棒|过硬|丰富|深厚|出众|拔尖|名列前茅|领先|高|还可以|还行)`,
    String.raw`^(?:方面|上|领域)?(?:我)?(?:有|具备|拥有|是)(?:一定|良好|扎实|较强|不错|丰富|明显|深厚)?的?(?:优势|经验|基础|强项|长项|天赋|功底)`,
    String.raw`^是(?:我的|我)?(?:强项|优势|长项|拿手好戏)`,
    String.raw`^(?:很|比较)?(?:拿手|在行)`,
    // 数学和编程都擅长 / 数学和编程都好 / 数学我比较擅长
    String.raw`^(?:和|与|及|、)[^，。；;,.!?！？]{0,20}?(?:都|均|也)?(?:很|非常|比较|较|挺|特别|相当)?(?:好|强|不错|扎实|优秀|优异|突出|棒|过硬|丰富|擅长|熟悉|掌握|精通)`,
    String.raw`^(?:我|本人)?(?:都|均|也|比较|很|非常|挺)?(?:擅长|熟悉|掌握|精通)`,
    // English
    String.raw`^\s*(?:background|foundation|basis|skills?|knowledge|ability|abilities|experience)?\s*(?:is|are)\s+(?:very\s+|quite\s+|really\s+)?(?:strong|solid|good|excellent|great|exceptional|top|my\s+strengths?)`,
    String.raw`^\s*(?:is|are)\s+my\s+(?:strengths?|advantages?|fortes?)`,
    String.raw`^(?:[,\s]*)(?:and\s+)?[^,.;!?]{0,30}?\b(?:is|are)\s+(?:very\s+|really\s+)?(?:my\s+)?(?:strengths?|advantages?|fortes?)\b`,
    String.raw`^(?:[,\s]*)(?:and\s+)?[^,.;!?]{0,30}?\b(?:is|are)\s+(?:very\s+|quite\s+|really\s+)?(?:strong|solid|good|excellent|great)\b`,
  ].join('|'),
  'i',
);

const GOAL_AFTER_RE = new RegExp(
  [
    // 很感兴趣 / 方面想提升 / 都喜欢
    String.raw`^(?:方面|方向|领域|能力|水平|基础|上)?(?:我|本人)?(?:都|均|也)?(?:很|非常|比较|挺|特别|十分|一直)?(?:感兴趣|有兴趣|喜欢|偏好|偏向|偏爱|倾向|看重|重视|注重|侧重|关注|向往|青睐)`,
    String.raw`^(?:方面|方向|领域|能力|水平|基础)?(?:我|本人)?(?:都|均|也)?(?:想|希望|打算|计划|准备|愿意)(?:做|从事|深入|攻读|学|学习|加强|提升|提高|培养|锻炼|增强|补强|补齐|积累|掌握|熟悉|精通)?`,
    String.raw`^(?:方面|方向|领域|能力|水平)?(?:我|本人)?(?:都|均|也)?(?:加强|提升|提高|培养|锻炼|增强|补强|补齐|积累|学习)`,
    // 对数学和编程感兴趣 / 数学和编程都想学
    String.raw`^(?:和|与|及|、)[^，。；;,.!?！？]{0,20}?(?:都|均|也)?(?:很|非常|比较|挺|特别)?(?:感兴趣|有兴趣|喜欢|偏好|倾向|看重|重视|注重|侧重|想|希望|打算|计划|准备|加强|提升|提高|培养|学|学习)`,
    // 以 X 为主 / 是我的兴趣
    String.raw`^(?:方面|方向|领域)?(?:为|是)?(?:主|首选|优先|重点|核心|目标)`,
    String.raw`^是(?:我)?(?:的)?(?:兴趣|爱好|目标|追求|偏好|首选|重点|方向|兴趣所在)`,
    String.raw`^是(?:我)?(?:看重|重视|偏好|首选|目标|追求)的?`,
    // English
    String.raw`^(?:[,\s]*)(?:and\s+)?[^,.;!?]{0,30}?\b(?:is|are)\s+(?:very\s+|really\s+)?(?:my\s+)?(?:focus|goal|priority|preference|interest)\b`,
    String.raw`^(?:,?\s*and\s+)[^,.;!?]{0,30}?\b(?:interested\s+in|keen\s+on|want|hope|plan|prefer)\b`,
    String.raw`^\s*interests?\s+me\b`,
    String.raw`^\s*(?:is|are)\s+what\s+i\s+want\b`,
  ].join('|'),
  'i',
);

const BARE_HAVE_RE =
  /(?<![没无])有(?:一定的?|良好的?|扎实的?|较强的?|不错的?|较好的?|丰富的?|相关的?|深厚的?)?的?$/;
const BARE_HAVE_BROAD_RE = /(?<![没无])有[^，。；;,.!?！？]{0,8}$/;
const COORD_POSSESSION_RE =
  /(?<![没无])有[^，。；;,.!?！？]{0,24}?(?:和|与|及|、)$/;

const GOAL_MODAL_TAIL_RE =
  /(?:想(?:要)?|希望|打算|计划|准备|期待|渴望|愿意|需要|(?<![重主必需])要(?!求|点|素|是|么))(?:能|可以|多|尽快|早日|进一步|好好|认真|系统|努力|把)?$/;

function hasUserSubject(prefix) {
  const trimmed = prefix.trim();
  if (!trimmed) return true;
  return /^(?:我|本人|自己)/.test(trimmed) || /(?:我|本人|自己)$/.test(trimmed);
}

function bareHaveIndex(before) {
  const match = BARE_HAVE_RE.exec(before);
  if (!match) return -1;
  const prefix = before.slice(0, match.index);
  if (GOAL_BEFORE_RE.test(prefix) || GOAL_MODAL_TAIL_RE.test(prefix)) return -1;
  if (!hasUserSubject(prefix)) return -1;
  return match.index;
}

function possessionStrength(before, after) {
  if (!POSSESSION_AFTER_RE.test(after)) return false;
  const match = BARE_HAVE_BROAD_RE.exec(before);
  if (!match) return false;
  const prefix = before.slice(0, match.index);
  const postHave = before.slice(match.index);
  if (GOAL_BEFORE_RE.test(prefix) || GOAL_BEFORE_RE.test(postHave)) return false;
  return hasUserSubject(prefix);
}

function coordinatedPossession(before, after) {
  if (!POSSESSION_AFTER_RE.test(after)) return false;
  const match = COORD_POSSESSION_RE.exec(before);
  if (!match) return false;
  const prefix = before.slice(0, match.index);
  if (GOAL_BEFORE_RE.test(prefix)) return false;
  return hasUserSubject(prefix);
}

function isNegated(before, after) {
  const cleanBefore = before.replace(/\bnot\s+only\b/gi, 'only');
  return (
    NEG_BEFORE_SHORT_RE.test(cleanBefore) ||
    NEG_BEFORE_VERB_RE.test(cleanBefore) ||
    NEG_BEFORE_LONG_RE.test(cleanBefore) ||
    NEG_BEFORE_COORD_RE.test(cleanBefore) ||
    NEG_EN_BEFORE_RE.test(cleanBefore) ||
    NEG_EN_MODAL_BEFORE_RE.test(cleanBefore) ||
    NEG_EN_COORD_RE.test(cleanBefore) ||
    (NEG_POSSESSION_BEFORE_RE.test(cleanBefore) && POSSESSION_AFTER_RE.test(after)) ||
    NEG_AFTER_RE.test(after)
  );
}

function lastCueIndex(text, regex) {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  let index = -1;
  let match;
  while ((match = re.exec(text)) !== null) {
    index = match.index;
    if (match[0].length === 0) re.lastIndex += 1;
  }
  return index;
}

function classify(clause, start, end) {
  const before = clause.slice(Math.max(0, start - 60), start);
  const after = clause.slice(end, Math.min(clause.length, end + 28));

  if (isNegated(before, after)) return null;
  if (GOAL_GOVERNS_RE.test(before)) return 'goal';

  const goalIndex = lastCueIndex(before, GOAL_BEFORE_RE);
  const hasPossession =
    possessionStrength(before, after) || coordinatedPossession(before, after);
  const strengthIndex = Math.max(
    lastCueIndex(before, STRENGTH_BEFORE_RE),
    bareHaveIndex(before),
    hasPossession ? before.length : -1,
  );

  if (strengthIndex > goalIndex) return 'strength';
  if (goalIndex > strengthIndex) return 'goal';

  if (STRENGTH_AFTER_RE.test(after)) return 'strength';
  if (GOAL_AFTER_RE.test(after)) return 'goal';
  return null;
}

const CONTRAST_RE =
  /(?<!不)但是|(?<!不)但(?!愿)|(?<!不)不过|然而|可是|却|而且|并且|同时|另外|此外|\bbut\b|\bhowever\b/gi;
const CLAUSE_RE = /[^，,。.；;！!？?\n\r]+/g;

export function skillIntent(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { goals: [], strengths: [] };
  }

  const text = input;
  const normalized = text.replace(CONTRAST_RE, (match) => '，'.repeat(match.length));

  const rawMatches = [];
  for (const { code, regex } of TERM_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      rawMatches.push({ code, start: match.index, end: match.index + match[0].length });
    }
  }

  // 较短标签被更长标签包含时，只保留更具体的那个（如“系统开发”不再算作“开发”）。
  const matches = rawMatches.filter(
    (item) =>
      !rawMatches.some(
        (other) =>
          other.code !== item.code &&
          other.start <= item.start &&
          other.end >= item.end &&
          other.end - other.start > item.end - item.start,
      ),
  );

  const goals = new Set();
  const strengths = new Set();

  for (const clauseMatch of normalized.matchAll(CLAUSE_RE)) {
    const clauseStart = clauseMatch.index;
    const clauseEnd = clauseStart + clauseMatch[0].length;
    const clause = text.slice(clauseStart, clauseEnd);
    if (!clause.trim()) continue;

    for (const termMatch of matches) {
      if (termMatch.start < clauseStart || termMatch.end > clauseEnd) continue;
      const kind = classify(
        clause,
        termMatch.start - clauseStart,
        termMatch.end - clauseStart,
      );
      if (kind === 'goal') goals.add(termMatch.code);
      else if (kind === 'strength') strengths.add(termMatch.code);
    }
  }

  return {
    goals: TAG_ORDER.filter((code) => goals.has(code)),
    strengths: TAG_ORDER.filter((code) => strengths.has(code)),
  };
}
