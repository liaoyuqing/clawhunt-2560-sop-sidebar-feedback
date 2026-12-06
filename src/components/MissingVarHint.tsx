import { Alert } from 'tdesign-react';

export interface MissingVarHintProps {
  missing: string[];
}

/** 缺失变量提示条：与正文高亮共用同一份 missing 列表 */
export function MissingVarHint({ missing }: MissingVarHintProps) {
  if (missing.length === 0) {
    return (
      <Alert theme="success" message="变量已填充完整，可直接复制使用" data-testid="missing-hint-ok" />
    );
  }
  return (
    <div data-testid="missing-hint">
      <Alert
        theme="warning"
        message={`有 ${missing.length} 个变量缺失，高亮处需在会员档案补全后重试`}
      />
      <p className="missing-list" data-testid="missing-list">
        缺失变量：{missing.join('、')}
      </p>
    </div>
  );
}
