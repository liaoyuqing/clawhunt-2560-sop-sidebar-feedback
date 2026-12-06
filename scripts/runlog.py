"""在 UTF-8 下运行命令并把原始输出写入日志文件（Windows 下避免 PowerShell 重定向的编码混编）。

用法：python scripts/runlog.py --out logs/test.log -- npm run test
"""
from __future__ import annotations

import argparse
import pathlib
import subprocess
import sys


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True, help="日志输出路径（UTF-8）")
    parser.add_argument("cmd", nargs=argparse.REMAINDER, help="要执行的命令")
    args = parser.parse_args()

    cmd = args.cmd
    if cmd and cmd[0] == "--":
        cmd = cmd[1:]
    if not cmd:
        parser.error("缺少要执行的命令")

    completed = subprocess.run(cmd, capture_output=True, shell=False)
    out = completed.stdout.decode("utf-8", errors="replace")
    err = completed.stderr.decode("utf-8", errors="replace")

    out_path = pathlib.Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    # 始终写入退出码，保证无输出的命令（如 tsc --noEmit 全部通过）也有可核对的结果行
    body = out + ("\n[stderr]\n" + err if err.strip() else "")
    body += f"\n[summary] cmd={' '.join(cmd)} exit={completed.returncode}\n"
    if not out.strip():
        body = f"[summary] cmd={' '.join(cmd)} exit={completed.returncode} (no output)\n" + body
    out_path.write_text(body, encoding="utf-8")

    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    print(out[-3000:])
    if err.strip():
        print("[stderr]")
        print(err[-3000:])
    print(f"EXIT={completed.returncode}")
    print(f"LOG={out_path.as_posix()}")
    return completed.returncode


if __name__ == "__main__":
    raise SystemExit(main())