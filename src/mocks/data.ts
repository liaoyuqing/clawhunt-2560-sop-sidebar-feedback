import type { KnowledgeDoc, ScriptTemplate, SopStep, StepFeedback } from '../types';

/** 全部为虚构测试数据，不含任何真实企业或个人信息 */
export const scriptTemplate: ScriptTemplate = {
  id: 'tpl-0007',
  name: '会员到访接待话术',
  scene: '前台接待 · 首次到访',
  body: [
    '您好，欢迎来到{{空间名称}}。',
    '我是本空间的会员顾问{{顾问姓名}}，今天由我全程接待{{会员企业}}的{{对接人}}。',
    '按预约记录，本次到访类型为{{到访目的}}，预计停留{{时长}}分钟。',
    '会前已为您准备好{{会议室编号}}，茶水与投屏设备均已调试完成。',
    '离场前我会把本次沟通要点整理成一页纪要，发送到{{对接人}}的企业邮箱。',
  ].join('\n'),
  variables: [
    { key: '空间名称', label: '空间名称' },
    { key: '顾问姓名', label: '会员顾问姓名' },
    { key: '会员企业', label: '会员企业名称' },
    { key: '对接人', label: '会员对接人' },
    { key: '到访目的', label: '本次到访目的' },
    { key: '时长', label: '预计停留时长' },
    { key: '会议室编号', label: '会议室编号' },
  ],
  // 故意留空“会员企业”“对接人”“到访目的”，用于演示缺失变量高亮与提示
  values: {
    空间名称: '云栖产业会客厅',
    顾问姓名: '林晓',
    时长: '60',
    会议室编号: 'A-302',
  },
};

export const knowledgeDocs: KnowledgeDoc[] = [
  {
    id: 'doc-101',
    title: '会员到访接待标准作业指引',
    category: '接待规范',
    url: 'https://knowledge.example.internal/docs/doc-101',
    updatedAt: '2026-11-18',
  },
  {
    id: 'doc-118',
    title: '会议室与设备使用规范',
    category: '空间运营',
    url: 'https://knowledge.example.internal/docs/doc-118',
    updatedAt: '2026-11-05',
  },
  {
    id: 'doc-142',
    title: '到访纪要模板与发送口径',
    category: '话术模板',
    url: 'https://knowledge.example.internal/docs/doc-142',
    updatedAt: '2026-10-29',
  },
];

export const sopStep: SopStep = {
  id: 'step-03',
  code: 'SOP-VISIT-03',
  title: '接待前 10 分钟准备与开场确认',
  index: 3,
  total: 9,
  ownerRole: '会员顾问',
  template: scriptTemplate,
  docs: knowledgeDocs,
};

export const seedFeedback: StepFeedback[] = [
  {
    id: 'fb-0001',
    stepId: 'step-03',
    type: 'better_way',
    content: '建议在话术中加入停车位指引，减少前台重复解释。',
    status: 'accepted',
    createdAt: '2026-11-21 10:12',
    author: '运营组 · 周敏',
  },
  {
    id: 'fb-0002',
    stepId: 'step-03',
    type: 'unclear',
    content: '时长变量没有说明是分钟还是小时，容易填错。',
    status: 'pending',
    createdAt: '2026-11-24 16:38',
    author: '会员顾问 · 陈立',
  },
];
