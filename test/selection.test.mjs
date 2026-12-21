import test from "node:test";
import assert from "node:assert/strict";
import { parseQuery, rankPrograms } from "../lib/selection.mjs";

const PROMPT =
  "帮我找两个位于新加坡或香港、偏工程实践且学制 1–2 年的计算机/AI 硕士项目，给出最新公开证据，并建议我优先申请哪一个？";

const programs = [
  { id: "hk-cs-p3", region: "HK", fields: ["cs", "ai"], years: 1, fee: 180000, practice: 3 },
  { id: "hk-cs-p2", region: "HK", fields: ["cs"], years: 2, fee: 150000, practice: 2 },
  { id: "hk-ai-p3", region: "HK", fields: ["ai"], years: 1.5, fee: 160000, practice: 3 },
  { id: "hk-data-p1", region: "HK", fields: ["data"], years: 1, fee: 120000, practice: 1 },
  { id: "hk-cs-long", region: "HK", fields: ["cs"], years: 3, fee: 100000, practice: 3 },
  { id: "hk-data-nofee", region: "HK", fields: ["data"], years: 1.5, fee: null, practice: 3 },
  { id: "sg-cs-p1", region: "SG", fields: ["cs"], years: 1.5, fee: 42000, practice: 1 },
  { id: "sg-cs-p3", region: "SG", fields: ["cs"], years: 1, fee: 48000, practice: 3 },
  { id: "sg-ai-p2", region: "SG", fields: ["ai"], years: 2, fee: 45000, practice: 2 },
  { id: "sg-data-p3", region: "SG", fields: ["data"], years: 1, fee: 39000, practice: 3 },
  { id: "sg-data-p0", region: "SG", fields: ["data"], years: 1, fee: 35000, practice: 0 },
  { id: "sg-data-over", region: "SG", fields: ["data"], years: 1, fee: 45000, practice: 3 },
  { id: "hk-ai-over", region: "HK", fields: ["ai"], years: 1.5, fee: 210000, practice: 3 },
];

test("parseQuery 解析题面查询：两个不是两年，未提预算为 null", () => {
  assert.deepEqual(parseQuery(PROMPT), {
    regions: ["SG", "HK"],
    field: "cs",
    practical: true,
    minYears: 1,
    maxYears: 2,
    budget: null,
  });
});

test("parseQuery 未提学制和预算时返回 0..99 与 null", () => {
  assert.deepEqual(parseQuery("帮我找两个计算机硕士项目"), {
    regions: [],
    field: "cs",
    practical: false,
    minYears: 0,
    maxYears: 99,
    budget: null,
  });
});

test("parseQuery 方向识别与计算机/AI 归为 cs", () => {
  assert.equal(parseQuery("计算机与人工智能硕士").field, "cs");
  assert.equal(parseQuery("人工智能硕士").field, "ai");
  assert.equal(parseQuery("机器学习硕士").field, "ai");
  assert.equal(parseQuery("数据科学硕士").field, "data");
  assert.equal(parseQuery("商科硕士").field, "any");
});

test("parseQuery 学制区间、单一年制、月数与边界", () => {
  const cases = [
    ["一至两年", 1, 2],
    ["学制 1–2 年", 1, 2],
    ["1年制", 1, 1],
    ["18个月", 1.5, 1.5],
    ["两年以内", 0, 2],
    ["一年半", 1.5, 1.5],
    ["至少 1 年", 1, 99],
    ["2年以上", 2, 99],
  ];

  for (const [text, minYears, maxYears] of cases) {
    const result = parseQuery(`计算机硕士，${text}`);
    assert.equal(result.minYears, minYears, text);
    assert.equal(result.maxYears, maxYears, text);
  }
});

test("parseQuery 地区、工程实践与预算识别", () => {
  assert.deepEqual(parseQuery("香港 AI 硕士，学制 1.5 年，预算 20 万港币"), {
    regions: ["HK"],
    field: "ai",
    practical: false,
    minYears: 1.5,
    maxYears: 1.5,
    budget: 200000,
  });

  assert.deepEqual(
    parseQuery("只考虑新加坡的数据科学硕士，预算 4 万新币，学制 1 年，偏项目制"),
    {
      regions: ["SG"],
      field: "data",
      practical: true,
      minYears: 1,
      maxYears: 1,
      budget: 40000,
    },
  );

  const currencyOnly = parseQuery("计算机硕士，预算 4 万新加坡元");
  assert.deepEqual(currencyOnly.regions, []);
  assert.equal(currencyOnly.budget, 40000);

  const hkdOnly = parseQuery("计算机硕士，预算30万港币");
  assert.deepEqual(hkdOnly.regions, []);
  assert.equal(hkdOnly.budget, 300000);

  assert.equal(parseQuery("人工智能硕士，就业导向").practical, true);
  assert.equal(parseQuery("学费不超过 20 万港币，计算机硕士，1-2年").budget, 200000);
});

test("rankPrograms 按题面条件硬筛选、按匹配度降序且不修改输入", () => {
  const snapshot = structuredClone(programs);
  const prefs = parseQuery(PROMPT);
  const results = rankPrograms(programs, prefs);

  assert.deepEqual(programs, snapshot);
  assert.deepEqual(
    results.map((program) => program.id),
    ["hk-cs-p3", "sg-cs-p3", "hk-cs-p2", "sg-cs-p1"],
  );

  assert.equal(results[0].score, 90);
  assert.ok(results[0].reasons.includes("方向匹配：计算机"));
  assert.ok(results[0].reasons.includes("有明确项目/实习"));
  assert.ok(results[2].reasons.includes("实践环节较强"));
  assert.ok(results[3].reasons.includes("有实践相关安排"));

  for (let i = 1; i < results.length; i += 1) {
    assert.ok(results[i - 1].score >= results[i].score);
  }

  for (const item of results) {
    assert.notEqual(item, programs.find((program) => program.id === item.id));
    assert.ok(!item.reasons.join("").includes("就业"));
  }
});

test("换条件重跑：新加坡数据科学 + 预算 + 1 年 + 项目制", () => {
  const prefs = parseQuery(
    "只考虑新加坡的数据科学硕士，预算 4 万新币，学制 1 年，偏项目制",
  );
  const results = rankPrograms(programs, prefs);

  assert.deepEqual(
    results.map((program) => program.id),
    ["sg-data-p3", "sg-data-p0"],
  );
  assert.equal(results[0].score, 100);
  assert.equal(results[1].score, 60);
  assert.ok(results[0].reasons.includes("学费在预算内"));
  assert.ok(results[1].reasons.includes("实践情况未核实"));
});

test("换条件重跑：香港 AI + 学制 1.5 年 + 预算，排除高学费", () => {
  const prefs = parseQuery("香港 AI 硕士，学制 1.5 年，预算 20 万港币");
  const results = rankPrograms(programs, prefs);

  assert.deepEqual(
    results.map((program) => program.id),
    ["hk-ai-p3"],
  );
  assert.equal(results[0].score, 60);
  assert.ok(!results[0].reasons.includes("有明确项目/实习"));
});

test("预算为硬筛选，学费未核实的项目被排除", () => {
  const withBudget = rankPrograms(
    programs,
    parseQuery("香港数据科学硕士，学制 1.5 年，预算 20 万港币"),
  );
  assert.deepEqual(withBudget, []);

  const noBudget = rankPrograms(
    programs,
    parseQuery("香港数据科学硕士，学制 1.5 年"),
  );
  assert.deepEqual(
    noBudget.map((program) => program.id),
    ["hk-data-nofee"],
  );
});

test("地区、方向和学制均为硬筛选，字段包含方向即可", () => {
  const prefs = {
    regions: ["HK"],
    field: "ai",
    practical: false,
    minYears: 1,
    maxYears: 2,
    budget: null,
  };
  const results = rankPrograms(programs, prefs);

  assert.deepEqual(
    results.map((program) => program.id),
    ["hk-cs-p3", "hk-ai-p3", "hk-ai-over"],
  );
});

test("未提工程实践偏好时 practice 不影响得分", () => {
  const prefs = parseQuery("计算机硕士，学制 1 年");
  const results = rankPrograms(programs, prefs);

  const ids = ["sg-cs-p3", "hk-cs-p3"];
  const scores = results
    .filter((program) => ids.includes(program.id))
    .map((program) => program.score);
  assert.deepEqual(scores, [40, 40]);
  assert.ok(results.every((program) => !program.reasons.includes("有明确项目/实习")));
});
