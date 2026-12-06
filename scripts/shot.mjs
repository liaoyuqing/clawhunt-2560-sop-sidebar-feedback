// 用真实浏览器渲染 Vite 产物并截图，供 AC1「缺失变量高亮」取证。
// 用法：npm run build && npm run shot
//
// 通过判据（确定性，只断言这些）：
//   1. 缺失变量高亮节点存在，且数量等于预期
//   2. 每个高亮节点的 computed backgroundColor / borderTopColor / borderTopWidth 精确匹配
//   3. 缺失变量名集合精确匹配
//   4. 视口宽度等于 1440
//   5. 浏览器控制台无 error
// 仅记录、不作断言（随字体与渲染环境浮动）：
//   截图文件字节数、图片像素尺寸、单个节点宽高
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

/** 固定的确定性断言基线 */
const EXPECT = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  missingCount: 4,
  missingNames: ['对接人', '会员企业', '到访目的'].sort(),
  background: 'rgb(255, 243, 176)',
  borderColor: 'rgb(224, 52, 47)',
  borderWidth: '2px',
};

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
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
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

function assertEqual(actual, expected, label) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`断言失败 [${label}] 期望 ${e} 实际 ${a}`);
}

async function main() {
  await mkdir(evidenceDir, { recursive: true });
  const lines = ['run_at=' + new Date().toISOString()];
  const inform = [];

  const server = startPreview();
  let stderrText = '';
  server.stderr.on('data', (chunk) => {
    stderrText += String(chunk);
  });

  let browser;
  let failed = false;
  try {
    await waitForServer(PREVIEW_URL);
    lines.push('step=preview_ready');

    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: EXPECT.viewport,
      deviceScaleFactor: EXPECT.deviceScaleFactor,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();

    // 关闭动画与过渡，避免截图落在过渡中间帧
    await page.addInitScript(() => {
      const style = document.createElement('style');
      style.textContent =
        '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';
      const apply = () => {
        if (document.head) document.head.appendChild(style);
        else document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style), { once: true });
      };
      apply();
    });

    const consoleErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="sop-sidebar"] [data-testid="script-body"]');
    await page.waitForSelector('[data-testid="missing-var"]');
    await page.evaluate(() => document.fonts.ready);

    const marks = page.locator('[data-testid="missing-var"]');
    const markCount = await marks.count();
    assertEqual(markCount, EXPECT.missingCount, '缺失变量高亮节点数');

    // 逐节点取计算样式与变量名，全部节点都要命中基线
    const nodes = await marks.evaluateAll((list) =>
      list.map((node) => {
        const cs = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        return {
          name: node.getAttribute('data-var') || '',
          background: cs.backgroundColor,
          borderColor: cs.borderTopColor,
          borderWidth: cs.borderTopWidth,
          text: node.textContent || '',
          box: Math.round(rect.width) + 'x' + Math.round(rect.height),
        };
      }),
    );

    for (const node of nodes) {
      assertEqual(node.background, EXPECT.background, '高亮背景色 ' + node.name);
      assertEqual(node.borderColor, EXPECT.borderColor, '高亮边框色 ' + node.name);
      assertEqual(node.borderWidth, EXPECT.borderWidth, '高亮边框宽度 ' + node.name);
    }

    const uniqueNames = Array.from(new Set(nodes.map((node) => node.name))).sort();
    assertEqual(uniqueNames, EXPECT.missingNames, '缺失变量名集合');

    const viewport = page.viewportSize();
    assertEqual(viewport ? viewport.width : 0, EXPECT.viewport.width, '视口宽度');

    // 演示数据横幅：mock 内容必须显式标注，避免被当成生产数据
    const banner = await page.textContent('[data-testid="demo-banner"]');
    assertEqual((banner || '').includes('演示数据'), true, '演示数据横幅文案');
    assertEqual((banner || '').includes('刷新'), true, '演示数据横幅说明刷新后重置');

    // 与 jsdom 单测相同风险的浏览器侧验证：正文 token 文本逐个落在高亮节点内
    const tokenTexts = nodes.map((node) => node.text.trim());
    for (const token of tokenTexts) {
      assertEqual(/^\{\{[^{}]+\}\}$/.test(token), true, '高亮节点内为完整变量 token');
    }

    lines.push('step=render_ok');
    lines.push('missing_mark_count=' + markCount);
    lines.push('missing_mark_unique=' + uniqueNames.join('|'));
    lines.push('mark_background=' + EXPECT.background);
    lines.push('mark_border=' + EXPECT.borderColor + ' ' + EXPECT.borderWidth);
    lines.push('mark_texts=' + nodes.map((node) => node.text).join('|'));
    lines.push('viewport=' + (viewport ? viewport.width + 'x' + viewport.height : 'unknown'));
    lines.push('demo_banner=' + (banner || '').trim());
    lines.push('mark_token_texts=' + tokenTexts.join('|'));
    lines.push(
      'assertions=mark_count,per_node_computed_style,missing_name_set,viewport_width,demo_banner,mark_token_texts,console_errors',
    );

    await page.screenshot({ path: shotPath, fullPage: true });
    const shotStat = await stat(shotPath);
    inform.push('screenshot=' + path.relative(root, shotPath).split(path.sep).join('/'));
    inform.push('screenshot_bytes=' + shotStat.size + ' (informational only)');
    inform.push('mark_boxes=' + nodes.map((node) => node.box).join('|') + ' (informational only)');

    // 交互复核：打开反馈弹窗，未填内容时提交按钮为禁用
    await page.click('[data-testid="open-feedback"]');
    await page.waitForSelector('[data-testid="feedback-submit"]');
    const submitDisabled = await page.getAttribute('[data-testid="feedback-submit"]', 'disabled');
    const submitClass = await page.getAttribute('[data-testid="feedback-submit"]', 'class');
    assertEqual(submitDisabled !== null, true, '反馈提交按钮 disabled 属性');
    assertEqual((submitClass || '').includes('t-is-disabled'), true, '反馈提交按钮 disabled 样式类');
    lines.push('feedback_submit_disabled_attr=true');
    lines.push('feedback_submit_has_disabled_class=true');

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: dialogShotPath, fullPage: false });
    const dialogStat = await stat(dialogShotPath);
    inform.push('dialog_screenshot=' + path.relative(root, dialogShotPath).split(path.sep).join('/'));
    inform.push('dialog_screenshot_bytes=' + dialogStat.size + ' (informational only)');

    assertEqual(consoleErrors.length, 0, '浏览器控制台 error 数');
    lines.push('console_errors=none');
    lines.push(...inform);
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
