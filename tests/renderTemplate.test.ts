import { describe, expect, it } from 'vitest';
import {
  FEEDBACK_MIN_LENGTH,
  collectMissing,
  renderTemplate,
  validateFeedback,
} from '../src/lib/renderTemplate';
import { scriptTemplate } from '../src/mocks/data';

describe('renderTemplate 纯函数', () => {
  it('填充已有变量并保留缺失变量的原始 token', () => {
    const tpl = '会员企业{{会员企业}}，对接人{{对接人}}，空间{{空间名称}}。';
    const result = renderTemplate(tpl, { 空间名称: '云栖产业会客厅' });
    expect(result.text).toBe('会员企业{{会员企业}}，对接人{{对接人}}，空间云栖产业会客厅。');
    expect(result.missing).toEqual(['会员企业', '对接人']);
  });

  it('segments 拼接结果与返回的 text 严格相等（展示与复制同源）', () => {
    const result = renderTemplate(scriptTemplate.body, scriptTemplate.values);
    expect(result.segments.map((segment) => segment.text).join('')).toBe(result.text);
  });

  it('空值与纯空白视为缺失', () => {
    const result = renderTemplate('{{a}}-{{b}}', { a: '', b: '   ' });
    expect(result.missing).toEqual(['a', 'b']);
    expect(result.text).toBe('{{a}}-{{b}}');
  });

  it('collectMissing 按模板声明顺序返回缺失变量', () => {
    const missing = collectMissing(scriptTemplate.variables, scriptTemplate.values);
    expect(missing).toEqual(['会员企业', '对接人', '到访目的']);
  });
});

describe('validateFeedback 反馈内容校验', () => {
  it('未选类型不可提交', () => {
    const result = validateFeedback('', '这是一段足够长的反馈内容用于测试校验逻辑');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('请选择反馈类型');
  });

  it('内容少于最少字数不可提交', () => {
    const result = validateFeedback('unclear', '这里只有九个字');
    expect(result.ok).toBe(false);
    expect(result.reason).toContain(String(FEEDBACK_MIN_LENGTH));
  });

  it('选了类型且内容达标才通过', () => {
    const result = validateFeedback('better_way', '建议补充停车位指引，减少前台重复解释');
    expect(result.ok).toBe(true);
    expect(result.reason).toBeUndefined();
  });
});
