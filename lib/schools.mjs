// 仅从文本识别香港 / 新加坡院校别名，不在此定义排名或收录范围。
// identifySchools(text) 固定返回 { include, exclude }：
//   - code 统一大写、去重，按首次出现排序；
//   - 同一 code 以首次出现时的肯定 / 否定语义归类。

const ALIASES = [
  // [code, 别名, 前置守卫, 后置守卫]（守卫仅用于避免短别名误命中）
  ['HKU', '香港大学'], ['HKU', '港大'], ['HKU', 'HKU'],
  ['CUHK', '香港中文大学'], ['CUHK', '港中文'], ['CUHK', '中大', '(?<!其)(?<!华)'], ['CUHK', 'CUHK'],
  ['HKUST', '香港科技大学'], ['HKUST', '港科大'], ['HKUST', '香港科大'], ['HKUST', 'HKUST'],
  ['POLYU', '香港理工大学'], ['POLYU', '港理工'], ['POLYU', '理大', '(?<!处)(?<!管)(?<!整)', '(?!学|纲|数|量)'], ['POLYU', 'PolyU'],
  ['CITYU', '香港城市大学'], ['CITYU', '港城大'], ['CITYU', '城大', '(?<!长)', '(?!学)'], ['CITYU', 'CityUHK'], ['CITYU', 'CityU'],
  ['NUS', '新加坡国立大学'], ['NUS', '新国大'], ['NUS', 'NUS'],
  ['NTU', '南洋理工大学'], ['NTU', '南洋理工'], ['NTU', 'NTU'],
  ['SMU', '新加坡管理大学'], ['SMU', 'SMU'], ['SMU', '新大', '(?<!重)', '(?!学|陆|选|概)'],
  ['SUTD', '新加坡科技设计大学'], ['SUTD', '新加坡科技与设计大学'], ['SUTD', '新科大'], ['SUTD', 'SUTD'],
];

const LATIN = /^[A-Za-z]+$/;

const RULES = ALIASES.map(([code, alias, before = '', after = '']) => ({
  code,
  re: LATIN.test(alias)
    ? new RegExp(`(?<![A-Za-z0-9])${alias}(?![A-Za-z0-9])`, 'gi')
    : new RegExp(`${before}${alias}${after}`, 'g'),
}));

// “香港大学排名前五所”等地区泛称不是港大
const GENERIC_HKU = /香港大学(?:排名|排行|前|等|名单|列表|有哪些)/g;
const CLAUSE_BREAK = /[，,。；;！!？?：:\n]/;

const NEGATION = /不想去|不想读|不想|不要|不考虑|不申请|不选|别选|不去|不读|不含|不包括|不纳入|没考虑|没有考虑|排除|剔除|除去|除了|拒绝|放弃|免去/g;
const RESET = /但是|但|不过|而是|而要|只要|只考虑|只需要|只需|仅考虑|还要|还需|另外|同时|(?<![主重需不还只])要/;
const POST_NEGATION = /^(?:[和、与及跟][^，,。；;！!？?：:\n]{0,8})?(?:都|也|均|全)?(?:除外|以外|之外|不算|不考虑|不要|不申请|不选|别选|排除|剔除)/;

function clauseBounds(text, index) {
  let start = index;
  while (start > 0 && !CLAUSE_BREAK.test(text[start - 1])) start--;
  let end = index;
  while (end < text.length && !CLAUSE_BREAK.test(text[end])) end++;
  return [start, end];
}

function isExcluded(text, start, end) {
  const [cs, ce] = clauseBounds(text, start);
  const before = text.slice(cs, start);
  const after = text.slice(end, ce);

  if (POST_NEGATION.test(after)) return true;

  let last = null;
  for (const m of before.matchAll(NEGATION)) last = m;
  if (!last) return false;

  // “除了…以外”才是排除；“除了A，B也…”按包含处理
  if (last[0] === '除了') return /以外|之外|外/.test(after);

  const tail = before.slice(last.index + last[0].length);
  return !RESET.test(tail);
}

export function identifySchools(text) {
  const source = typeof text === 'string' ? text : '';
  const generic = [...source.matchAll(GENERIC_HKU)].map((m) => [m.index, m.index + m[0].length]);
  const events = [];

  for (const { code, re } of RULES) {
    for (const m of source.matchAll(re)) {
      const start = m.index;
      const end = start + m[0].length;
      if (generic.some(([s, e]) => start < e && end > s)) continue;
      events.push({ code, start, end });
    }
  }

  events.sort((a, b) => a.start - b.start);

  const seen = new Set();
  const include = [];
  const exclude = [];
  for (const ev of events) {
    if (seen.has(ev.code)) continue;
    seen.add(ev.code);
    (isExcluded(source, ev.start, ev.end) ? exclude : include).push(ev.code);
  }
  return { include, exclude };
}
