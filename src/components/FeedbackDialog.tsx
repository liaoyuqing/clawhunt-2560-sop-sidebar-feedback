import { useEffect, useMemo, useState } from 'react';
import { Button, Dialog, MessagePlugin, Radio, RadioGroup, Textarea } from 'tdesign-react';
import type { FeedbackType } from '../types';
import { FEEDBACK_MIN_LENGTH, validateFeedback } from '../lib/renderTemplate';

export interface FeedbackDialogProps {
  visible: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (type: FeedbackType, content: string) => Promise<void> | void;
}

const TYPE_OPTIONS: { value: FeedbackType; label: string }[] = [
  { value: 'unclear', label: '不清楚' },
  { value: 'not_applicable', label: '不适用' },
  { value: 'better_way', label: '有更好做法' },
];

export function FeedbackDialog({ visible, submitting = false, onClose, onSubmit }: FeedbackDialogProps) {
  const [type, setType] = useState<FeedbackType | ''>('');
  const [content, setContent] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) {
      setType('');
      setContent('');
      setTouched(false);
    }
  }, [visible]);

  const validation = useMemo(() => validateFeedback(type, content), [type, content]);
  const length = content.trim().length;

  async function handleSubmit() {
    setTouched(true);
    if (!validation.ok) {
      await MessagePlugin.error(validation.reason ?? '反馈未通过校验');
      return;
    }
    await onSubmit(type as FeedbackType, content.trim());
  }

  return (
    <Dialog
      header="提交步骤反馈"
      visible={visible}
      onClose={onClose}
      attach="body"
      width={560}
      footer={
        <div className="dialog-foot">
          <Button variant="outline" onClick={onClose} data-testid="feedback-cancel">
            取消
          </Button>
          <Button
            theme="primary"
            loading={submitting}
            disabled={!validation.ok}
            onClick={handleSubmit}
            data-testid="feedback-submit"
          >
            提交反馈
          </Button>
        </div>
      }
    >
      <div className="feedback-form">
        <label className="feedback-label">反馈类型</label>
        <RadioGroup
          value={type}
          onChange={(value) => setType(String(value) as FeedbackType)}
          data-testid="feedback-type-group"
        >
          {TYPE_OPTIONS.map((option) => (
            <Radio key={option.value} value={option.value} data-testid={`feedback-type-${option.value}`}>
              {option.label}
            </Radio>
          ))}
        </RadioGroup>

        <label className="feedback-label" htmlFor="feedback-content">
          反馈内容
        </label>
        <Textarea
          id="feedback-content"
          value={content}
          maxlength={500}
          placeholder={`请描述具体问题或改进建议，不少于 ${FEEDBACK_MIN_LENGTH} 字`}
          onChange={(value) => setContent(String(value))}
          data-testid="feedback-content"
        />
        <div className="feedback-hint">
          <span data-testid="feedback-length" className={length >= FEEDBACK_MIN_LENGTH ? 'ok' : 'warn'}>
            已输入 {length} / 最少 {FEEDBACK_MIN_LENGTH} 字
          </span>
          {touched && !validation.ok ? (
            <span className="error" data-testid="feedback-error">
              {validation.reason}
            </span>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
