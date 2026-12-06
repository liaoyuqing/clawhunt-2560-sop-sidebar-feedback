import { LinkIcon } from 'tdesign-icons-react';
import type { KnowledgeDoc } from '../types';

export interface KnowledgeDocListProps {
  docs: KnowledgeDoc[];
}

/** 关联知识文档：链接指向知识库原文（mock 为可打开的示例地址） */
export function KnowledgeDocList({ docs }: KnowledgeDocListProps) {
  return (
    <section className="panel" data-testid="doc-panel">
      <header className="panel__head">
        <div>
          <h3 className="panel__title">关联知识文档</h3>
          <p className="panel__sub">点击标题在知识库中打开原文</p>
        </div>
      </header>
      <ul className="doc-list">
        {docs.map((doc) => (
          <li key={doc.id} className="doc-item" data-testid="doc-item">
            <a
              className="doc-link"
              href={doc.url}
              target="_blank"
              rel="noreferrer noopener"
              data-testid={`doc-link-${doc.id}`}
            >
              <LinkIcon />
              <span>{doc.title}</span>
            </a>
            <span className="doc-meta">
              {doc.category} · 更新于 {doc.updatedAt}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
