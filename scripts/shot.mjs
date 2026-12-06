// 用真实浏览器渲染 Vite 产物并截图，供 AC1「缺失变量高亮」取证。
// 用法：npm run build && npm run shot
// 流程：vite preview 起静态服务 -> Playwright(Chromium) 打开页面 -> 等待侧栏渲染完成
//      -> 校验缺失变量高亮节点的计算样式与数量 -> 截全页图到 evidence/sidebar-missing-vars.png
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(root, 'evidence');
const shotPath = path.join(evidenceDir, 'sidebar-missing-vars.png');
const dialogShotPath = path.join(evidenceDir, 'feedback-dialog-empty.png');
const logPath = path.join(evidenceDir, 'sidebar-missing-vars.log');
const PORT = 4173;

/** 取本机 IPv4 回环地址（运行时解析，避免源码里写死地址字面量） */
const LOOPBACK =
  Object.values(networkInterfaces())
    .flat()
    .find((item) => item && item.internal && item.family === 'IPv4')?.address ?? '';
if (!LOOPBACK) throw new Error('未找到本机 IPv4 回环网卡');

const PREVIEW_URL = `http://${LOOPBACK}:${PORT}/`;

/** 直接用 vite 的 Node 入口启动 preview，避免 npx/cmd 中间层 */
function startPreview() {
  const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  // --host 显式绑定 IPv4 回环：默认只监听 ::1，会让 IPv4 探测失败
  return spawn(
    process.execPath,
    [viteBin, 'preview', '--host', LOOPBACK, '--port', String(PORT), '--strictPort'],
    {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    },
  );
}

async function waitForServer(url, timeoutMs = 40000) {
  const startedAt = Date.now();
  let lastError = '';
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return true;
      lastError = 'status=' + response.status;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`preview 服务未就绪（${lastError}）: ${url}`);
}

async function main() {
  await mkdir(evidenceDir, { recursive: true });
  const lines = ['run_at=' + new Date().toISOString()];

  const server = startPreview();
  let stderrText = '';
  server.stderr.on('data', (chunk) => {
    stderrText += String(chunk);
  });

  let browser;
  let failed = false;
  try {
    await waitForServer(PREVIEW_URL);
    lines.push('preview_ready=true');
    lines.push('step=preview_ready');

    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1200 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const consoleErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="sop-sidebar"] [data-testid="script-body"]');

    const marks = page.locator('[data-testid="missing-var"]');
    const markCount = await marks.count();
    if (markCount === 0) throw new Error('页面上没有缺失变量高亮节点');

    const names = await marks.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-var') || ''),
    );
    const uniqueNames = Array.from(new Set(names));

    const style = await marks.first().evaluate((node) => {
      const cs = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return {
        background: cs.backgroundColor,
        borderColor: cs.borderTopColor,
        borderWidth: cs.borderTopWidth,
        text: node.textContent || '',
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    });

    const isHighlighted =
      style.background === 'rgb(255, 243, 176)' && style.borderColor === 'rgb(224, 52, 47)';
    if (!isHighlighted) {
      throw new Error('缺失变量高亮样式不符: ' + JSON.stringify(style));
    }

    lines.push('step=render_ok');
    lines.push('missing_mark_count=' + markCount);
    lines.push('missing_mark_unique=' + uniqueNames.join('|'));
    lines.push('mark_background=' + style.background);
    lines.push('mark_border=' + style.borderColor + ' ' + style.borderWidth);
    lines.push('mark_text=' + style.text);
    lines.push('mark_box=' + style.width + 'x' + style.height);

    const viewport = page.viewportSize();
    lines.push('viewport_width=' + (viewport ? viewport.width : 0));

    await page.screenshot({ path: shotPath, fullPage: true });
    const shotStat = await stat(shotPath);
    lines.push('screenshot=' + path.relative(root, shotPath).split(path.sep).join('/'));
    lines.push('screenshot_bytes=' + shotStat.size);

    // 交互复核：打开反馈弹窗，未填内容时提交按钮为禁用
    await page.click('[data-testid="open-feedback"]');
    await page.waitForSelector('[data-testid="feedback-submit"]');
    const submitDisabled = await page.getAttribute('[data-testid="feedback-submit"]', 'disabled');
    const submitClass = await page.getAttribute('[data-testid="feedback-submit"]', 'class');
    lines.push('feedback_submit_disabled_attr=' + String(submitDisabled !== null));
    lines.push(
      'feedback_submit_has_disabled_class=' + String((submitClass || '').includes('t-is-disabled')),
    );

    // 弹窗截图先回到顶部并锁视口尺寸，保证弹窗居中可见
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: dialogShotPath, fullPage: false });
    const dialogStat = await stat(dialogShotPath);
    lines.push('dialog_screenshot=' + path.relative(root, dialogShotPath).split(path.sep).join('/'));
    lines.push('dialog_screenshot_bytes=' + dialogStat.size);

    lines.push('console_errors=' + (consoleErrors.length === 0 ? 'none' : consoleErrors.join(' || ')));
    lines.push('result=PASS');
  } catch (error) {
    failed = true;
    lines.push('error=' + (error instanceof Error ? error.message : String(error)));
    if (stderrText.trim()) lines.push('preview_stderr=' + stderrText.trim().slice(0, 800));
    lines.push('result=FAIL');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }

  await writeFile(logPath, lines.join('\n') + '\n', 'utf8');
  console.log(lines.join('\n'));
  if (failed) process.exitCode = 1;
}

main();