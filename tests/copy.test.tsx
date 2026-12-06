import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScriptTemplatePanel } from '../src/components/ScriptTemplatePanel';
import { scriptTemplate } from '../src/mocks/data';
import { renderTemplate } from '../src/lib/renderTemplate';
import type { ScriptTemplate } from '../src/types';
import { installClipboardMock } from './setup-clipboard';

/**
 * AC2：点击复制后剪贴板内容等于渲染后的正文（单元测试）
 * 判据由三条独立断言构成：
 *   1. 纯函数级拼接恒等：renderTemplate().text === segments.map(s => s.text).join('')
 *   2. 极端空白模板：页面 textContent 与函数输出严格相等（不做任何 trim / 规范化）
 *   3. 剪贴板入参 === 函数输出 === 页面正文
 * 注意：userEvent.setup() 会接管 navigator.clipboard，因此桩必须在 setup() 之后安装。
 */
describe('AC2 一键复制渲染后的正文', () => {
  afterEach(() => {
    cleanup();
  });

  it('纯函数级：渲染结果就是 segments 的逐段拼接，不存在隐式分隔符或空白', () => {
    // 不走 DOM，直接证明 text 与 segments 的拼接恒等
    const rendered = renderTemplate(scriptTemplate.body, scriptTemplate.values);
    expect(rendered.text).toBe(rendered.segments.map((segment) => segment.text).join(''));
    // 且拼接结果长度等于各段长度之和（多一个字符都说明有额外空白）
    expect(rendered.text.length).toBe(
      rendered.segments.reduce((sum, segment) => sum + segment.text.length, 0),
    );
    // 缺失变量的 token 原样保留在段里，没有被替换成空串或空格
    expect(rendered.segments.filter((segment) => segment.missing).map((s) => s.text)).toEqual([
      '{{会员企业}}',
      '{{对接人}}',
      '{{到访目的}}',
      '{{对接人}}',
    ]);
  });

  it('极端空白模板：含换行、行首尾多空格与连续空行时，页面正文与函数输出严格相等', async () => {
    const trickyTemplate: ScriptTemplate = {
      ...scriptTemplate,
      body: [
        '  您好，欢迎来到{{空间名称}}。  ',
        '',
        '',
        '我是{{顾问姓名}}，   今天由我接待{{会员企业}}的{{对接人}}。',
        '\t结尾带制表符的一行\t',
        '',
        '本次到访类型为{{到访目的}}。',
      ].join('\n'),
    };

    const user = userEvent.setup();
    const writeText = installClipboardMock();
    render(<ScriptTemplatePanel template={trickyTemplate} />);

    const expected = renderTemplate(trickyTemplate.body, trickyTemplate.values);
    const shown = screen.getByTestId('script-body');

    // 严格相等，不做 trim、不做空白规范化：证明渲染侧没插入分隔符、没吞掉空白
    expect(shown.textContent).toBe(expected.text);
    expect(shown.textContent).toContain('\n\n\n');
    expect(shown.textContent?.startsWith('  您好')).toBe(true);
    expect(shown.textContent?.endsWith('本次到访类型为{{到访目的}}。')).toBe(true);

    await user.click(screen.getByTestId('copy-button'));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    // 复制侧同样保留全部原始空白
    expect(writeText.mock.calls[0][0]).toBe(expected.text);
  });

  it('clipboard.writeText 收到的文本等于 renderTemplate 的输出，也等于页面正文', async () => {
    const user = userEvent.setup();
    const writeText = installClipboardMock();
    render(<ScriptTemplatePanel template={scriptTemplate} />);

    const expected = renderTemplate(scriptTemplate.body, scriptTemplate.values);

    // 页面展示的正文（含缺失变量 token 的高亮节点）
    const shown = screen.getByTestId('script-body');
    expect(shown.textContent).toBe(expected.text);

    await user.click(screen.getByTestId('copy-button'));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText).toHaveBeenCalledWith(expected.text);
    expect(writeText.mock.calls[0][0]).toBe(shown.textContent);
  });

  it('变量补齐后复制的正文不含任何 {{ }} token', async () => {
    const user = userEvent.setup();
    const writeText = installClipboardMock();
    const filled = {
      空间名称: '云栖产业会客厅',
      顾问姓名: '林晓',
      会员企业: '青禾智造有限公司',
      对接人: '王岚',
      到访目的: '年度合作复盘',
      时长: '60',
      会议室编号: 'A-302',
    };
    render(<ScriptTemplatePanel template={scriptTemplate} values={filled} />);

    expect(screen.queryAllByTestId('missing-var')).toHaveLength(0);
    await user.click(screen.getByTestId('copy-button'));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const text = writeText.mock.calls[0][0];
    expect(text).not.toContain('{{');
    expect(text).toContain('青禾智造有限公司');
    expect(text).toBe(renderTemplate(scriptTemplate.body, filled).text);
  });
});
