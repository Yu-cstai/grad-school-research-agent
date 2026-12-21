import test from 'node:test';
import assert from 'node:assert/strict';
import { skillIntent } from '../lib/skill-intent.mjs';

test('separates an existing strength from a growth goal', () => {
  assert.deepEqual(skillIntent('我的数学基础好，想加强项目落地'), {
    goals: ['engineering'],
    strengths: ['math'],
  });
});

test('prompt example only yields the engineering goal', () => {
  assert.deepEqual(
    skillIntent(
      '帮我找两个位于新加坡或香港、偏工程实践且学制 1–2 年的计算机/AI 硕士项目，给出最新公开证据，并建议我优先申请哪一个？',
    ),
    {
      goals: ['engineering'],
      strengths: [],
    },
  );
});

test('standalone preference phrases become goals', () => {
  assert.deepEqual(skillIntent('偏工程实践，看重科研，想做系统部署'), {
    goals: ['engineering', 'research', 'systems'],
    strengths: [],
  });
});

test('detects design, data and programming goals', () => {
  assert.deepEqual(skillIntent('想培养设计思维，希望提升数据分析和编程能力'), {
    goals: ['programming', 'design', 'data'],
    strengths: [],
  });
});

test('English matching is case-insensitive and deduplicated', () => {
  assert.deepEqual(
    skillIntent(
      'I Want To Improve PROGRAMMING and Data Analysis skills, and I prefer programming',
    ),
    {
      goals: ['programming', 'data'],
      strengths: [],
    },
  );
});

test('major names, regions and rankings are not treated as abilities', () => {
  assert.deepEqual(
    skillIntent('我本科是计算机专业，想申请新加坡和香港的 AI、数据科学硕士，排名靠前'),
    {
      goals: [],
      strengths: [],
    },
  );
});

test('collects explicit strengths and deduplicates', () => {
  assert.deepEqual(skillIntent('我擅长数学和编程，做过数据分析项目，系统架构能力强'), {
    goals: [],
    strengths: ['programming', 'math', 'data', 'systems'],
  });
});

test('weaknesses and negated preferences are ignored', () => {
  assert.deepEqual(
    skillIntent('我不擅长编程，数学也不好，不喜欢科研，不想做系统部署，但对产品设计很感兴趣'),
    {
      goals: ['design'],
      strengths: [],
    },
  );
});

test('contrast clauses keep weakness out of strengths', () => {
  assert.deepEqual(skillIntent('我数学不好，但编程能力强'), {
    goals: [],
    strengths: ['programming'],
  });
});

test('English negation does not hide a goal in another clause', () => {
  assert.deepEqual(
    skillIntent(
      'I am not good at programming, but I have strong math background and want to learn design thinking',
    ),
    {
      goals: ['design'],
      strengths: ['math'],
    },
  );
});

test('lack of experience is not a goal, but a plan is', () => {
  assert.deepEqual(skillIntent('我没有科研经验，但计划读博'), {
    goals: ['research'],
    strengths: [],
  });
});

test('possession strengths work across a conjunction', () => {
  assert.deepEqual(skillIntent('我有数据分析经验和编程基础'), {
    goals: [],
    strengths: ['programming', 'data'],
  });
});

test('coordinated interest becomes goals', () => {
  assert.deepEqual(skillIntent('我对数学和编程都很感兴趣'), {
    goals: ['programming', 'math'],
    strengths: [],
  });
});

test('hoping to have a foundation is a goal, not a strength', () => {
  assert.deepEqual(skillIntent('我希望有扎实的数学基础'), {
    goals: ['math'],
    strengths: [],
  });
});

test('“不但” is not treated as negation', () => {
  assert.deepEqual(skillIntent('我不但擅长编程，而且偏好系统部署'), {
    goals: ['systems'],
    strengths: ['programming'],
  });
});

test('non-string or empty input returns empty result', () => {
  assert.deepEqual(skillIntent(''), { goals: [], strengths: [] });
  assert.deepEqual(skillIntent(null), { goals: [], strengths: [] });
  assert.deepEqual(skillIntent(undefined), { goals: [], strengths: [] });
});
