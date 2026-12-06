import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { SopSidebar } from '../src/components/SopSidebar';
import { scriptTemplate, sopStep } from '../src/mocks/data';
import { collectMissing } from '../src/lib/renderTemplate';

describe('侧栏其它条款', () => {
  afterEach(() => cleanup());

  it('缺失变量以高亮节点渲染，并给出提示与变量名单', async () => {
    render(<SopSidebar stepId={sopStep.id} />);
    await screen.findByTestId('script-body');

    const marks = screen.getAllByTestId('missing-var');
    const expected = collectMissing(scriptTemplate.variables, scriptTemplate.values);
    expect(expected).toEqual(['会员企业', '对接人', '到访目的']);
    // “对接人”在正文出现两次，高亮节点按出现次数渲染
    expect(marks).toHaveLength(4);
    const names = marks.map((node) => node.getAttribute('data-var'));
    expect(new Set(names)).toEqual(new Set(expected));

    const hint = screen.getByTestId('missing-hint');
    expect(hint.textContent).toContain(String(expected.length));
    for (const key of expected) {
      expect(hint.textContent).toContain(key);
    }
  });

  it('关联知识文档渲染成可打开原文的链接', async () => {
    render(<SopSidebar stepId={sopStep.id} />);
    const panel = await screen.findByTestId('doc-panel');
    const links = within(panel).getAllByRole('link');
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveAttribute('href', expect.stringContaining('/docs/doc-'));
    expect(links[0]).toHaveAttribute('target', '_blank');
  });

  it('外链安全：每个知识文档链接都带 noopener 与 noreferrer，且目标为 _blank', async () => {
    render(<SopSidebar stepId={sopStep.id} />);
    const panel = await screen.findByTestId('doc-panel');
    const links = within(panel).getAllByRole('link');
    expect(links).toHaveLength(3);
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      const rel = (link.getAttribute('rel') || '').toLowerCase();
      expect(rel).toContain('noopener');
      expect(rel).toContain('noreferrer');
    }
    // mock 文档地址为示例域名，不指向真实外部站点
    for (const link of links) {
      expect(link.getAttribute('href')).toContain('knowledge.example.internal');
    }
  });

  it('顶部固定展示演示数据横幅，说明刷新后重置', async () => {
    render(<SopSidebar stepId={sopStep.id} />);
    const banner = await screen.findByTestId('demo-banner');
    expect(banner).toBeInTheDocument();
    expect(banner.textContent).toContain('演示数据');
    expect(banner.textContent).toContain('刷新');
  });

  it('AI 起草按钮为 disabled 且提示将在 AI 辅助工具阶段开放', async () => {
    render(<SopSidebar stepId={sopStep.id} />);
    const button = await screen.findByTestId('ai-draft-button');
    expect(button).toHaveAttribute('disabled');
    expect(button.className).toContain('t-is-disabled');
    expect(
      within(screen.getByTestId('ai-panel')).getByText(/将在 AI 辅助工具阶段开放/),
    ).toBeInTheDocument();
  });

  it('已有反馈带类型与处理状态展示', async () => {
    render(<SopSidebar stepId={sopStep.id} />);
    const items = await screen.findAllByTestId('feedback-item');
    expect(items.length).toBeGreaterThanOrEqual(2);
    const statuses = screen.getAllByTestId('feedback-status').map((node) => node.textContent);
    expect(statuses).toEqual(expect.arrayContaining(['已采纳', '待处理']));
  });
});
