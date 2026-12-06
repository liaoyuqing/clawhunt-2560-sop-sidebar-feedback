import { vi } from 'vitest';

/** 统一安装剪贴板桩：返回可断言的 writeText spy */
export function installClipboardMock() {
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    writable: true,
    value: { writeText },
  });
  return writeText;
}
