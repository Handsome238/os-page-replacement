# 页面置换实验

操作系统原理课内实践 · 第六组 · 题目二「页面置换策略与缺页现象验证」

[打开演示网页](https://handsome238.github.io/os-page-replacement/) · [下载离线演示](https://github.com/Handsome238/os-page-replacement/releases/download/v1.0.0/offline-demo.html) · [GitHub 仓库](https://github.com/Handsome238/os-page-replacement) · [小组报告](report/第六组_页面置换实验报告.pdf) · [实验数据与复现方法](experiments/README.md)

下载后双击 `offline-demo.html` 即可离线使用，无需安装 Node.js。

演示、报告和正式实验输出对应的完整程序提交编号为 [`d7d919905f4b701370aa0bc82a041bda290b324b`](https://github.com/Handsome238/os-page-replacement/commit/d7d919905f4b701370aa0bc82a041bda290b324b)。后续材料提交单独记录。打开网页的“算法说明”可核对版本。

本程序在浏览器中模拟单进程页面访问，支持 FIFO、LRU 和 Clock 的单步推演、同步比较和 JSON 导出。使用 Vite 和 TypeScript。

## 启动项目

提交包解压后可以直接双击 `离线演示.html`。从源码启动需安装 Node.js 24，在含有 `package.json` 的目录执行以下命令。

```bash
npm ci
npm run dev
```

打开 http://127.0.0.1:5173/。Windows PowerShell 如果提示禁止运行脚本，可将 `npm` 写成 `npm.cmd`。

- `npm run check`：运行测试、类型检查和生产构建。
- `npm run build`：生成 `dist` 目录。
- `npm run preview`：在 http://127.0.0.1:4173/ 预览构建结果。
- `npm run test:watch`：开发时持续运行测试。

## 使用方法

1. 默认打开 E05 手算短例。可以切换预置案例，也可以输入最多 30 个页号，选择 2 至 5 个页框。
2. 页面先预览完整轨迹，统计从第 0 步开始。点击任意一列跳到该步，用“上一步”和“下一步”逐步查看，或点“全部运行”查看最终结果。
3. 在同一步切换算法，对照 FIFO 的装入队列、LRU 的访问顺序和 Clock 的引用位、指针与扫描过程。下方表格同步显示三种算法的结果。
4. “显示解释”默认关闭。重置、修改输入和切换算法都会保留开关状态，刷新后关闭。
5. “导出完整实验结果”会下载包含三种算法全部步骤和解释的 JSON 文件。正式实验请使用构建版本，开发预览中的 `codeCommit` 为空。

## 成员分工

| 编号 | 姓名 | 主要修改位置 | 职责 |
|---|---|---|---|
| 1号 | 胡嘉 | src/core/algorithms/fifo.ts、src/core/validation.ts、src/core/simulate.ts | FIFO及解释、Belady对照、公共接口维护 |
| 2号 | 张自豪 | src/core/algorithms/lru.ts | LRU及解释、最近访问顺序、页框数对照 |
| 3号 | 姚志峰 | src/core/algorithms/clock.ts | Clock及解释、引用位、指针和扫描 |
| 4号 | 曹宇哲 | src/cases/、experiments/、report/ | 实验、手算、解释核对、PPT和汇报 |
| 5号 | 钱俊企（组长） | src/ui/、src/styles.css、src/export/、report/ | 框架搭建、前端交互、逐步解释功能、单步演示与缺页比较、统筹与报告编写 |

## 目录

```text
src/
  core/
    contracts.ts          公共类型，与接口文档一致
    validation.ts         文本解析和参数检查
    simulate.ts           单算法与三算法比较入口
    algorithms/           FIFO、LRU、Clock 已实现
    index.ts              函数和类型的统一导出
  cases/                  预置输入
  ui/                     实验设置、单步轨迹和算法比较
  export/                 导出对象构造
  main.ts                 应用启动
  styles.css              桌面和移动端样式
tests/                    自动检查
experiments/              输入、原始输出和人工推演
llm/                      真实关键模型问答
individual/               个人分析
report/                   最终报告和PPT
项目文档/                  项目计划书、接口文档和类型参考
```

## 开发约定

1. 以[项目计划书](项目文档/题目二项目计划书.docx)和[接口文档](项目文档/题目二模块接口文档.docx)为准。
2. 公共类型从src/core/contracts.ts导入；真实函数在对应模块或src/core/index.ts中。项目文档/contracts.ts中的declare声明仅作接口参考。
3. 算法只接收数据、返回数据；从空页框开始，每一步保存独立快照并填写非空explanation，不修改输入。
4. 页框数组保持固定位置。初始规则版本为1.0，导出格式为1.1。
5. 解释由算法按实际状态生成。开关只控制文字显示，不参与计算，也不影响完整数据导出。
6. 单步轨迹与比较表共用当前步数。修改序列或页框数后回到第 0 步，切换算法保留进度。
7. 运行函数保留原名称和签名。增加字段前，先统一修改公共类型、接口文档和相关模块。
8. 每人给自己的算法增加测试，保存实际输出和人工核对材料。

## Git 协作

所有人直接在 `main` 开发、提交和推送，不使用 PR。开始修改前，以及本地提交后、推送前，统一同步远程：

```bash
git pull --rebase origin main
```

同步完成后用 `git push origin main` 推送。每次只提交一个小改动，不使用 `git merge`、`git pull --no-rebase` 或强制推送。日常命令和冲突处理见 [Git 协作规则](CONTRIBUTING.md)。

## 自动检查

每次推送到 `main` 后，[自动检查工作流](.github/workflows/check.yml)会安装依赖，并运行 `npm run check`，检查测试、类型和构建。也可在 GitHub 的 Actions 页面手动运行。

检查失败时打开对应日志，修复后正常提交并推送。自动检查在推送后运行，代码修改在本地提交前仍应执行 `npm run check`。

## 构建、部署与打包

运行 `npm run build` 和 `npm run preview` 可预览生产构建。提交包中的 `SOURCE_COMMIT` 记录了程序版本，解压后重新构建仍使用该编号。直接在 Git 仓库构建则默认记录当前提交编号。

线上版使用 GitHub Pages。在仓库的 Settings → Pages 选择 GitHub Actions，再到 Actions → [发布实验网页](.github/workflows/pages.yml) → Run workflow，选择 main 并填入上方完整程序提交编号。工作流先检查测试与构建，只发布 `dist/`。更新文档不会触发重新部署。

在仓库中使用 Python 3.10 或更高版本执行 `python scripts/package_submission.py`，按本次程序版本重新构建并生成课程压缩包。脚本只打包已纳入 Git 的课程材料，汇报用 PPT 放在 `report/` 并提交后可重新打包。演示和复现不依赖 Python。
