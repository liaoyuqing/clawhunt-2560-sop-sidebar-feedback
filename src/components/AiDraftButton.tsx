import { Button, Tooltip } from 'tdesign-react';
import { AiIcon } from 'tdesign-icons-react';

export interface AiDraftButtonProps {
  disabledReason?: string;
}

/** 「AI 起草」占位：始终禁用，并在悬浮与文案中说明开放阶段 */
export function AiDraftButton({ disabledReason = '将在 AI 辅助工具阶段开放' }: AiDraftButtonProps) {
  return (
    <Tooltip content={disabledReason}>
      <span className="ai-draft">
        <Button
          icon={<AiIcon />}
          disabled
          data-testid="ai-draft-button"
          aria-describedby="ai-draft-note"
        >
          AI 起草
        </Button>
      </span>
    </Tooltip>
  );
}
