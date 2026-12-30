# dsh-rewind

[English](README.en.md) | 中文

给 DeepSeek Harness（DSH）加一个「回到这条提问之前重新来」的功能。每条提问下面多一排按钮，回退对话的时候可以顺手把 agent 在这之后改过的工作区文件一起还原。输入框旁边还多了一个「快捷」菜单：常用提示词、输入历史、一键继续、收藏跳转、休息提醒，以及复制本轮问答。

![回退确认](assets/screenshots/rollback-confirm.png)

和原地回退类插件不一样的地方：回退不改写当前会话，而是在这条提问之前分叉出一个新会话，原会话进归档。文件还原靠每轮结束时存的检查点（内容寻址，认 `.gitignore`），工作区不是 git 仓库也能用。分叉加文件还原这个组合别家也有，具体的重合和差别见[和其它回退插件的区别](#和其它回退插件的区别)。

适配 DSH 0.3.x，0.3.8 在 0.3.0-rc.5 上做过完整的真机测试。0.2.x 的宿主请继续用插件 0.2.2。每次宿主升级后的契约复核记录在 [docs/](docs/) 里：[0.2.1-rc.2 → rc.5](docs/compat-rc5.md)、[0.2.1-rc.5 → 0.2.2-rc.1](docs/compat-022rc1.md)。DSH 0.4 还没有适配，`engines.dsh` 目前限定在 `<0.4.0`。0.2.x 的宿主请继续用插件 0.2.2。每次宿主升级后的契约复核记录在 [docs/](docs/) 里：[0.2.1-rc.2 → rc.5](docs/compat-rc5.md)、[0.2.1-rc.5 → 0.2.2-rc.5](docs/compat-022.md)、[0.2.2-rc.5 → 0.3.0-rc.2](docs/compat-030.md)；0.3.8 的改动见 [docs/RELEASE.md](docs/RELEASE.md)。

## 截图

| 回退前先看会动几个文件 | 改完问题再发 |
|---|---|
| ![](assets/screenshots/rollback-confirm.png) | ![](assets/screenshots/edit-box.png) |
| 回退后：新会话接上历史，原问题回到输入框 | 输入框旁的「快捷 ▾」菜单 |
| ![](assets/screenshots/after-rollback.png) | ![](assets/screenshots/quick-menu.png) |
| 每条回答下方的按钮行 | |
| ![](assets/screenshots/turn-actions.png) | |

## 功能

从 0.3.5 起，按钮行并进了官方的助手消息操作行（宿主槽 `conversation.chat.assistant-actions`，和 👍👎/用量/时间在同一行，排在最后）。

### 每条回答下方的按钮

| 按钮 | 作用 |
|---|---|
| ↶ 回退到此 | 从这条提问之前分叉出新会话，原会话进归档。点下去先弹确认条，上面写着「将还原 N 个文件，删除 M 个」，「同时还原工作区文件」默认勾上，可以去掉 |
| ✎ 修改并重发 | 只有最后一条有。先弹出编辑框改问题，确认时选「回退到这条提问之前」或「不回退，直接发送」 |
| 🔁 重新生成 | 从这条之前分叉，把原问题再问一遍，不动文件 |
| 📋 复制 Markdown | 把这一轮的提问和回答复制成 Markdown |
| ⭐ 收藏 | 收藏或取消收藏这条消息，之后可以从输入框旁的列表跳回来 |

### 输入框旁的「快捷 ▾」菜单

- 常用提示词：本地存的短语，点一下填进输入框，可以编辑
- 继续：直接发一句「继续」
- 输入历史：从列表里选；输入框空着的时候按 ↑↓ 也能翻
- 收藏的轮次：列出收藏的消息，点一下跳到那一轮
- 休息提醒：运行时间长了提醒你休息，可以在菜单里开关

### Host 侧

- 每轮 `turn/end` 给工作区文件存一份检查点（内容寻址快照，跳过 `.git`、`node_modules` 这类目录，遵守 `.gitignore`）
- 每轮 `turn/start` 之前自动 git commit 一次（可选，默认开）
- 提供 restore API，按事件序号把工作区还原到某一轮

## 安装

npm 上还没有这个包，发布凭据的事见 [docs/RELEASE.md](docs/RELEASE.md)。目前从 GitHub 或 GitHub Release 里打包好的 `.tgz` 装，下载地址在 [Releases](https://github.com/xiaoyuyu6420/dsh-rewind/releases)（v0.3.8 起有 `dsh-rewind-0.3.8.tgz`）。

### 桌面端：插件管理器

DSH Desktop 的「设置 → 插件 → 添加插件」里填 GitHub 地址 `https://github.com/xiaoyuyu6420/dsh-rewind`，或者填下载好的 `dsh-rewind-0.3.8.tgz` 的本地路径。装完把 DeepSeek Harness 完全退出再打开。

### 命令行 / web profile

```bash
dsh plugin --profile web add github:xiaoyuyu6420/dsh-rewind                  # 跟随 main
dsh plugin --profile web add /abs/path/dsh-rewind-0.3.8.tgz                   # 固定版本
# npm 发布后：dsh plugin --profile web add @xiaoyuyu6420/dsh-rewind
```

仓库里的 `install.sh` 把这几种方式包了一层，会自动找 Desktop 自带的 CLI（也可以用 `DSH_CLI=/path/to/dsh` 指定）：

```bash
./install.sh                  # 默认 desktop profile，从 GitHub 装
./install.sh --npm            # 从 npm 装（npm 发布后可用）
./install.sh --tarball FILE   # 从本地 .tgz 装
./install.sh --link           # 开发用：link 本目录，改完源码重启就生效
./install.sh --uninstall      # 卸载
PROFILE=web ./install.sh      # 换 profile（默认 desktop）
```

开发的时候用 `--link`（也就是 `link:` 依赖）。pnpm 的 `file:` 依赖是复制一份而不是软链，改完源码得重新 add。桌面端运行期间不要用命令行改 profile，宿主持着锁，会报 `timed out waiting for the writer lock`。`headless` profile 用不了这个插件，因为它 inject 了 `webServer` 和 `connection`，headless 没有这两个服务。

更多安装、配置和排错说明见 [docs/INSTALL.md](docs/INSTALL.md)。

npm 上有个无作用域的 `dsh-rewind`（作者 l-dot，2026-08 之后没再更新），跟这个项目没关系。它 inject 的 `conversationEvents` 服务在 DSH 0.2.1 里已经不存在了，装在新版宿主上不会生效。本项目的包名带作用域，是 `@xiaoyuyu6420/dsh-rewind`，仓库在 [xiaoyuyu6420/dsh-rewind](https://github.com/xiaoyuyu6420/dsh-rewind)。

发版渠道和当前状态见 [docs/RELEASE.md](docs/RELEASE.md)。

## 验证

在 DSH 0.3.0-rc.5（macOS arm64）上跑过 0.3.8 的全部测试，都通过了。0.2.x 的记录在 [docs/compat-022.md](docs/compat-022.md)。

| 测试 | 命令 | 结果 |
|---|---|---|
| Host 单测 | `node scripts/test-host.mjs --strict` | 20/20（快照、还原、鉴权、git 自动提交、并发、blob 预算） |
| 真机启动冒烟 | `node scripts/e2e-host.mjs` | 14/14（隔离 DSH_HOME、装 tarball、启动、client bundle、API 的 401/405/404） |
| 真机两轮对话 | `node scripts/e2e-turn.mjs` | 22/22（隔离 home 加一个本地假模型端点，真实跑两轮对话，检查点落盘，HTTP restore 把文件还原回去；见 [docs/e2e-turn.md](docs/e2e-turn.md)） |
| Client 静态检查 | `node scripts/check-client-static.mjs --strict` | PASS（`ctx.<service>` 的访问和 `inject` 声明一致，bundle 能在沙箱里加载并 apply） |
| 宿主契约检查 | `node scripts/check-runtime-contract.mjs` | 18/18（`DSH_ASAR` 可以指向任意版本的 asar；升级 DSH 之后先跑这个，见 [docs/runtime-contract.md](docs/runtime-contract.md)） |
| GUI 走查（0.3.8） | 临时 CDP 脚本，不算正式门禁 | 两轮对话出按钮行；点 ↶ 预览「将还原 1 个文件，删除 1 个」；确认后文件还原、原会话归档、新会话回填原问题；控制台 0 个错误 |

测试都用临时的 `DSH_HOME`，不会碰真实的 `~/.dsh`。环境里没有 `dsh`、`pnpm` 或网络时，e2e 会直接报 SKIP。

## 配置

Host 配置文件在 `~/.dsh/storages/dsh-rewind/config.json`：

```json
{
  "enabled": true,
  "gitAutoCommit": true,
  "gitCommitPrefix": "dsh: checkpoint before turn"
}
```

- `enabled: false`：关掉文件检查点
- `gitAutoCommit: false`：关掉每轮前的自动 git commit。自动 commit 只在会话工作区就是 git 仓库根目录时才会执行，遇到 merge、rebase、cherry-pick 这类进行中的状态会跳过
- 还可以调 `ignoreNames`、`ignorePatterns`、`trackSizeCap`、`blobSizeCap`、`maxFiles`、`maxTotalBlobBytes`、`enableGitignore`

客户端这边存在浏览器的 localStorage 里：

- `dsh-rewind.phrases`：常用提示词
- `dsh-rewind.restIntervalMs`：休息提醒间隔，默认 45 分钟
- `dsh-rewind.history.<sessionId>` 和 `dsh-rewind.stars.<sessionId>`：输入历史和收藏

## 和其它回退插件的区别

DSH 插件列表里已经有十几个回退类插件。下表左边是本插件，右边是「原地改写当前会话」那一类，也就是用户最多的做法。

| | 本插件 | 原地回退类 |
|---|---|---|
| 对话 | 在这条提问之前分叉出新会话，原会话进归档，历史不动 | 原地改写或截断当前会话 |
| 文件 | 每轮结束存一份内容寻址检查点（认 `.gitignore`），还原时只回写这一轮改过的文件、删掉这一轮新建的文件。工作区不是 git 仓库也能用 | 靠 git stash、commit 或 worktree，或者整目录拷贝 |
| 还原之前 | 确认条先告诉你「将还原 N 个文件，删除 M 个」 | 多数直接执行 |
| git | 可选：每轮开始前自动 commit 一次。只在会话工作区就是仓库根目录、且不在 merge 或 rebase 中时执行；默认开，可以关 | 多数没有 |
| 其它 | 输入框旁的「快捷 ▾」菜单 | 多数只做回退 |

分叉加文件还原的组合不是本插件独有。`PerryLink/dsh-checkpoint-rewind` 和 `Anionex/dsh-turn-rewind` 也分叉会话并还原文件，而且功能更多（设置页、逐文件勾选、diff、每次工具调用前快照）。本插件和它们相比只有几点不同：检查点按轮存而不是按工具调用存；没有设置页，就一个确认条；零依赖；多一个可选的每轮前 git 自动提交（`yamingmou/dsh-retrace` 也有自动提交）；另外附带输入框旁的「快捷 ▾」菜单。如果你需要逐文件挑选恢复或看 diff，选那两个更合适。



## 已知限制

- 还原会删文件。检查点之后手工新建、又没被忽略规则排除的文件会被删掉，而且没有「撤销上一次还原」。确认条会先预览受影响的文件数，但预览和执行之间工作区又变了的话，以执行时为准。重要工作区先提交或备份，或者临时把 `enabled` 设成 `false`。
- 大于 `blobSizeCap`（默认 1MB）的文件只记指纹不存内容，还原时会跳过，结果里计入 `skipped`。
- 会话工作区是 `$DSH_HOME` 的祖先目录（比如整个 home 目录）时不跟踪，避免把 `~/.dsh` 连同里面的凭据一起存进快照。
- 按钮行挂在官方的助手消息操作行（`conversation.chat.assistant-actions`，`order:999` 排在最后），所以本轮结束后才出现，进行中的轮次没有。
- 输入历史和收藏存在浏览器本地，按会话保存。回退或分叉之后轮次号会重排，旧收藏可能指向另一轮。
- 宿主重启之后的冷会话，还原依赖 session 持久化日志，需要插件在这个会话存活期间建过检查点。
- 快照存在 `~/.dsh/storages/dsh-rewind/`，按 `maxTotalBlobBytes` 限额淘汰。如果会话工作区里有带凭据的目录（比如把默认工作区设在 home 目录下），这些文件也会进快照。用 `ignoreNames` 或 `ignorePatterns` 排除掉，或者别把敏感目录当会话工作区。
- 按钮行和确认条是 `position: fixed` 的悬浮层，跟着锚点定位。宿主页面如果有带 transform 或滤镜的祖先元素，位置可能会偏，目前的宿主版本没遇到。
- 只在 web 和 desktop profile 下生效。插件 inject 了 `webServer` 和 `connection`（还原走 HTTP 接口），`headless` profile 没有这两个服务，插件不会 apply。`dsh --profile headless` 下没有检查点是正常的。

## 崩溃处理

DSH 的槽位机制是：渲染函数里只要有未捕获的异常，宿主就记一条 `slot entry crashed in '<slot>'`，然后把那个槽位整块清空。所以这个插件按「崩了也只崩自己这一块」来写：

- 每个槽位入口包一层 React error boundary，出错就卸载子树、渲染 `null`
- 快照计算都走 `safeCompute`，出异常就返回降级值
- 异步流程都走 `runGuarded`，出异常就返回统一结果，不再往外抛
- DOM 访问都走 `safeDom`
- 鉴权拿不到时按 fail-closed 处理，返回 503，不放行

最坏的情况是某个槽位悄悄消失，控制台多一条 `[dsh-rewind] slot entry crashed`，不会白屏，也不影响其它插件。

## 目录

```
dsh-rewind/
  index.js            Host 半区：文件检查点、git 自动提交、restore API
  client.js           Client 半区：槽位 UI、按钮、快捷菜单
  cordis.patch.yml    Loader 插入的插件行
  package.json        dsh.bundle.patch + dsh.client
  install.sh          安装、卸载到 desktop profile（link 是开发用）
  locale/*.json       插件显示名和描述（中英）
  scripts/            测试脚本：Host 单测、真机启动冒烟、Client 静态检查、宿主契约检查
  docs/               安装指南、契约审计、修复记录、测试报告、版本兼容复核、运行时契约
  icon.svg            包图标
  assets/             市场用的素材：icon-180.png 和 screenshots/ 下的 5 张截图
  screenshots.json    插件市场读取的截图清单
  .github/workflows/  release.yml 在打 tag 时打包 tarball 并创建 GitHub Release
```

## License

MIT，见 [LICENSE](LICENSE)
