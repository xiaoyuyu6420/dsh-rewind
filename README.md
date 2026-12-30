# dsh-rewind

[English](README.en.md) | 中文

为 DeepSeek Harness（DSH）界面补上「回到这条提问之前重新来」的能力：
每条提问旁挂一排快捷控件，回退对话时**可选**把这个提问之后 agent 改过的工作区文件一起还原；
另带一个「快捷」菜单（常用提示词 / 输入历史 ↑↓ / 一键「继续」 / 收藏跳转 / 休息提醒）与复制本轮问答。

![回退确认条：悬浮在操作行下方，先预览将还原/删除几个文件](assets/screenshots/rollback-confirm.png)

**一句话的差异点**：回退是「**从这条提问之前分叉新会话、原会话归档**」，不改写历史；文件还原用**按轮内容寻址（CAS）检查点**，尊重 `.gitignore`、不依赖 git 仓库；还可选在每轮前自动 git 提交；另外附一套**输入框「快捷 ▾」工作台**。详见[和同类回退插件怎么选](#和同类回退插件怎么选)。

适配 **DSH 0.3.x**（0.3.8 在 **0.3.0-rc.5** 上完成真机验收；0.2.x 宿主请继续用插件 0.2.2，历史记录见 [docs/](docs/)）。
宿主升级的逐条契约复核：[0.2.1-rc.2 → rc.5](docs/compat-rc5.md)、[0.2.1-rc.5 → 0.2.2-rc.5](docs/compat-022.md)、[0.2.2-rc.5 → 0.3.0-rc.2](docs/compat-030.md)；0.3.8 在 0.3.0-rc.5 上的复验与修复见 [docs/RELEASE.md](docs/RELEASE.md) 与 [docs/compat-rc5.md](docs/compat-rc5.md)。

## 截图

| 回退确认：先预览「将还原 N 个文件，删除 M 个」 | 修改并重发：编辑框浮在操作行下方 |
|---|---|
| ![](assets/screenshots/rollback-confirm.png) | ![](assets/screenshots/edit-box.png) |
| 回退后：分叉新会话继承历史并回填原提问 | 输入框「快捷 ▾」菜单 |
| ![](assets/screenshots/after-rollback.png) | ![](assets/screenshots/quick-menu.png) |
| 两轮对话后的助手消息操作行（↶ ✎ 🔁 📋 ⭐ 排在官方操作行末尾） | |
| ![](assets/screenshots/turn-actions.png) | |

## 功能

> 0.3.5 起,操作行并进官方**助手消息操作行**(宿主槽 `conversation.chat.assistant-actions`,和 👍👎/用量/时间同一行、排在最后)。

### 每轮问答下方的操作行

| 控件 | 作用 |
|---|---|
| ↶ 回退到此 | 从这条提问**之前**分叉出新会话，原会话移入归档（不改写历史）；弹确认条，先 dryRun 预览「将还原 N 个文件，删除 M 个」，带「是否同时还原工作区文件」勾选（默认勾） |
| ✎ 修改并重发 | 仅最后一条：先弹出编辑框改文字；确认时可选「回退到这条提问之前（分叉新会话）」或「不回退，直接发送修改后的文字」 |
| 🔁 重新生成 | 从这条之前分叉 + 原样重问一遍（保留文件、不还原） |
| 📋 复制 Markdown | 一键复制「这一轮的提问 + 回答」为 Markdown |
| ⭐ 收藏 | 收藏/取消收藏这条消息，可在输入框旁列表跳转回去 |

### 输入框左侧:一个「快捷 ▾」菜单

输入框左侧只有一个带文字的 **快捷 ▾** 按钮(不再是一排无标签小图标),点开菜单每项都有中文标签:

- **常用提示词**:本地保存的短语,点一下填入输入框,可编辑
- **继续**:一键发「继续」
- **输入历史**:列表选择;**空输入框里按 ↑↓ 仍可直接翻历史**
- **收藏的轮次**:列出收藏消息,点击跳回那一轮
- **休息提醒**:长时间运行时提示休息(可在菜单里开/关)

### Host 侧

- 每轮 `turn/end` 记录工作区文件检查点（CAS 内容寻址快照，忽略 `.git`/`node_modules` 等，遵守 `.gitignore`）
- 每轮 `turn/start` 前**自动 git 提交**（可选，默认开）作为额外保险
- 提供 restore API，按事件序号把工作区还原到指定轮次

## 安装

> ⚠️ **npm 尚未发布**（发布凭据待恢复，见 [docs/RELEASE.md](docs/RELEASE.md)）。目前请用 **GitHub 源** 或 **GitHub Release 的预构建 `.tgz`** 安装；入口在
> [Releases](https://github.com/xiaoyuyu6420/dsh-rewind/releases)（`v0.3.8` 起提供 `dsh-rewind-0.3.8.tgz`）。

### 桌面端:插件管理器(推荐)

DSH Desktop **设置 → 插件 → 添加插件**,输入 GitHub 地址 `https://github.com/xiaoyuyu6420/dsh-rewind`,
或 Release 里下载的 `dsh-rewind-0.3.8.tgz` 的本地绝对路径。
装完完全退出并重启 DeepSeek Harness。

### 命令行 / Web profile

```bash
dsh plugin --profile web add github:xiaoyuyu6420/dsh-rewind                  # GitHub(跟随 main)
dsh plugin --profile web add /abs/path/dsh-rewind-0.3.8.tgz                   # Release 预构建 tarball
# npm 发布后：dsh plugin --profile web add @xiaoyuyu6420/dsh-rewind
```

本仓库的 `install.sh` 把各种渠道包了一层(自动定位 Desktop 内置 CLI,可用
`DSH_CLI=/path/to/dsh` 指定):

```bash
./install.sh                  # 默认 desktop profile,从 GitHub 安装
./install.sh --npm            # 从 npm 安装(npm 发布后可用)
./install.sh --tarball FILE    # 从本地 .tgz 安装
./install.sh --link           # 开发态:link 本目录,改完源码重启即生效
./install.sh --uninstall      # 卸载
PROFILE=web ./install.sh      # 换 profile(默认 desktop)
```

> ⚠️ 开发态请用 `--link`(即 `link:` 依赖):pnpm 的 `file:` 依赖是**复制**而非软链,
> 改完源码必须重新 add。桌面端运行期间不要用命令行改 profile(宿主持锁,会报
> `timed out waiting for the writer lock`)。
> `headless` profile 不适用(插件 inject `webServer`/`connection`,headless 没有这两个服务)。

完整安装/配置/排错见 [docs/INSTALL.md](docs/INSTALL.md)。
> ℹ️ **与 npm 上同名包无关**:npm 有一个无作用域的 `dsh-rewind`(作者 l-dot,2026-08 后停更;
> 它注入的 `conversationEvents` 服务在 DSH 0.2.1 已不存在,装在新版宿主上不会生效)。
> 本项目的包名是带作用域的 `@xiaoyuyu6420/dsh-rewind`,仓库是 [xiaoyuyu6420/dsh-rewind](https://github.com/xiaoyuyu6420/dsh-rewind)。
> 两者实现不同:本项目用内联按钮 + 按轮 CAS 检查点精确还原 + 分叉新会话;详见 [docs/RELEASE.md](docs/RELEASE.md)。

发版渠道与当前状态(npm / GitHub / tarball)见 [docs/RELEASE.md](docs/RELEASE.md)。

## 验证

在 DSH **0.3.0-rc.5**（macOS arm64，0.3.8 验收）上全绿，0.2.x 记录见 [docs/compat-022.md](docs/compat-022.md)：

| 门禁 | 命令 | 结果 |
|---|---|---|
| Host 半区单测 | `node scripts/test-host.mjs --strict` | **20/20**（快照/还原/鉴权/git 自动提交/并发/blob 预算） |
| 真机 boot 冒烟 | `node scripts/e2e-host.mjs` | **14/14**（隔离 DSH_HOME、tarball 安装、boot 200、client bundle、API/401/405/404） |
| 真机轮次闭环 | `node scripts/e2e-turn.mjs` | **22/22**（隔离 home + 本地假模型端点 → **真实两轮对话** → 检查点落盘 → HTTP restore 精确还原文件；见 [docs/e2e-turn.md](docs/e2e-turn.md)） |
| Client 静态守护 | `node scripts/check-client-static.mjs --strict` | **PASS**（`ctx.<service>` 访问与 `inject` 一致、bundle 可在沙箱加载并 apply） |
| 宿主契约守卫 | `node scripts/check-runtime-contract.mjs` | **18/18 PASS**（`DSH_ASAR` 可指向任意版本 asar）（依赖的宿主/客户端契约点，**升级 DSH 后先跑这个**；见 [docs/runtime-contract.md](docs/runtime-contract.md)） |
| 真机 GUI 走查（0.3.8） | 临时 CDP 脚本（非公共门禁） | 两轮对话出操作行；点 ↶ 预览「将还原 1 个文件，删除 1 个」；确认后文件还原 + 原会话归档 + 新会话回填原提问；控制台 0 错误 |

测试都用临时 `DSH_HOME`，不会碰真实 `~/.dsh`；环境缺 `dsh`/`pnpm`/网络时 e2e 会明确 SKIP。

## 配置

Host 配置：`~/.dsh/storages/dsh-rewind/config.json`

```json
{
  "enabled": true,
  "gitAutoCommit": true,
  "gitCommitPrefix": "dsh: checkpoint before turn"
}
```

- `enabled: false` — 关闭文件检查点
- `gitAutoCommit: false` — 关闭每轮前自动 git 提交
  （自动提交只在「会话工作区 == git 仓库根」时执行，且遇到 merge/rebase/cherry-pick 等状态会跳过）
- 也可调 `ignoreNames` / `ignorePatterns` / `trackSizeCap` / `blobSizeCap` / `maxFiles` / `maxTotalBlobBytes` / `enableGitignore`

客户端（浏览器 localStorage）：

- `dsh-rewind.phrases` — 常用提示词
- `dsh-rewind.restIntervalMs` — 休息提醒间隔（默认 45 分钟）
- `dsh-rewind.history.<sessionId>` / `dsh-rewind.stars.<sessionId>` — 输入历史与收藏

## 和同类回退插件怎么选

DSH 插件列表里「回退 / 回滚」类插件已有多个候选（原地回退、git 快照、Change Ledger 等）。下面只按**可核对的功能形态**对照，帮助你按需挑选（不是评测，其它插件的细节以其文档为准）：

| 维度 | 本插件 | 常见的其它做法 |
|---|---|---|
| 对话怎么「退」 | 从这条提问**之前分叉新会话**，原会话**移入归档**（不删、不改写原会话历史） | 原地改写/截断当前会话 |
| 文件怎么还原 | **按轮内容寻址（CAS）检查点**：每个 `turn/end` 对工作区做一次内容寻址快照（`.gitignore` 生效）；还原时只回写该轮改过的文件、删除该轮新增的文件；**非 git 工作区同样可用** | 依赖 git stash / commit / 工作树，或整目录拷贝 |
| 额外保险 | 可选：每个 `turn/start` 前对脏工作区**自动 git 提交**（仅当工作区 == 仓库根且不在 merge/rebase 等状态时；默认开，可关） | — |
| 还原前可预期 | 确认条先 **dryRun 预览**「将还原 N 个文件，删除 M 个」，再确认执行 | 直接执行 |
| 附带能力 | 输入框「**快捷 ▾**」工作台：常用提示词、输入历史 ↑↓、一键继续、收藏跳转、复制本轮 Markdown、休息提醒 | 多数只做回退单一功能 |

适合：想保留可追溯的历史线（原会话不被改写）、工作区不是 git 仓库或不想被自动提交打扰、顺带想要输入框效率工具的场景。
如果你要的是「原地改写当前会话、不新开分支」，请选那类插件。

## 已知限制

- **还原是破坏性的**：检查点之后手工新建、且未被忽略规则排除的文件会被删除；没有「撤销上一次还原」。确认条会先 dryRun 预览受影响文件数，但预览与执行之间若工作区又变，仍以执行时为准。
  重要工作区建议先提交/备份，或临时把 `enabled` 设为 `false`。
- 大于 `blobSizeCap`（默认 1MB）的文件只记录指纹不存内容，还原时会跳过并在结果里计入 `skipped`。
- 当会话工作区是 `$DSH_HOME` 的祖先（例如整个 home 目录）时**不跟踪**，避免把 `~/.dsh`（含凭据）纳入快照。
- 操作行并进官方**助手消息操作行**（`conversation.chat.assistant-actions` 槽，与 👍👎/用量/时间同一行，`order:999` 排在最后），**本轮结束后**出现；进行中的轮次没有。
- 输入历史/收藏存在浏览器本地并按会话保存；回退/分叉后轮次号会重排，旧收藏可能指向别的轮。
- 冷会话（宿主重启后）还原依赖 session 持久化日志，需插件在会话存活期间已建立检查点。
- 快照存放在 `~/.dsh/storages/dsh-rewind/`（内容寻址 blobs，按 `maxTotalBlobBytes` 限额淘汰）。如果会话工作区包含含凭据的目录（例如把"默认工作区"设在 home 下），这些文件也会被纳入快照——请用 `ignoreNames`/`ignorePatterns` 排除，或不要把敏感目录当作会话工作区。
- 操作行/确认条是 `position: fixed` 悬浮层，跟随锚点定位；宿主页面若引入 transform/滤镜祖先，位置可能偏移（当前版本宿主未出现）。
- 只作用于 **web / desktop** profile：插件 inject 了 `webServer` 与 `connection`（还原走 HTTP 接口），
  `headless` profile 没有这两个服务，插件不会 apply —— `dsh --profile headless` 下没有检查点属预期行为。

## 崩溃安全（很重要）

DSH 的槽位机制是：渲染函数里任何未捕获异常都会让宿主记录
`slot entry crashed in '<slot>'` 并把那个槽位整块清空。本插件按「让崩溃在结构上不可能」设计：

- 每个槽位入口包一层 **React error boundary**，崩了就卸载子树、渲染 `null`
- 所有快照计算走 `safeCompute`（异常→降级值）
- 所有异步流程走 `runGuarded`（异常→统一结果，不抛出）
- 所有 DOM 访问走 `safeDom`
- 鉴权缺失时 **fail-closed**（返回 503 而不是放行）

最坏情况：某个槽位静默消失 + console 一条 `[dsh-rewind] slot entry crashed`，
不会白屏，也不会连累其它插件。

## 目录

```
dsh-rewind/
  index.js          Host 半区：文件检查点、git 自动提交、restore API
  client.js         Client 半区：槽位 UI、快捷控件、心情
  cordis.patch.yml  Loader 插入的插件行
  package.json      dsh.bundle.patch + dsh.client
  install.sh        安装/卸载到 desktop profile（link: 开发态）
  locale/*.json     插件显示名与描述（中英）
  scripts/          验证脚本（Host 单测、真机 boot 冒烟、Client 静态守护、宿主契约守卫）
  docs/             INSTALL 安装指南、契约审计、修复记录、测试报告、最终验收、版本兼容复核、运行时契约
  icon.svg          包图标（矢量，DSH Desktop 插件管理器用）
  assets/           店面素材：icon-180.png（180x180 位图图标）、screenshots/*.png（5 张真机截图）
  screenshots.json  插件市场（dsh-market 等）读取的截图清单
  .github/workflows/ release.yml（tag 触发：打包 tarball 并创建 GitHub Release）
```

## License

MIT — 见 [LICENSE](LICENSE)
