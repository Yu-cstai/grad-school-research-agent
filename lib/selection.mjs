// 中文硕士选校：需求解析与匹配排序（Node.js ESM，零依赖）

const CN_DIGITS = Object.freeze({
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
});

const NUM_TOKEN = "(?:\\d+(?:\\.\\d+)?|[一二两三四五六七八九十]+)";
const CURRENCY = "(?:港币|港元|新币|新加坡元|新元|HKD|SGD)";
const AMOUNT = "([\\d,]+(?:\\.\\d+)?)";
const MULTIPLIER = "(万|千)?";

const FIELD_LABEL = Object.freeze({
  cs: "计算机",
  ai: "人工智能",
  data: "数据",
});

function round2(value) {
  return Math.round(value * 100) / 100;
}

function parseNumberToken(token) {
  const text = String(token).trim();
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
  if (text === "十") return 10;
  if (text.length === 1) return CN_DIGITS[text];
  if (text.length === 2 && text[1] === "十" && CN_DIGITS[text[0]]) {
    return CN_DIGITS[text[0]] * 10;
  }
  if (text.length === 2 && text[0] === "十" && CN_DIGITS[text[1]]) {
    return 10 + CN_DIGITS[text[1]];
  }
  if (
    text.length === 3 &&
    text[1] === "十" &&
    CN_DIGITS[text[0]] &&
    CN_DIGITS[text[2]]
  ) {
    return CN_DIGITS[text[0]] * 10 + CN_DIGITS[text[2]];
  }
  return NaN;
}

function parseYears(text) {
  const src = String(text);

  // 学制区间：1–2 年、一至两年、1 to 2 years 形式
  let match = src.match(
    new RegExp(
      `(${NUM_TOKEN})\\s*年?\\s*(?:至|到|to|[-–—~～])\\s*(${NUM_TOKEN})\\s*年`,
      "i",
    ),
  );
  if (match) {
    const a = parseNumberToken(match[1]);
    const b = parseNumberToken(match[2]);
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return { min: Math.min(a, b), max: Math.max(a, b) };
    }
  }

  // 月数区间：12-18 个月
  match = src.match(
    new RegExp(
      `(${NUM_TOKEN})\\s*个?月?\\s*(?:至|到|to|[-–—~～])\\s*(${NUM_TOKEN})\\s*个?月`,
      "i",
    ),
  );
  if (match) {
    const a = parseNumberToken(match[1]) / 12;
    const b = parseNumberToken(match[2]) / 12;
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return { min: round2(Math.min(a, b)), max: round2(Math.max(a, b)) };
    }
  }

  // 上限：两年以内、2 年以内、不超过 2 年
  const upperYearPatterns = [
    new RegExp(`(?:不超过|最多|至多|不大于|小于等于)\\s*(${NUM_TOKEN})\\s*年`),
    new RegExp(`(${NUM_TOKEN})\\s*年\\s*(?:以内|内|以下|及以下)`),
  ];
  for (const re of upperYearPatterns) {
    match = src.match(re);
    if (match) {
      const value = parseNumberToken(match[1]);
      if (Number.isFinite(value)) return { min: 0, max: value };
    }
  }

  const upperMonthPatterns = [
    new RegExp(`(?:不超过|最多|至多|不大于|小于等于)\\s*(${NUM_TOKEN})\\s*个?月`),
    new RegExp(`(${NUM_TOKEN})\\s*个?月\\s*(?:以内|内|以下|及以下)`),
  ];
  for (const re of upperMonthPatterns) {
    match = src.match(re);
    if (match) {
      const value = parseNumberToken(match[1]);
      if (Number.isFinite(value)) return { min: 0, max: round2(value / 12) };
    }
  }

  // 下限：至少 1 年、2 年以上
  const lowerYearPatterns = [
    new RegExp(`(?:至少|不少于|不低于|大于等于)\\s*(${NUM_TOKEN})\\s*年`),
    new RegExp(`(${NUM_TOKEN})\\s*年\\s*(?:以上|起|及以上)`),
  ];
  for (const re of lowerYearPatterns) {
    match = src.match(re);
    if (match) {
      const value = parseNumberToken(match[1]);
      if (Number.isFinite(value)) return { min: value, max: 99 };
    }
  }

  const lowerMonthPatterns = [
    new RegExp(`(?:至少|不少于|不低于|大于等于)\\s*(${NUM_TOKEN})\\s*个?月`),
    new RegExp(`(${NUM_TOKEN})\\s*个?月\\s*(?:以上|起|及以上)`),
  ];
  for (const re of lowerMonthPatterns) {
    match = src.match(re);
    if (match) {
      const value = parseNumberToken(match[1]);
      if (Number.isFinite(value)) {
        return { min: round2(value / 12), max: 99 };
      }
    }
  }

  // 单一年制：1 年、一年半
  match = src.match(new RegExp(`(${NUM_TOKEN})\\s*年\\s*(半)?`));
  if (match) {
    const value = parseNumberToken(match[1]);
    if (Number.isFinite(value)) {
      const total = value + (match[2] ? 0.5 : 0);
      return { min: total, max: total };
    }
  }

  // 单一个月数：18 个月
  match = src.match(new RegExp(`(${NUM_TOKEN})\\s*个?月`));
  if (match) {
    const value = parseNumberToken(match[1]);
    if (Number.isFinite(value)) {
      const years = round2(value / 12);
      return { min: years, max: years };
    }
  }

  if (/半年/.test(src)) return { min: 0.5, max: 0.5 };
  return { min: 0, max: 99 };
}

function parseAmount(raw, unit) {
  const base = Number(String(raw).replace(/,/g, ""));
  if (!Number.isFinite(base)) return null;
  if (unit === "万") return base * 10000;
  if (unit === "千") return base * 1000;
  return base;
}

function parseBudget(text) {
  const src = String(text);

  // 30万港币、4 万新币、30000 HKD
  let match = src.match(
    new RegExp(`${AMOUNT}\\s*${MULTIPLIER}\\s*${CURRENCY}`, "i"),
  );

  // HKD 300000、SGD 40000
  if (!match) {
    match = src.match(
      new RegExp(`${CURRENCY}\\s*${AMOUNT}\\s*${MULTIPLIER}`, "i"),
    );
  }

  // 预算 20-30 万
  if (!match) {
    match = src.match(
      new RegExp(
        `(?:预算|学费上限|学费|费用|花费|budget|tuition)[^0-9，。；;！？\\n]{0,12}?${AMOUNT}\\s*(?:[-–—~～]|至|到)\\s*${AMOUNT}\\s*(万|千)`,
        "i",
      ),
    );
    if (match) return parseAmount(match[2], match[3]);
  }

  // 预算 30 万、学费 20 万元：避免把学制数字当作预算
  if (!match) {
    match = src.match(
      new RegExp(
        `(?:预算|学费上限|学费|费用|花费|budget|tuition)[^0-9，。；;！？\\n]{0,12}?${AMOUNT}\\s*${MULTIPLIER}(?!\\s*(?:年|个月|个|门|所|[-–—~～至到]\\s*\\d))`,
        "i",
      ),
    );
  }

  if (!match) return null;
  return parseAmount(match[1], match[2]);
}

export function parseQuery(text) {
  const src = typeof text === "string" ? text : "";

  const regionHits = [];
  const hkMatch = /香港|hong\s*kong|\bHK\b/i.exec(src);
  if (hkMatch) regionHits.push({ code: "HK", index: hkMatch.index });
  const sgMatch = /新加坡(?!元|币)|singapore|\bSG\b/i.exec(src);
  if (sgMatch) regionHits.push({ code: "SG", index: sgMatch.index });
  regionHits.sort((a, b) => a.index - b.index);
  const regions = regionHits.map((hit) => hit.code);

  const hasCs = /计算机|软件工程|computer\s*science|\bcs\b/i.test(src);
  const hasAi = /人工智能|机器学习|深度学习|自然语言处理|\bai\b/i.test(src);
  const hasData = /数据科学|大数据|数据分析|数据挖掘|数据|\bdata\b/i.test(src);
  let field = "any";
  if (hasCs) field = "cs";
  else if (hasAi) field = "ai";
  else if (hasData) field = "data";

  const practical =
    /工程实践|偏工程|工程导向|项目制|项目导向|实践导向|实践|就业导向|就业|实习|practical|hands[- ]?on|project[- ]?based|industry[- ]?oriented/i.test(
      src,
    );

  const years = parseYears(src);

  return {
    regions,
    field,
    practical,
    minYears: years.min,
    maxYears: years.max,
    budget: parseBudget(src),
  };
}

export function rankPrograms(programs, prefs = {}) {
  const list = Array.isArray(programs) ? programs : [];
  const wantedRegions = Array.isArray(prefs?.regions)
    ? prefs.regions.map((region) => String(region).toUpperCase())
    : [];
  const field = prefs?.field ?? "any";
  const practical = Boolean(prefs?.practical);
  const minYears = Number.isFinite(prefs?.minYears) ? prefs.minYears : 0;
  const maxYears = Number.isFinite(prefs?.maxYears) ? prefs.maxYears : 99;
  const budget = Number.isFinite(prefs?.budget) ? prefs.budget : null;

  const scored = [];

  list.forEach((program, index) => {
    if (!program || typeof program !== "object") return;

    const region = String(program.region ?? "").toUpperCase();
    if (wantedRegions.length > 0 && !wantedRegions.includes(region)) return;

    const fields = Array.isArray(program.fields)
      ? program.fields.map((item) => String(item).toLowerCase())
      : [];
    if (field !== "any" && !fields.includes(String(field).toLowerCase())) return;

    const years = program.years;
    if (!Number.isFinite(years) || years < minYears || years > maxYears) return;

    if (budget !== null) {
      if (!Number.isFinite(program.fee) || program.fee > budget) return;
    }

    let score = 0;
    const reasons = [];

    if (field !== "any") {
      score += 30;
      reasons.push(`方向匹配：${FIELD_LABEL[field] ?? field}`);
    }

    if (wantedRegions.length > 0) {
      score += 10;
      reasons.push(`地区匹配：${region}`);
    }

    if (minYears > 0 || maxYears < 99) {
      score += 10;
      reasons.push(`学制匹配：${years}年`);
    }

    if (budget !== null) {
      score += 10;
      reasons.push("学费在预算内");
    }

    if (practical) {
      const practice = Number(program.practice ?? 0);
      if (practice === 3) {
        score += 40;
        reasons.push("有明确项目/实习");
      } else if (practice === 2) {
        score += 30;
        reasons.push("实践环节较强");
      } else if (practice === 1) {
        score += 15;
        reasons.push("有实践相关安排");
      } else {
        reasons.push("实践情况未核实");
      }
    }

    scored.push({ program, index, score, reasons });
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);

  return scored.map(({ program, score, reasons }) => ({
    ...program,
    score,
    reasons,
  }));
}
