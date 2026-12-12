# 页面置换实验

操作系统课程实践题目二，五人协作。使用 Vite + TypeScript，浏览器内完成模拟。

支持 FIFO、LRU 和 Clock 的单步推演、同步比较和完整实验数据导出。

## 启动项目

使用 Node.js 24，在仓库根目录执行：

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

| 编号 | 姓名 | 主要修改位置 | 后续重点 |
|---|---|---|---|
| 1号 | 胡嘉 | src/core/algorithms/fifo.ts、src/core/validation.ts、src/core/simulate.ts | FIFO及解释、Belady对照、公共接口维护 |
| 2号 | 张自豪 | src/core/algorithms/lru.ts | LRU及解释、最近访问顺序、页框数对照 |
| 3号 | 姚志峰 | src/core/algorithms/clock.ts | Clock及解释、引用位、指针和扫描 |
| 4号 | 曹宇哲 | src/cases/、experiments/、report/ | 实验、手算、解释核对、PPT和汇报 |
| 5号 | 钱俊企（组长） | src/ui/、src/styles.css、src/export/、report/ | 单步与比较、Clock展示、解释开关、下载和部署；项目框架搭建；编写最终报告。 |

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

## 构建与提交材料

部署时执行 `npm run build`，发布 `dist` 目录。项目已设置相对资源路径，可部署为静态网页。

正式提交前填写组号、姓名、演示网址、仓库网址，并记录：

```bash
git rev-parse HEAD
```

该完整提交编号应与源码、线上程序和实验导出中的 `codeCommit` 对应。按课程要求整理 `report/`、`llm/` 和 `individual/` 中的材料。
