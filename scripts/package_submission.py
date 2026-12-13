"""从已核验的程序和当前已提交的课程材料生成第六组提交包。"""

import base64
import io
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
SOURCE = "d7d919905f4b701370aa0bc82a041bda290b324b"
NAME = "第六组_题目二_胡嘉-张自豪-姚志峰-曹宇哲-钱俊企_实践项目.zip"
PROGRAM = [
    "src", "public", "tests", "index.html", "package.json", "package-lock.json",
    "tsconfig.json", "vite.config.ts", ".nvmrc",
]
MATERIALS = [
    "README.md", "CONTRIBUTING.md", "项目文档", "experiments", "individual",
    "report", "llm", ".github/workflows", "scripts/package_submission.py",
]


def offline_page():
    """将 Vite 单入口的脚本、样式和图标放到一个文件中，支持 file:// 打开。"""
    dist = ROOT / "dist"
    page = (dist / "index.html").read_text(encoding="utf-8")
    # 开发机的 dist 可能保留旧文件，只读取入口实际引用的资源。
    js, = re.findall(r'<script[^>]+src="(\./assets/[^"]+\.js)"', page)
    css, = re.findall(r'<link[^>]+href="(\./assets/[^"]+\.css)"', page)
    code = (dist / js).read_text(encoding="utf-8")
    style = (dist / css).read_text(encoding="utf-8")
    if SOURCE not in code:
        raise ValueError("构建版本不匹配")
    page, scripts = re.subn(
        r'<script[^>]+src="[^"]+\.js"></script>',
        lambda _: '<script type="module">' + code.replace("</script", r"<\/script") + "</script>",
        page,
    )
    page, styles = re.subn(
        r'<link[^>]+href="[^"]+\.css"[^>]*>', lambda _: "<style>" + style + "</style>", page,
    )
    if scripts != 1 or styles != 1:
        raise ValueError("网页入口已更改，需重新检查离线资源")
    icon = base64.b64encode((dist / "favicon.svg").read_bytes()).decode("ascii")
    return page.replace("./favicon.svg", "data:image/svg+xml;base64," + icon)


def main():
    # README、报告与 PPT 可晚于程序提交，程序文件必须与演示版本逐项一致。
    subprocess.run(["git", "diff", "--exit-code", SOURCE, "--", *PROGRAM], cwd=ROOT, check=True)
    if subprocess.check_output(["git", "status", "--porcelain", "--", *PROGRAM, *MATERIALS], cwd=ROOT):
        raise SystemExit("请先提交工作区中的程序或材料改动。")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise SystemExit("未找到 npm，请安装 Node.js 24。")
    if not (ROOT / "node_modules").exists():
        subprocess.run([npm, "ci"], cwd=ROOT, check=True)
    subprocess.run([npm, "run", "check"], cwd=ROOT, check=True,
                   env={**os.environ, "VITE_CODE_COMMIT": SOURCE})
    html = offline_page()
    files = subprocess.check_output(
        ["git", "archive", "--format=zip", "HEAD", "--", *PROGRAM, *MATERIALS], cwd=ROOT,
    )
    out = ROOT / "提交包"
    out.mkdir(exist_ok=True)
    package = out / NAME
    with ZipFile(io.BytesIO(files)) as source, ZipFile(package.with_suffix(".tmp"), "w", ZIP_DEFLATED) as target:
        for entry in source.infolist():
            if entry.is_dir() or entry.filename.endswith("/.gitkeep"):
                continue
            raw = source.read(entry)
            if entry.filename.startswith("experiments/outputs/final/") and entry.filename.endswith(".json"):
                if json.loads(raw)["metadata"]["codeCommit"] != SOURCE:
                    raise ValueError("实验版本不匹配 " + entry.filename)
            target.writestr(entry.filename, raw)
        target.writestr("SOURCE_COMMIT", SOURCE + "\n")
        target.writestr("离线演示.html", html)
    package.with_suffix(".tmp").replace(package)
    (out / "离线演示.html").write_text(html, encoding="utf-8")
    print(package)


if __name__ == "__main__":
    main()
