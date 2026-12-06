import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScriptTemplatePanel } from '../src/components/ScriptTemplatePanel';
import { scriptTemplate } from '../src/mocks/data';
import { renderTemplate } from '../src/lib/renderTemplate';
import { installClipboardMock } from './setup-clipboard';

/**
 * AC2：点击复制后剪贴板内容等于渲染后的正文（单元测试）
 * 断言三方一致：renderTemplate 纯函数输出 === 页面展示的正文 textContent === clipboard.writeText 入参
 * 注意：userEvent.setup() 会接管 navigator.clipboard，因此桩必须在 setup() 之后安装。
 */
describe('AC2 一键复制渲染后的正文', () => {
  afterEach(() => {
    cleanup();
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
