// 零依赖 Node ESM：limitations(query) 返回一条简短中文说明
// 用途：提醒用户公开事实不足以证明就业，并列出仍需核实的就业口径与签证条件。

export function limitations(query) {
  const text = typeof query === "string" ? query : "";

  const asksEmployment = /就业|工作|求职|实习|薪资|工资|offer|招聘|雇主|年薪/i.test(text);
  const asksRanking = /排名|排行|ranking|综排|专排|qs|us\s?news|times|软科/i.test(text);
  const asksForum = /论坛|帖子|经验贴|小红书|知乎|一亩三分地|微信群|网友|学长学姐|爆料|分享/i.test(text);

  const parts = [];

  if (asksEmployment) {
    parts.push("公开事实（项目介绍、排名、校友去向汇总）只能说明可能性，不能证明你个人的就业结果");
    parts.push(
      "就业口径仍需核实：统计覆盖哪一届、是否含回国/远程/实习、薪资是起薪还是中位数、样本量与自报比例、是否只统计有回复者"
    );
    parts.push(
      "签证条件仍需核实：毕业后工签时长与申请窗口、是否要求专业对口、雇主要求与抽签/配额规则，以及你毕业当年政策是否变动"
    );
  } else if (asksRanking) {
    parts.push("排名是公开事实，但指标权重、年份与学科口径不同会得出不同结论，不能直接等同于就业或录取难度");
    parts.push(
      "若关心就业，仍需核实就业口径（届别、样本量、薪资定义）与签证条件（工签时长、对口要求、政策变动）"
    );
  } else if (asksForum) {
    parts.push("论坛与经验贴属于个人样本，存在幸存者偏差与情绪化表达，只能当作线索，不能当作事实结论");
    parts.push(
      "引用前需核实发帖时间、项目与年份、个人背景，并核实就业统计口径与签证条件（工签时长、对口要求、政策变动）"
    );
  } else {
    parts.push("公开信息只能提供线索，不足以证明就业结果");
    parts.push(
      "仍需核实就业口径（届别、样本量、薪资定义）与签证条件（工签时长、对口要求、政策变动）"
    );
  }

  if (asksEmployment && (asksRanking || asksForum)) {
    parts.push("排名与论坛讨论都不能替代对上述就业口径和签证条件的核实");
  }

  return parts.join("；") + "。";
}
