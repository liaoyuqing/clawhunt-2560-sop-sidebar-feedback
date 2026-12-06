import { sopStep } from './mocks/data';
import { SopSidebar } from './components/SopSidebar';

/** 执行页示意：左侧步骤正文 + 右侧侧栏（本单只交付侧栏） */
export default function App() {
  return (
    <div className="page">
      <main className="page-main">
        <div className="breadcrumb">SOP 工作台 / 会员到访接待 / 步骤 {sopStep.index}</div>
        <h1>{sopStep.title}</h1>
        <p className="page-meta">
          步骤编号 {sopStep.code} · 第 {sopStep.index} / {sopStep.total} 步 · 责任人 {sopStep.ownerRole}
        </p>
        <div className="step-card">
          <h2>执行要点</h2>
          <ol>
            <li>核对会员到访预约记录与对接人信息。</li>
            <li>提前 10 分钟确认会议室、投屏与茶水状态。</li>
            <li>按右侧关联话术开场，离场前完成纪要并发送。</li>
          </ol>
        </div>
      </main>
      <SopSidebar stepId={sopStep.id} />
    </div>
  );
}
