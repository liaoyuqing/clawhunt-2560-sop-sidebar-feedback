import type { FeedbackType, KnowledgeDoc, ScriptTemplate, SopStep, StepFeedback } from '../types';
import { knowledgeDocs, scriptTemplate, seedFeedback, sopStep } from './data';

/**
 * 数据接口全部为 mock，替换成真实后端时按此处注释的对接点替换即可：
 *  - GET  /api/v1/sop/steps/{stepId}            -> fetchSopStep()
 *  - GET  /api/v1/sop/steps/{stepId}/templates  -> fetchTemplate()
 *  - GET  /api/v1/knowledge/documents?step_id=  -> fetchKnowledgeDocs()
 *  - POST /api/v1/sop/steps/{stepId}/feedback   -> submitStepFeedback()
 *  - GET  /api/v1/sop/steps/{stepId}/feedback   -> fetchFeedback()
 * 所有方法均为异步并带小幅延迟，便于验证加载态；失败时抛出 MockApiError。
 */

export class MockApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MockApiError';
  }
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let feedbackStore: StepFeedback[] = [...seedFeedback];
let seq = feedbackStore.length;

export async function fetchSopStep(stepId: string): Promise<SopStep> {
  await delay(10);
  if (stepId !== sopStep.id) throw new MockApiError('步骤不存在：' + stepId);
  return sopStep;
}

export async function fetchTemplate(stepId: string): Promise<ScriptTemplate> {
  await delay(10);
  if (stepId !== sopStep.id) throw new MockApiError('步骤不存在：' + stepId);
  return scriptTemplate;
}

export async function fetchKnowledgeDocs(stepId: string): Promise<KnowledgeDoc[]> {
  await delay(10);
  if (stepId !== sopStep.id) throw new MockApiError('步骤不存在：' + stepId);
  return knowledgeDocs;
}

export async function fetchFeedback(stepId: string): Promise<StepFeedback[]> {
  await delay(10);
  return feedbackStore
    .filter((item) => item.stepId === stepId)
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export interface SubmitFeedbackInput {
  stepId: string;
  type: FeedbackType;
  content: string;
}

export async function submitStepFeedback(input: SubmitFeedbackInput): Promise<StepFeedback> {
  await delay(30);
  seq += 1;
  const created: StepFeedback = {
    id: 'fb-' + String(1000 + seq).padStart(4, '0'),
    stepId: input.stepId,
    type: input.type,
    content: input.content.trim(),
    status: 'pending',
    createdAt: formatNow(),
    author: '当前登录用户',
  };
  feedbackStore = [created, ...feedbackStore];
  return created;
}

/** 仅测试用：重置 mock 内存数据 */
export function __resetMockFeedback(): void {
  feedbackStore = [...seedFeedback];
  seq = feedbackStore.length;
}

function formatNow(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
