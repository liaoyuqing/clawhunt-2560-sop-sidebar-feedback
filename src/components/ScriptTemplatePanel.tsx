import { useMemo, useState } from 'react';
import { Button, MessagePlugin, Tag, Tooltip } from 'tdesign-react';
import { CopyIcon, RefreshIcon } from 'tdesign-icons-react';
import type { ScriptTemplate } from '../types';
import { collectMissing, renderTemplate } from '../lib/renderTemplate';
import { MissingVarHint } from './MissingVarHint';

export interface ScriptTemplatePanelProps {
  template: ScriptTemplate;
  /** 变量值改为可覆盖，便于“补全后重试”的演示与测试 */
  values?: Record<string, string>;
}

export function ScriptTemplatePanel({ template, values }: ScriptTemplatePanelProps) {
  const [copied, setCopied] = useState(false);
  const effectiveValues = values ?? template.values;

  const rendered = useMemo(
    () => renderTemplate(template.body, effectiveValues),
    [template.body, effectiveValues],
  );
  const declaredMissing = useMemo(
    () => collectMissing(template.variables, effectiveValues),
    [template.variables, effectiveValues],
  );
  const missing = rendered.missing.length > 0 ? rendered.missing : declaredMissing;

  async function handleCopy() {
    // 复制内容直接取渲染结果，保证与页面展示严格同源
    await navigator.clipboard.writeText(rendered.text);
    setCopied(true);
    await MessagePlugin.success('已复制渲染后的正文');
  }

  return (
    <section className="panel" data-testid="script-panel">
      <header className="panel__head">
        <div>
          <h3 className="panel__title">关联话术与模板</h3>
          <p className="panel__sub">
            {template.name} · {template.scene}
          </p>
        </div>
        <Tooltip content="按当前变量值重新渲染">
          <Button
            variant="text"
            shape="circle"
            icon={<RefreshIcon />}
            aria-label="重新渲染"
            onClick={() => setCopied(false)}
          />
        </Tooltip>
      </header>

      <MissingVarHint missing={missing} />

      {/* 同源的结构保证：segments 逐个直接映射为兄弟节点，节点之间不插入任何空白文本、
          不额外包一层容器、也不用 CSS ::before/::after 生成内容，因此本节点 textContent
          严格等于 segments.map(s => s.text).join('')，也就是复制写入剪贴板的 rendered.text。 */}
      <div className="script-body" data-testid="script-body">
        {rendered.segments.map((segment, index) =>
          segment.missing ? (
            <mark
              key={'seg-' + index}
              className="var-missing"
              data-testid="missing-var"
              data-var={segment.key}
              title={`变量「${segment.key}」缺失，请在会员档案补全`}
            >
              {segment.text}
            </mark>
          ) : (
            <span key={'seg-' + index} data-testid={segment.key ? 'filled-var' : 'plain-text'}>
              {segment.text}
            </span>
          ),
        )}
      </div>

      <footer className="panel__foot">
        <div className="var-chips">
          {template.variables.map((variable) => {
            const value = effectiveValues[variable.key];
            const isMissing = value === undefined || String(value).trim() === '';
            return (
              <Tag
                key={variable.key}
                theme={isMissing ? 'danger' : 'default'}
                variant={isMissing ? 'dark' : 'light'}
                size="small"
              >
                {variable.label}
                {isMissing ? '（缺失）' : ''}
              </Tag>
            );
          })}
        </div>
        <Button
          theme="primary"
          icon={<CopyIcon />}
          onClick={handleCopy}
          data-testid="copy-button"
        >
          {copied ? '已复制' : '一键复制正文'}
        </Button>
      </footer>
    </section>
  );
}
