import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Loading } from 'tdesign-react';
import { AddIcon } from 'tdesign-icons-react';
import type { FeedbackType, KnowledgeDoc, ScriptTemplate, StepFeedback } from '../types';
import {
  fetchFeedback,
  fetchKnowledgeDocs,
  fetchTemplate,
  submitStepFeedback,
} from '../mocks/api';
import { ScriptTemplatePanel } from './ScriptTemplatePanel';
import { KnowledgeDocList } from './KnowledgeDocList';
import { AiDraftButton } from './AiDraftButton';
import { FeedbackDialog } from './FeedbackDialog';
import { FeedbackList } from './FeedbackList';

export interface SopSidebarProps {
  stepId: string;
}

/** 执行页右侧侧栏：关联话术 / 知识文档 / AI 起草占位 / 步骤反馈 */
export function SopSidebar({ stepId }: SopSidebarProps) {
  const [template, setTemplate] = useState<ScriptTemplate | null>(null);
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [feedback, setFeedback] = useState<StepFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    const items = await fetchFeedback(stepId);
    setFeedback(items);
  }, [stepId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([fetchTemplate(stepId), fetchKnowledgeDocs(stepId), fetchFeedback(stepId)])
      .then(([tpl, docList, items]) => {
        if (cancelled) return;
        setTemplate(tpl);
        setDocs(docList);
        setFeedback(items);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : '加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stepId]);

  const handleSubmit = useCallback(
    async (type: FeedbackType, content: string) => {
      setSubmitting(true);
      try {
        await submitStepFeedback({ stepId, type, content });
        await loadFeedback();
        setDialogVisible(false);
      } finally {
        setSubmitting(false);
      }
    },
    [stepId, loadFeedback],
  );

  const pendingCount = useMemo(
    () => feedback.filter((item) => item.status === 'pending').length,
    [feedback],
  );

  if (loading) {
    return (
      <aside className="sop-sidebar" data-testid="sop-sidebar">
        <Loading loading text="正在加载侧栏数据" />
      </aside>
    );
  }

  return (
    <aside className="sop-sidebar" data-testid="sop-sidebar">
      <div className="sidebar-head">
        <h2>步骤侧栏</h2>
        <p>关联话术、知识文档与反馈都在这里</p>
        <p className="demo-banner" data-testid="demo-banner">
          演示数据 · 反馈仅保存在本次会话，刷新后重置
        </p>
      </div>

      {error ? <div className="sidebar-error">{error}</div> : null}

      {template ? <ScriptTemplatePanel template={template} /> : null}
      <KnowledgeDocList docs={docs} />

      <section className="panel" data-testid="ai-panel">
        <header className="panel__head">
          <div>
            <h3 className="panel__title">AI 起草</h3>
            <p className="panel__sub" id="ai-draft-note">
              将在 AI 辅助工具阶段开放
            </p>
          </div>
        </header>
        <AiDraftButton />
      </section>

      <section className="panel" data-testid="feedback-entry">
        <header className="panel__head">
          <div>
            <h3 className="panel__title">步骤反馈</h3>
            <p className="panel__sub">遇到「不清楚 / 不适用 / 有更好做法」都可以提</p>
          </div>
          <Button
            theme="primary"
            variant="outline"
            icon={<AddIcon />}
            onClick={() => setDialogVisible(true)}
            data-testid="open-feedback"
          >
            提反馈
          </Button>
        </header>
        <p className="feedback-summary" data-testid="pending-summary">
          待处理 {pendingCount} 条 / 共 {feedback.length} 条
        </p>
      </section>

      <FeedbackList items={feedback} />

      <FeedbackDialog
        visible={dialogVisible}
        submitting={submitting}
        onClose={() => setDialogVisible(false)}
        onSubmit={handleSubmit}
      />
    </aside>
  );
}
