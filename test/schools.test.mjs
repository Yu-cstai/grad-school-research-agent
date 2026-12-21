import test from 'node:test';
import assert from 'node:assert/strict';
import { identifySchools } from '../lib/schools.mjs';

const empty = { include: [], exclude: [] };

const aliasCases = [
  ['港大', 'HKU'], ['香港大学', 'HKU'], ['HKU', 'HKU'],
  ['香港中文大学', 'CUHK'], ['港中文', 'CUHK'], ['中大', 'CUHK'], ['CUHK', 'CUHK'],
  ['香港科技大学', 'HKUST'], ['港科大', 'HKUST'], ['香港科大', 'HKUST'], ['HKUST', 'HKUST'],
  ['香港理工大学', 'POLYU'], ['港理工', 'POLYU'], ['理大', 'POLYU'], ['PolyU', 'POLYU'],
  ['香港城市大学', 'CITYU'], ['港城大', 'CITYU'], ['城大', 'CITYU'], ['CityU', 'CITYU'], ['CityUHK', 'CITYU'],
  ['新加坡国立大学', 'NUS'], ['新国大', 'NUS'], ['NUS', 'NUS'],
  ['南洋理工大学', 'NTU'], ['南洋理工', 'NTU'], ['NTU', 'NTU'],
  ['新加坡管理大学', 'SMU'], ['SMU', 'SMU'], ['新大', 'SMU'],
  ['新加坡科技设计大学', 'SUTD'], ['新加坡科技与设计大学', 'SUTD'], ['新科大', 'SUTD'], ['SUTD', 'SUTD'],
];

test('识别全部别名', () => {
  for (const [text, code] of aliasCases) {
    assert.deepEqual(identifySchools(text), { include: [code], exclude: [] }, text);
  }
});

test('大小写不敏感', () => {
  assert.deepEqual(identifySchools('polyu cityu sutd'), { include: ['POLYU', 'CITYU', 'SUTD'], exclude: [] });
});

test('HKUST 不拆成 HKU', () => {
  assert.deepEqual(identifySchools('HKUST'), { include: ['HKUST'], exclude: [] });
});

test('新加坡管理学院不是新加坡管理大学', () => {
  assert.deepEqual(identifySchools('新加坡管理学院'), empty);
});

test('地区泛称与候选数量不是校名', () => {
  for (const text of ['香港', '新加坡', '香港五校', '港校', '新加坡三所', '排名靠前的学校', '香港的大学', '香港高校']) {
    assert.deepEqual(identifySchools(text), empty, text);
  }
});

test('香港大学排名前五所是泛称', () => {
  assert.deepEqual(identifySchools('香港大学排名前五所'), empty);
  assert.deepEqual(identifySchools('香港大学排名前五所里的港中文'), { include: ['CUHK'], exclude: [] });
});

test('短别名不误命中普通词', () => {
  for (const text of ['新大陆', '重新大学', '最新大学排名', '处理大数据', '整理大纲', '管理大学', '其中大学', '长城大学']) {
    assert.deepEqual(identifySchools(text), empty, text);
  }
});

test('否定就近识别', () => {
  const cases = [
    ['不要港大', ['HKU']],
    ['排除港科大和港中文', ['HKUST', 'CUHK']],
    ['不考虑港大', ['HKU']],
    ['不申请新加坡国立大学', ['NUS']],
    ['别选南洋理工', ['NTU']],
    ['港大除外', ['HKU']],
    ['港大和港中文都不要', ['HKU', 'CUHK']],
    ['除了港大以外都可以', ['HKU']],
    ['除了港大、港中文以外都可以', ['HKU', 'CUHK']],
  ];
  for (const [text, excluded] of cases) {
    assert.deepEqual(identifySchools(text), { include: [], exclude: excluded }, text);
  }
});

test('否定后可恢复', () => {
  assert.deepEqual(identifySchools('不要港大但要港中文'), { include: ['CUHK'], exclude: ['HKU'] });
  assert.deepEqual(identifySchools('除了港大以外还要港中文'), { include: ['CUHK'], exclude: ['HKU'] });
});

test('混合肯定与否定并按首次出现排序', () => {
  assert.deepEqual(
    identifySchools('主要看新加坡国立大学、港大和港中文，排除港理工和城大'),
    { include: ['NUS', 'HKU', 'CUHK'], exclude: ['POLYU', 'CITYU'] },
  );
  assert.deepEqual(identifySchools('排除城大和港大'), { include: [], exclude: ['CITYU', 'HKU'] });
});

test('code 去重按首次出现', () => {
  assert.deepEqual(identifySchools('NUS 新国大 新加坡国立大学 港大 港大'), { include: ['NUS', 'HKU'], exclude: [] });
  assert.deepEqual(identifySchools('港中大和香港中文大学'), { include: ['CUHK'], exclude: [] });
});

test('未提及或空文本返回空数组', () => {
  assert.deepEqual(identifySchools(''), empty);
  assert.deepEqual(identifySchools('没有目标院校'), empty);
});
