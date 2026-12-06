import type { TemplateVariable } from '../types';

export interface TextSegment {
  text: string;
  missing: boolean;
  /** 变量名，仅当该片段是（缺失或已填充的）变量 token 时存在 */
  key?: string;
}

export interface RenderedTemplate {
  /** 填充后的正文；缺失变量保留原始 token，保证展示、复制、测试三处同源 */
  text: string;
  /** 缺失变量名（去重，保持出现顺序） */
  missing: string[];
  segments: TextSegment[];
}

const TOKEN_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;

/**
 * 纯函数：把模板正文中的 {{变量名}} 替换为变量值。
 * 未提供或空值的变量保留原 token 并记入 missing，用于高亮与提示。
 * 返回的 text 与 segments 拼接结果严格相等（textContent 一致），
 * 因此“页面展示的正文”与“复制到剪贴板的正文”同源。
 */
export function renderTemplate(
  template: string,
  values: Record<string, string | undefined>,
): RenderedTemplate {
  const segments: TextSegment[] = [];
  const missing: string[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(template)) !== null) {
    if (match.index > cursor) {
      segments.push({ text: template.slice(cursor, match.index), missing: false });
    }
    const key = match[1].trim();
    const value = values[key];
    if (value === undefined || value === null || String(value).trim() === '') {
      segments.push({ text: match[0], missing: true, key });
      if (!missing.includes(key)) missing.push(key);
    } else {
      segments.push({ text: String(value), missing: false, key });
    }
    cursor = match.index + match[0].length;
  }

  if (cursor < template.length) {
    segments.push({ text: template.slice(cursor), missing: false });
  }

  return { text: segments.map((segment) => segment.text).join(''), missing, segments };
}

/** 模板里声明但当前没有取到值的变量（按声明顺序） */
export function collectMissing(variables: TemplateVariable[], values: Record<string, string | undefined>): string[] {
  return variables
    .map((variable) => variable.key)
    .filter((key) => {
      const value = values[key];
      return value === undefined || value === null || String(value).trim() === '';
    });
}

export const FEEDBACK_MIN_LENGTH = 10;

export const FEEDBACK_TYPE_LABEL: Record<string, string> = {
  unclear: '不清楚',
  not_applicable: '不适用',
  better_way: '有更好做法',
};

export const FEEDBACK_STATUS_LABEL: Record<string, string> = {
  pending: '待处理',
  accepted: '已采纳',
  rejected: '已驳回',
};

/** 反馈内容校验：去掉首尾空白后不少于 10 个字符 */
export function validateFeedback(type: string, content: string): { ok: boolean; reason?: string } {
  if (!type) return { ok: false, reason: '请选择反馈类型' };
  const length = content.trim().length;
  if (length < FEEDBACK_MIN_LENGTH) {
    return { ok: false, reason: `反馈内容不少于 ${FEEDBACK_MIN_LENGTH} 字，当前 ${length} 字` };
  }
  return { ok: true };
}
