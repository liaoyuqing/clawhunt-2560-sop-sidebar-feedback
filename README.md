# SOP 执行页 · 关联话术侧栏与步骤反馈入口

会员空间平台 SOP 工作台「执行页」右侧侧栏的独立前端交付件：关联话术与模板、关联知识文档、
「AI 起草」占位按钮、步骤反馈入口与已有反馈列表。数据接口全部为 mock，可直接替换成真实后端。

- 技术栈：React 18 + TypeScript + TDesign（tdesign-react）+ Vite 5
- 测试：Vitest + @testing-library/react + jsdom
- 截图：Playwright（Chromium）真实浏览器渲染 vite build 产物

## 运行

```bash
npm install          # 安装依赖
npm run dev          # 本地开发（默认端口见终端输出）
npm run build        # 类型检查 + 生产构建，产物在 dist/
npm run preview      # 预览构建产物（端口 4173）
```

## 测试

```bash
npm run test         # vitest run，4 个测试文件 / 16 个用例
```

覆盖三条验收标准：

| AC | 用例文件 | 关键断言 |
| --- | --- | --- |
| 缺失变量在截图中高亮显示 | `scripts/shot.mjs` + 本文「截图」 | 页面上缺失变量为黄底红框的 `mark` 节点，计算样式实测 `rgb(255,243,176)` / `rgb(224,52,47)` |
| 点击复制后剪贴板内容等于渲染后的正文 | `tests/copy.test.tsx` | mock `navigator.clipboard.writeText`，断言入参 === `renderTemplate` 输出 === 页面正文 `textContent` |
| 反馈未选类型或内容少于 10 字时无法提交 | `tests/feedback.test.tsx` | 两条反例断言提交按钮 disabled 且 mock API 未被调用；一条正例提交成功并进入已有反馈列表 |

## 截图

截图由真实浏览器渲染 `vite build` 产物后生成，不是绘制或拼接：

```bash
npm run build
npm run shot        # 内部起 vite preview，用 Playwright Chromium 打开页面并截图
```

产物：

- `evidence/sidebar-missing-vars.png` —— 执行页 + 右侧侧栏整页图，缺失变量黄底红框高亮
- `evidence/feedback-dialog-empty.png` —— 反馈弹窗打开、内容为空时提交按钮为禁用态
- `evidence/sidebar-missing-vars.log` —— 同一次运行的机器可读状态日志（高亮节点数、
  计算样式、视口宽度、截图字节数、控制台错误）

Chromium 复用本机 Playwright 浏览器缓存时，先设置 `PLAYWRIGHT_BROWSERS_PATH`
指向缓存目录（例如用户目录下的 `AppData/Local/ms-playwright`），再执行 `npm run shot`；
若模型缓存版本与 `playwright` 依赖不一致，先运行 `npx playwright install chromium`。

## 目录结构

```text
src/
  App.tsx                     执行页外壳（左侧步骤正文 + 右侧侧栏）
  components/
    SopSidebar.tsx            侧栏容器：加载 mock 数据、编排各分区
    ScriptTemplatePanel.tsx   关联话术：渲染正文、缺失变量高亮、一键复制
    MissingVarHint.tsx        缺失变量提示条与变量名单
    KnowledgeDocList.tsx      关联知识文档链接
    AiDraftButton.tsx         「AI 起草」占位（禁用 + 提示）
    FeedbackDialog.tsx        步骤反馈弹窗（类型 + 内容校验）
    FeedbackList.tsx          已有反馈与处理状态
  lib/renderTemplate.ts       纯函数：变量渲染、缺失检测、反馈校验规则
  mocks/
    data.ts                   虚构测试数据
    api.ts                    mock 接口层（对接点）
tests/                        Vitest 用例
scripts/shot.mjs              真实浏览器截图脚本
scripts/runlog.py             UTF-8 日志运行器
evidence/                     截图与状态日志
```

## mock 对接点

`src/mocks/api.ts` 里每个函数对应一个后端接口，替换实现即可，组件不直接改：

| mock 函数 | 建议接口 | 说明 |
| --- | --- | --- |
| `fetchSopStep(stepId)` | `GET /api/v1/sop/steps/{stepId}` | 步骤基本信息 |
| `fetchTemplate(stepId)` | `GET /api/v1/sop/steps/{stepId}/templates` | 话术模板正文、变量声明、变量值 |
| `fetchKnowledgeDocs(stepId)` | `GET /api/v1/knowledge/documents?step_id=` | 关联知识文档（返回可打开的原文链接） |
| `fetchFeedback(stepId)` | `GET /api/v1/sop/steps/{stepId}/feedback` | 已有反馈与处理状态 |
| `submitStepFeedback(input)` | `POST /api/v1/sop/steps/{stepId}/feedback` | 提交反馈，返回新建记录 |

约定：所有请求携带 `org_id` / `site_id` 上下文（由工作台前端框架统一注入，本交付件不含），
反馈提交后返回的记录包含 `status` 字段（`pending` / `accepted` / `rejected`），
前端据此渲染「待处理 / 已采纳 / 已驳回」。

## 已知边界

- 变量值来源为 mock：真实实现应由会员档案 / 预约记录聚合后下发，缺失变量的补全入口不在本单范围。
- 反馈提交为内存 mock，刷新页面后回到种子数据；真实接口由后端持久化。
- 知识文档链接指向示例域名，接入知识库后替换为真实可访问地址。
- 「AI 起草」按需求先占位（禁用 + 提示），未接入任何 AI 能力。
