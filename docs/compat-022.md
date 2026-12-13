# 新宿主版本兼容复核:DSH 0.2.1-rc.5 → 0.2.2-rc.5

日期:2026-12-06。桌面端把 **0.2.2-rc.5** 下载到了更新器缓存
(`~/Library/Caches/@deepseek-aidsh-desktop-updater/pending/deepseek-harness-0.2.2-rc.5-mac-arm64.zip`)
但尚未安装(运行中的仍是 0.2.1-rc.5)。本仓库直接**从待安装包解出 app.asar 与 CLI** 做适配与验证,
不依赖重启宿主,也不改动正在运行的桌面端。

## 1. 版本与目标

| 项 | 旧 | 新 |
|---|---|---|
| CLI `--version` | 0.2.1-rc.5 | **0.2.2-rc.5** |
| asar 内 `dsh/package.json` version | 0.2.1-rc.5 | **0.2.2-rc.5** |
| asar 体积 | 182 MB | 210 MB |
| `@deepseek-ai/*` 包数 | 308 | **340** |

新版 asar/CLI 解到临时目录后,通过 `DSH_ASAR`(契约守卫)与 `DSH_BIN`(e2e)指向它运行,
所有门禁都在"新版宿主"上跑,而不是靠读 changelog 猜测。

## 2. 宿主包变化(与插件相关度排序)

**新增(32 个)**:`dsh-agent-team`(由 experimental 转正)、`dsh-computer-use` / `dsh-cua` / `dsh-cua-bundle` /
`dsh-experimental-cua-macos`、`dsh-action-cards` + `dsh-client-ui-action-cards`、`dsh-client-ui-context-menu`、
`dsh-client-ui-file-actions`、`dsh-client-ui-file-drag`、`dsh-client-ui-account-notifications`、
`dsh-client-ui-creation-recommendations` + `dsh-creation-recommendations`、`dsh-client-ui-plugin-recommendations`、
`dsh-deliverable-file-references`、`dsh-deepseek-chat-import`、`dsh-error`、`dsh-experimental-forge*`(4 个)、
`dsh-experimental-liveshare`、`dsh-experimental-client-ui-stats`。

**移除(8 个,均不影响本插件)**:`dsh-api-account-controller`、`dsh-deepseek-account-platform`、
`dsh-client-ui-deepseek-model-label-1017`、`dsh-office-to-pdf`、`dsh-experimental-agent-team` 系列(已转正)。

**与本插件直接相关的变化:无。** 新增包都是 agent-team / CUA / 卡片 / 右键菜单 / 推荐 / 导入等旁支能力;

- 官方客户端里**仍然没有**原生「回退 / 重新生成 / 编辑重发」(`rewind`、`regenerate`、`重新生成` 字样为 0),
  插件的核心价值不变;
- 官方仍未提供"按轮还原工作区文件"的能力(`dsh-session-checkpoint-policy` 只管持久化策略,
  `dsh-subagent-fork-in-process` 是子代理 fork,均与工作区还原无关)。

## 3. 依赖的宿主契约:全部仍在

H 组(host)7 条全 PASS:`webServer.register({kind:"prefix"})`、`connection.requestRejection`、
`sessionPersistence.open/stat`、`archiveSession`、`SessionForkRequest.atSeq`(inclusive)、
`SessionCreateRequest{workspaceId|cwd}`。

`snapshotEvents` / `ownEvents` / `eventAt` / `sessionPersistence` / `webServer` / `archiveSession` /
`deriveEventMessage` 在新 asar 中均仍有大量使用(官方自身还在用同步事件读取),**restore 不会降级**。

## 4. 客户端契约:语义未变,但 bundle 的**字面量风格变了**

0.2.2 的客户端 bundle 用模板字符串最小化,例如 `id:\`@deepseek-ai/dsh-client-ui-theme\``、
`renderSlot(\`conversation.chat.node\`, …)`。旧守卫只接受 `'` 与 `"`,于是 7 条检查全部误报 FAIL。
逐条核实后确认**语义完全一致**,并按新形状更新了守卫(不改插件代码):

| 检查 | 0.2.2-rc.5 的实际形状 | 结论 |
|---|---|---|
| C1 | `renderSlot(\`conversation.chat.node\`, routedOwner, {entryKey, hookContext, fallback})`,routedOwner 仍带 `node: routedNode` | ✅ 不变 |
| C2 | user 节点 `{kind:\`user\`, messageId:event.data.id, seq:event.seq, …}`;`chatNode(context,kind,anchorSeq,data,options={})` | ✅ 语义不变,`seq` 与 `kind` 之间多了 `messageId`,守卫放宽为 ≤160 字符任意间隔 |
| C3 | `event.surfaceOp === \`append\`` 仍在 `isAppendSurfaceEvent` 内 | ✅ 不变 |
| C4 | `renderSlot(\`conversation.input.left\`, {})`(slot 契约 `kind:list, scope:session` 不变) | ✅ 不变 |
| C5 | `assertDefinitionTarget` 仍与 `buildViewNode` 同生共死 | ✅ 不变 |
| C6 | `super(ctx, \`uiConversation\`)` | ✅ 不变 |
| C8 | `hooks:[\`session\`]`(内建 source)、`ctx.uiSession.provide({hooks:[\`chat\`], …})` | ✅ 不变 |
| C9 | 主题 token 注册 `name:\`--dsw-alias-bg-layer-1\``,`--dsw-alias-interactive-bg-hover` 仍在 | ✅ 不变 |

守卫改造(`scripts/check-runtime-contract.mjs`):

1. 引号类从 `["']` 统一扩到 `[\`"']` —— 同时覆盖 0.2.1(双引号)与 0.2.2(模板字符串)两种最小化风格;
2. C2 的正则不再要求 `kind` 与 `seq` 紧邻,允许中间出现 `messageId` 等字段;
3. 其余检查不变,仍然要求"契约点消失就 FAIL"。

改完后同一份守卫对**两个版本都是 17/17**:0.2.2-rc.5(as `DSH_ASAR` 指向新 asar)与 0.2.1-rc.5(当前运行的 app)。

## 5. 门禁结果(全部跑在 0.2.2-rc.5 上)

| 门禁 | 结果 |
|---|---|
| `scripts/test-host.mjs --strict` | **19/19** |
| `scripts/check-client-static.mjs --strict` | **PASS**(FAIL=0) |
| `scripts/check-runtime-contract.mjs --asar <0.2.2-rc.5>` | **17/17**(旧版同样 17/17) |
| `scripts/e2e-host.mjs`(`DSH_BIN` 指向新版 CLI) | **14/14**,boot 526 ms |
| `scripts/e2e-turn.mjs`(真机两轮对话) | **22/22**,检查点 turn1 `endSeq=19` / turn2 `endSeq=30`,HTTP restore 精确 |

结论:**插件在 0.2.2-rc.5 上无需改运行时代码**,本轮适配 = 守卫正则 + 文档 + 版本号。

## 6. 兼容范围

`package.json` 的 `engines.dsh` 保持 `>=0.2.1-rc.2 <0.3.0`。宿主的判定是
`semver.satisfies(runtimeVersion, range, { includePrerelease: true })`
(`dsh-app-boot/lib/index.js:1100`),因此 **0.2.2-rc.5 本就在范围内**,不需要为该版本放宽。

## 7. 安装到运行中的桌面实例(2026-12-06 实测)

桌面端重启后已是 **0.2.2-rc.5**。把插件装进**正在运行**的实例:

```bash
dsh plugin --profile desktop add github:xiaoyuyu6420/dsh-rewind
dsh plugin --profile desktop list   # @xiaoyuyu6420/dsh-rewind 0.2.1
```

结果:

- profile `dependencies` 与 `dsh.profile.bundles` 都登记成功(`@xiaoyuyu6420/dsh-rewind@0.2.1`);
- 应用侧**不需要重启**:宿主半区被插件管理器**热挂载**——安装后约 1 分钟,
  `~/.dsh/storages/dsh-rewind/session-<当前会话>/baseline.json` + 31 个 blob 自动出现,
  记录了工作区每个文件的 sha/大小(mtime 03:26,安装于 03:25);
- 客户端半区随页面刷新加载(宿主按 profile 的 `dsh.client` 声明重新生成 boot 清单)。

残留人工项:在 GUI 里点一次「↶ 回退到此」做端到端确认(自动化门禁覆盖宿主 API、
bundle 组合与解析、真实轮次与还原,但不点击真实 UI)。建议在**一次性测试会话**里试,
因为回退是分叉语义(原会话进归档)。

## 8. 追问:操作行不显示(0.2.2 真机 UI)——改用官方 turnTail 槽

现象(用户实测):输入栏里的工具按钮(📝 提示词 / ▶ 继续 / 🕘 历史 / ★ 收藏)正常出现,
但**每条提问下方的操作行完全不渲染**。

排查:

1. 宿主侧一切正常:会话照常建检查点(`~/.dsh/storages/dsh-rewind/session-*/baseline.json`)
   ——说明 host 半区已热挂载;
2. 客户端半区的 5 个 `conversation.input.left` 条目能渲染,说明 `apply()` 跑完了;
3. 旧实现的做法是**注册一个自定义 chat node**(`kind: "dsh-rewind-actions"`,
   由 `uiConversation.events.register` 定义 + `conversation.chat.node` keyed 槽渲染)。
   在 0.2.2 上该定义没有产出可渲染节点(宿主未报错,静默无行)。
4. 0.2.2 提供官方扩展点:
   - `conversation.chat.turnTail`(**list/session**,owner props `{ turn, seq, openFile }`)——
     渲染在每轮回答的官方操作区里,与官方「复制/反馈」按钮同一行;官方
     `deliverables` / `plan` / `schedule` / `action-cards` 都挂这里;
   - `conversation.chat.assistant-actions`(list/session,owner props `{ messageId }`)——
     单条 assistant 消息的动作。

修复(插件 0.2.2):

- 移除自定义 chat node 定义与 `conversation.chat.node` 槽注册;
- 改为注册 `conversation.chat.turnTail` 条目(id `dsh-rewind-actions`,order 100),
  组件从 owner props 的 `turn`/`seq` 反查该轮提问节点,再走原有的回退/重发/复制/收藏逻辑;
- `inject` 去掉已不再使用的 `uiConversation`;
- `engines.dsh` 收紧为 `>=0.2.2-rc.1 <0.3.0`(依赖 0.2.2 的 turnTail 槽);
- 契约守卫新增 **C11**:turnTail 槽的 key/kind/scope、owner props(`turn`/`seq`/`openFile`)、
  以及 chat 侧 `renderSlot("conversation.chat.turnTail", {turn, seq, openFile})` 的派发形状。

已知行为差异:操作行属于「轮次尾部」,在**本轮结束后**出现(进行中的轮次没有),
位置在回答下方而不是提问正下方——这是 DSH 官方的动作行位置。
