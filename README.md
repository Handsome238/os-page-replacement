# 页面置换实验

操作系统课程实践题目二，五人协作。使用 Vite + TypeScript，浏览器内完成模拟。

这是可启动、可构建的初始框架。FIFO、LRU、Clock目前是待实现入口，点击运行会明确提示“算法尚未接入”，不会生成预填实验结果。

## 启动项目

使用 Node.js 24，在仓库根目录执行：

```bash
npm ci
npm run dev
```

打开 http://127.0.0.1:5173/。Windows PowerShell如果提示禁止运行脚本，可将命令中的npm写成npm.cmd。

```bash
npm run check
npm run build
npm run preview
```

- `npm run check`：运行测试、类型检查和生产构建。
- `npm run build`：生成dist目录。
- `npm run preview`：在http://127.0.0.1:4173/预览构建结果。
- `npm run test:watch`：开发时持续运行测试。

工程用法可查阅[Vite文档](https://vite.dev/guide/)和[Vitest文档](https://vitest.dev/guide/)。

## 已准备好的部分

- 工程配置、依赖锁文件、基础页面和移动端布局。
- 公共类型、输入解析、参数校验、单算法入口和三算法比较入口。
- E01至E05预置输入，其中E04分为3页框和4页框两个案例。
- 单算法试跑入口、最终页框展示、结果比较区域。
- “显示解释”开关，默认关闭；重置、改输入、切换算法时保留选择，刷新后关闭。
- 完整JSON导出对象的构造函数，保留所有轨迹和解释字段。

后续需要完成：三个算法、逐步展示、Clock内部状态与扫描展示、一键比较、文件下载、真实实验材料和最终部署。

当前测试覆盖公共输入校验，不能据此认定三个算法已通过验收。

## 五项抽签任务

全组五人一起抽签，组长也参与。抽签后填写姓名。

| 编号 | 姓名 | 主要修改位置 | 后续重点 |
|---|---|---|---|
| 1号 | 待填写 | src/core/algorithms/fifo.ts、src/core/validation.ts、src/core/simulate.ts | FIFO及解释、Belady对照、公共接口维护 |
| 2号 | 待填写 | src/core/algorithms/lru.ts | LRU及解释、最近访问顺序、页框数对照 |
| 3号 | 待填写 | src/core/algorithms/clock.ts | Clock及解释、引用位、指针和扫描 |
| 4号 | 待填写 | src/cases/、experiments/、report/ | 实验、手算、解释核对、PPT和汇报 |
| 5号 | 待填写 | src/ui/、src/styles.css、src/export/ | 单步与比较、Clock展示、解释开关接入逐步状态、下载和部署 |

组长额外职责：初始项目框架搭建；汇总编写最终报告。

## 目录

```text
src/
  core/
    contracts.ts          公共类型，与接口文档一致
    validation.ts         文本解析和参数检查
    simulate.ts           单算法与三算法比较入口
    algorithms/           FIFO、LRU、Clock待实现模块
    index.ts              函数和类型的统一导出
  cases/                  预置输入
  ui/                     页面入口，继续接入完整交互
  export/                 导出对象构造
  main.ts                 应用启动
  styles.css              基础样式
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
6. 现有页面先支持逐个算法试跑；各算法可独立接入。5号后续按接口文档接入共享cursor的单步与比较。
7. 运行函数保留原名称和签名。增加字段前，先统一修改公共类型、接口文档和相关模块。
8. 每人给自己的算法增加测试，保存实际输出和人工核对材料。

## 上传到GitHub

本地已经有Git提交记录。先在GitHub创建一个**空仓库**，不要额外初始化README、.gitignore或许可证。

将下面的地址替换为你新建仓库的地址，在项目根目录执行：

```bash
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

这样会保留本地分段提交记录。具体步骤也可参考[GitHub官方说明](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github?platform=windows)。

组员从该仓库克隆，分别建分支，例如feat/fifo、feat/lru、feat/clock、feat/experiments、feat/ui。

一个小改动验证通过后再提交，例如：

```bash
git switch -c feat/fifo
npm run check
git add src/core/algorithms/fifo.ts
git commit -m "feat: 实现FIFO页面置换"
git push -u origin feat/fifo
```

新增测试和实验文件也要加入本次提交。分支创建命令只需执行一次；后续保持小范围提交，再通过Pull Request合并。

## 构建与提交材料

部署时使用npm run build，发布dist目录；代码仓库根目录就是构建根目录。Vite已设置相对资源路径，可部署为静态网页。托管配置可参考[Vite部署文档](https://vite.dev/guide/static-deploy.html)。

正式提交前填写组号、姓名、演示网址、仓库网址，并记录：

```bash
git rev-parse HEAD
```

该完整提交编号应与源码、线上程序和实验导出中的codeCommit对应。report、llm和individual中的材料按课程要求整理，真实实验记录完成后再进行项目验收。
