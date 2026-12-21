已完成，只写了 `lib/match.mjs` 和 `test/match.test.mjs`。

## 实现内容

**`parseQuery(text)`** → `{ regions, field, practical, minYears, maxYears, budget }`
- `regions`：仅识别 `SG`（新加坡/Singapore）和 `HK`（香港/Hong Kong），未指定为 `[]`，固定顺序 SG 在前。
- `field`：`ai`/`data`/`cs` 关键词检测；计算机与 AI 同时提及（或多方向）返回 `any`，未提及返回 `any`。
- `practical`：识别 工程实践/项目制/就业导向/实践/实习/应用型 等（故意不用单独“项目”一词，避免把“硕士项目”误判为项目制）。
- `minYears/maxYears`：支持 一至两年、1–2 年（en-dash/连字符/波浪号/到/至）、1年、1.5年、18个月、两年以内、一年半；未指定默认 `0..99`。
- `budget`：解析“预算/学费…X万/千/k”及“X万以内”，`万→×10000`、`千/k→×1000`；无单位数值要求 ≥1000 才作为学费上限（防止把“2年”误读为 2），否则 `null`。

**`rankPrograms(programs, prefs)`** → 按 score 降序的 `{...program, score, reasons}`
- 硬筛选：地区、学制（`minYears..maxYears` 含边界）、预算（`fee > budget` 剔除；`fee=null` 不因预算剔除）、方向限定（`field !== 'any'` 时要求 `fields` 含该方向）。
- 得分：方向匹配 `+3`；`any` 时按 `fields` 数量加分；实践偏好开启时按 `practice`（0/1/2/3）`×3` 加分；预算内学费越低有小额加分。
- 同分按学费低、学制短、id 字典序稳定排序；不改动输入（返回对象为浅拷贝，`fields` 数组克隆），不推断就业。

## 边界
- 月份按 `18个月 → 1.5年`，只认“X个月”，避免误匹配“6月”这类日期。
- 预算仅在出现钱相关词或 万/千/k/w 单位时触发，避免“1–2 年”“18个月”被当成金额。
- “计算机/AI”按 `any` 处理（不把 AI 项目误筛掉）；如需收紧为 `cs` 可改 `detectField` 的 `return 'any'`。

测试覆盖题面主查询、换条件重跑、地区/学制/预算/方向筛选、18个月、两年以内、一年半、输入不变性、空输入及 score/reasons 结构。
