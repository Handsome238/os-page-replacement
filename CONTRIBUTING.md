# Git 协作规则

所有人直接在 `main` 开发、提交和推送，不建任务分支，不使用 PR。同步统一用 rebase：先取得远程的新提交，再把自己的提交接在后面。

## 每人首次配置

克隆后在仓库目录执行一次，使普通 `git pull` 也默认使用 rebase：

```bash
git config --local pull.rebase true
```

这项配置只影响当前电脑上的这个仓库，每位组员都需要设置。日常同步仍明确写出 `--rebase` 和目标分支。

## 开始修改前

先确认 `git status` 没有未提交的修改，再切换到 `main` 并同步：

```bash
git switch main
git pull --rebase origin main
```

同步前有未完成的修改时，可先用 `git stash push -u` 暂存，同步后用 `git stash pop` 恢复；恢复时出现冲突也要处理完再继续。

## 提交和推送

一个提交只做一件事，功能、修复和文档改动分别提交。以下以 FIFO 为例，文件路径按实际修改替换，相关测试和实验文件一起提交：

```bash
git status
git diff
npm run check
git add src/core/algorithms/fifo.ts
git diff --cached
git commit -m "feat: 实现 FIFO 页面置换"
git pull --rebase origin main
git push origin main
```

本地提交后、推送前都要同步一次，把其他人的新提交一并同步到本地。如果推送因远程有新提交而被拒绝，再执行 `git pull --rebase origin main`，处理冲突并检查后重新推送。

- 修改程序代码时运行 `npm run check`。同步后若带入代码变化或处理了代码冲突，推送前再运行一次；只改文档时检查内容和 `git diff --check` 即可。
- 提交说明用 `feat:`、`fix:`、`docs:`、`test:`、`ci:` 或 `chore:` 开头，后面写清具体改动。
- 不提交 `node_modules/`、`dist/`、临时文件和密钥；不要把他人未完成的修改一起提交。

推送后到 GitHub 的 Actions 页面查看“自动检查”结果。失败时查看日志，修复后新建提交并正常推送。

## 处理冲突

rebase 暂停时，查看 `git status`，编辑冲突文件并保留正确内容。将下面的占位路径替换为实际文件后执行，必要时重复：

```bash
git add <已解决的文件路径>
git rebase --continue
```

需要撤销本次 rebase 时执行 `git rebase --abort`。不要用 `git rebase --skip` 随意丢掉提交，也不要整份覆盖别人的改动。Word 文档发生冲突时，先保留双方文件，再把修改整理到同一份文档中。

## 共同约定

- 不使用 `git merge` 或 `git pull --no-rebase`，不产生 merge commit。
- 不使用 `git push --force` 或 `git push --force-with-lease`，不重写已推送到 `main` 的历史。
- 已推送的内容需要修正时，新建修复提交后正常推送。
- 同一份 Word 文档或公共接口需要多人修改时，先协调修改顺序，减少冲突。
