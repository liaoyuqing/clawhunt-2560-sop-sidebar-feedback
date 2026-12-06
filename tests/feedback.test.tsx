import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SopSidebar } from '../src/components/SopSidebar';
import { sopStep } from '../src/mocks/data';
import { __resetMockFeedback, submitStepFeedback } from '../src/mocks/api';

/**
 * AC3：反馈未选类型或内容少于 10 字时无法提交（单元测试）
 * 反例 1：未选类型（内容 20 字）→ 提交按钮 disabled，点击后不调用 mock API
 * 反例 2：内容 9 字（已选类型）→ 提交按钮 disabled，点击后不调用 mock API
 * 正例：选类型 + ≥10 字 → 提交成功并出现在已有反馈列表
 *
 * TDesign 的 Button 渲染为 div[role=button][disabled]，jest-dom 的 toBeDisabled
 * 只识别原生表单元素，因此这里统一断言 disabled 属性 + t-is-disabled 样式类。
 */
vi.mock('../src/mocks/api', async () => {
  const actual = await vi.importActual<typeof import('../src/mocks/api')>('../src/mocks/api');
  return { ...actual, submitStepFeedback: vi.fn(actual.submitStepFeedback) };
});

function expectDisabled(element: HTMLElement) {
  expect(element).toHaveAttribute('disabled');
  expect(element.className).toContain('t-is-disabled');
}

function expectEnabled(element: HTMLElement) {
  expect(element).not.toHaveAttribute('disabled');
  expect(element.className).not.toContain('t-is-disabled');
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByTestId('sop-sidebar');
  await waitFor(() => expect(screen.getByTestId('open-feedback')).toBeInTheDocument());
  await user.click(screen.getByTestId('open-feedback'));
  await screen.findByTestId('feedback-submit');
}

describe('AC3 反馈提交校验', () => {
  beforeEach(() => {
    __resetMockFeedback();
    vi.mocked(submitStepFeedback).mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('未选类型时提交按钮为 disabled，且点击不会调用 mock API', async () => {
    const user = userEvent.setup();
    render(<SopSidebar stepId={sopStep.id} />);
    await openDialog(user);

    const longContent = '这是一个足够长的具体反馈内容示例';
    await user.type(screen.getByTestId('feedback-content'), longContent);
    expect(screen.getByTestId('feedback-length').textContent).toContain(
      '已输入 ' + longContent.length,
    );

    const submit = screen.getByTestId('feedback-submit');
    expectDisabled(submit);
    await user.click(submit);

    expect(submitStepFeedback).not.toHaveBeenCalled();
  });

  it('内容只有 9 字（已选类型）时提交按钮为 disabled，且点击不会调用 mock API', async () => {
    const user = userEvent.setup();
    render(<SopSidebar stepId={sopStep.id} />);
    await openDialog(user);

    await user.click(screen.getByTestId('feedback-type-unclear'));
    const nine = '内容只有九个字';
    expect(nine.length).toBe(7);
    // 用 9 个字符构造反例
    const nineChars = '内容只有九个字符啊';
    expect(nineChars.length).toBe(9);
    const content = screen.getByTestId('feedback-content');
    await user.type(content, nineChars);
    expect(content).toHaveValue(nineChars);
    expect(screen.getByTestId('feedback-length').textContent).toContain('已输入 9');

    const submit = screen.getByTestId('feedback-submit');
    expectDisabled(submit);
    await user.click(submit);

    expect(submitStepFeedback).not.toHaveBeenCalled();
  });

  it('选了类型且内容不少于 10 字时可以成功提交，并出现在已有反馈列表', async () => {
    const user = userEvent.setup();
    render(<SopSidebar stepId={sopStep.id} />);
    await openDialog(user);

    await user.click(screen.getByTestId('feedback-type-better_way'));
    const text = '建议在话术里补充停车位指引，减少前台重复解释';
    await user.type(screen.getByTestId('feedback-content'), text);

    const submit = screen.getByTestId('feedback-submit');
    expectEnabled(submit);
    await user.click(submit);

    await waitFor(() => expect(submitStepFeedback).toHaveBeenCalledTimes(1));
    expect(submitStepFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        stepId: sopStep.id,
        type: 'better_way',
        content: text,
      }),
    );

    const panel = await screen.findByTestId('feedback-panel');
    await waitFor(() => {
      const texts = within(panel).getAllByTestId('feedback-content-text').map((node) => node.textContent);
      expect(texts).toContain(text);
    });
    const statuses = within(panel).getAllByTestId('feedback-status').map((node) => node.textContent);
    expect(statuses).toContain('待处理');
  });
});
