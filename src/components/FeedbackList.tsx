import { Empty, Tag } from 'tdesign-react';
import type { StepFeedback } from '../types';
import { FEEDBACK_STATUS_LABEL, FEEDBACK_TYPE_LABEL } from '../lib/renderTemplate';

export interface FeedbackListProps {
  items: StepFeedback[];
}

const STATUS_THEME: Record<string, 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'danger',
};

/** 已有反馈及处理状态 */
export function FeedbackList({ items }: FeedbackListProps) {
  return (
    <section className="panel" data-testid="feedback-panel">
      <header className="panel__head">
        <div>
          <h3 className="panel__title">本步骤已有反馈</h3>
          <p className="panel__sub" data-testid="feedback-count">
            共 {items.length} 条
          </p>
        </div>
      </header>
      {items.length === 0 ? (
        <Empty description="还没有人反馈过这一步" />
      ) : (
        <ul className="feedback-list">
          {items.map((item) => (
            <li key={item.id} className="feedback-item" data-testid="feedback-item" data-feedback-id={item.id}>
              <div className="feedback-item__head">
                <Tag theme="primary" variant="light" size="small">
                  {FEEDBACK_TYPE_LABEL[item.type]}
                </Tag>
                <Tag theme={STATUS_THEME[item.status]} size="small" data-testid="feedback-status">
                  {FEEDBACK_STATUS_LABEL[item.status]}
                </Tag>
                <span className="feedback-item__meta">
                  {item.author} · {item.createdAt}
                </span>
              </div>
              <p className="feedback-item__content" data-testid="feedback-content-text">
                {item.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
