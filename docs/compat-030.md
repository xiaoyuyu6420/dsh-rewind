# 新宿主版本适配:DSH 0.2.2-rc.5 → 0.3.0-rc.2

日期:2026-12-20。桌面向上升级到了 **0.3.0-rc.2**(minor 列车跳变),升级后
`@xiaoyuyu6420/dsh-rewind` 0.2.2 从 `dsh.profile.bundles` 里**消失**了(用户看不到插件)。
本轮共修三处,发布 **0.3.0**。

## 1. 为什么被移除:`engines.dsh` 的预发布语义

升级前 `engines.dsh = ">=0.2.2-rc.1 <0.3.0"`。

| 判定方式 | 0.3.0-rc.2 是否满足 |
|---|---|
| `semver.satisfies(v, range, { includePrerelease: true })`(启动时 `dsh-app-boot`) | ✅ 是 |
| `semver.satisfies(v, range)`(默认模式,升级/安装时的兼容检查) | ❌ **否** |

`<0.3.0` 不包含 0.3.0 的预发布版:默认模式下没有 [0,3,0] 元组带预发布比较符的区间就拒绝它。
兼容检查用默认模式,于是升级时判「不兼容」并把 bundle 从 `dsh.profile.bundles` 里摘掉。

**修复**:`engines.dsh = ">=0.3.0-rc.1 <0.4.0"` —— 两种模式都满足,且覆盖整个 0.3.x 列车。

## 2. 宿主契约 H1:Session 事件读取搬家 + `readEvents()` 成为首选

- 运行时 `Session` 类从 `dsh-session` 搬到 **`dsh-session-store`**;事件数据视图在 **`dsh-session-data`**。
- `snapshotEvents()` / `ownEvents()` / `eventAt()` 仍在(`@deprecated`,注释写明 *new calls are prohibited*),
  新增首选的异步 **`readEvents(fromSeq?, toSeqExclusive?)`**,返回 `Promise<readonly SessionEvent[]>`。
- 插件改动:`liveEventsOf()` 改 async,优先 `live.readonlyView().readEvents()`,
  再退回 `snapshotEvents()` / `ownEvents()` / `.events`。
- 守卫改动:H1 改为检查 `dsh-session-store` / `dsh-session-data` 的四个方法(`readEvents` 必检)。

## 3. 宿主契约 H3:`connection.requestRejection` 移除,WebServer 路由默认要求认证

指南 `v0.2.2-rc.2/connection-page-peer`:

> Connection 移除 …`requestRejection`…;WebServer 注册新增 `auth: 'anonymous' | 'required' | 'deny'`,
> 默认 `required`;HTTP 与 upgrade handler 通过可选末尾参数接收准入 Peer。

0.3.0 的真实代码(`dsh-host-webserver`):

```js
authPolicy(auth, request) { return typeof auth === "function" ? auth(request) : auth ?? "required"; }
// authorize(): webserver/authorize waterfall → 无 peer 且 required → deny 503
// 通过后: await responder.handler(req, res, admission.peer)
```

插件改动:
- 删掉手写的 `connection.requestRejection(req)` 闸门;路由注册显式写 `auth: "required"`;
- handler 签名改为 `async (req, res, peer)`,并保留 fail-closed:`peer` 缺失 → `503 unavailable`;
- `inject` 去掉不再使用的 `connection`(`["webServer", "sessions"]`)。
- 未认证请求现在由宿主在进入 handler 前拦掉,`e2e-host` 真机断言仍是 **401**。

守卫改动:H3 改为检查 `auth ?? "required"`、`webserver/authorize` waterfall、
`policy === "required" && admission.peer === void 0`、`handler(req, res, admission.peer)`、`connection.admit(request)`。

## 4. 客户端契约 C1–C11:全部通过,无需改代码

0.3.0 的客户端变化(React 18→19、`ui-slots`/`ui-primitives`/`ui-dockkit` 改 immediately 动态包、
hoc 层 `[data-slot-children]` 出口等)不触及本插件:

- 插件只用 `react` 的 `createElement` / hooks / `Component` 子类(无 ReactDOM.render、无 findDOMNode、无字符串 ref);
- 不 import 那三个动态包;
- 操作行 0.3.0 时先挂 `conversation.chat.turnTail`;随后 0.3.1 按用户反馈并入官方消息操作行 `conversation.chat.assistant-actions`(见 §8)。输入框工具区仍挂 `conversation.input.left`(C4/C11 通过)。

## 5. 门禁(全部跑在 0.3.0-rc.2 上)

| 门禁 | 结果 |
|---|---|
| `check-runtime-contract.mjs` | **18/18**(H1/H3 已按新契约重写) |
| `test-host.mjs --strict` | **19/19**(mock ctx 改为:handler 第三参传 Peer、路由须声明 `auth:"required"`;2 例旧 XFAIL 转通过) |
| `check-client-static.mjs --strict` | **PASS** |
| `e2e-host.mjs` | **14/14**(boot 1045ms;未认证 401 由宿主拦下) |
| `e2e-turn.mjs` | **22/22**(两轮真实对话 → 检查点 turn1 endSeq=18 / turn2 endSeq=27 → HTTP restore 精确) |

## 6. 版本与兼容范围

- 插件版本:0.2.2 → **0.3.0**
- `engines.dsh`:**`>=0.3.0-rc.1 <0.4.0`**(0.2.x 宿主请用插件 0.2.2;0.3.0 起操作行依赖
  `conversation.chat.turnTail` 与 WebServer `auth` 路由模型)

## 7. 顺带记录:官方曾在 0.3.0-alpha.1 短暂发布过 rewind UI

指南 `v0.3.0-alpha.1/client-ui-rewind-removed`:`@deepseek-ai/dsh-client-ui-rewind`(实验 bundle,
`ctx.rewind` + `rewind` Remote + 已发送消息下的「撤回并从此处重来」按钮)在 0.3.0-alpha.1 出现、
下一版即整套移除。本插件不依赖它,不受影响;`origin: 'rewind'` 的历史会话仍可按普通会话读取。

## 8. 0.3.1:操作行并入官方「消息操作行」(用户反馈后调整)

0.3.0 的方案把操作行挂在 `conversation.chat.turnTail` → 渲染成轮次尾部**另一行**
(截图里在官方行的右上方),与官方操作行分离。用户反馈:应该并进左边那条官方行
(复制 / 👍 👎 / 分支 / 用量 / 时间),排在其后。

0.3.0 的 `conversation.chat.assistant-actions`(list/session,owner props `{ messageId }`)
正是这条官方行:官方 `MessageIconActions` 把它作为 `extraActions` 渲染在 `.actions` 行内
(与复制/分支/用量/时间同一个 flex 行)。

改动:

- 注销 `conversation.chat.turnTail` 条目,改注册 `conversation.chat.assistant-actions`
  (id `dsh-rewind-actions`,order 100,locale NS);
- owner props 只有 `messageId`:新增 `analyzeMessage(chatSnap, messageId)` —— 在 chat 快照里找
  `data.messageId === messageId` 的节点,取其 `location.turn.turn`,再复用 `analyzeTurn(turn, …)`
  得到提问节点与切点边界;
- 外层容器改为 `display:inline-flex; order:999` → 在官方 `.actions` 的 flex 行里排到**最末**
  (用量/时间之后);
- 契约守卫 C11 改为盯 `conversation.chat.assistant-actions`:slot 契约 key/kind/scope、
  owner props `messageId: MessageId`、`renderSlot(\`conversation.chat.assistant-actions\`,{messageId})`、
  `extraActions: assistantActions` 接缝。

备注:0.3.0 还新增了 `conversation.chat.user-actions`(每条 **user 消息**的官方动作槽)。
本轮按用户要求并入上面那条官方行,未挂 user-actions;若要“每条提问正下方”,可直接改挂它。


## 9. 0.3.2:输入框左侧 5 个无标签图标 → 一个「快捷 ▾」菜单(用户反馈)

用户反馈:输入框左侧那排小图标(🤔 📄 ▶ 🕊 ⭐)没有文字、"完全看不懂、很乱"。

改动:

- 删除 5 个 `conversation.input.left` 条目(id: dsh-rewind-phrases / -continue / -history / -stars / -companion),
  改为**一个** `dsh-rewind-quick` 条目:带文字的「快捷 ▾」按钮 + 菜单;
- 菜单每项都有中文标签:常用提示词(子菜单:短语列表/编辑)、继续、输入历史(子菜单)、
  收藏的轮次(子菜单)、休息提醒(开/关,持久化 `dsh-rewind.restEnabled`);
- 心情表情不再常驻输入栏;休息提醒的 toast 与原有 45 分钟计时保留(可在菜单里关);
- 旧的 4 个图标组件与 `Companion` 合并为 `QuickMenu`(内含 `useCompanion` hook)。

门禁不变:guard 18/18、client-static PASS、test-host 19/19、e2e-host 14/14、e2e-turn 22/22。


## 10. 0.3.3:改挂用户消息的操作行 conversation.chat.user-actions

用户反馈(截图):0.3.1 的 assistant-actions 方案**没有显示**;并且「编辑按钮放在用户发出去的消息那里比较合适」。

原因:0.3.0 的 assistant-step 节点没有 `data.messageId` —— 那个 owner props 的 messageId 来自
`closing.finalNode.messageId`(挂在 assistant-step `data.finalNode` 下),`analyzeMessage` 按
`n.data.messageId` 找不到节点 → 返回 null → 整条不渲染。

修复:**改用 `conversation.chat.user-actions`**(list/session,owner props `{ messageId }`),
由 `UserMessageNodeView` 的 `MessageIconActions`(`clock: start`)以 `extraActions` 渲染 ——
就是用户消息气泡下面「11:30  📋」那一行:

- `analyzeUserMessage(chatSnap, messageId)`:`n.kind === "user" && n.data.messageId === messageId`
  (0.3.0 user 节点 = `{kind:\`user\`, messageId:event.data.id, seq:event.seq, ...}`)→
  `location.turn.turn` → `analyzeTurn(turn, n.data.seq)`;
- `order:999` 的 inline-flex 容器仍让按钮排在时间/复制之后;
- 守卫 C11 改盯 `conversation.chat.user-actions`:slot 契约 / `messageId: MessageId` /
  `renderSlot(\`conversation.chat.user-actions\`,{messageId:data.messageId})` / `extraActions: userActions`。


## 11. 0.3.4:修 QuickMenu 丢失的 restIntervalMs + 用真实会话在 headless Chrome 里做 UI 验证

0.3.2 把 5 个入口合并进 QuickMenu 时,顺带把 companion 的常量/hook 定义(MOOD_CHEER、MOOD_REST、
REST_DEFAULT_MS、pickOne、restIntervalMs)一起删掉了 → `useCompanion` 的 1 秒定时器在会话运行期间
每秒抛 `ReferenceError: restIntervalMs is not defined`(控制台刷错误,不影响按钮渲染但会打断定时回调)。
0.3.4 补回这些定义。

另外:用户反馈 0.3.3 仍看不到按钮。做了一次**真实 UI 复现**:
- 用 e2e-turn 的隔离 home(插件 0.3.3 tarball,DSH 0.3.0-rc.5),把**用户真实会话** `session-3380a1d9…`
  拷进去 + 写 workspace.json(path 需用 realpath; createdAt/updatedAt 必须是 ISO 字符串,否则 workspace
  注册表解析失败、session-controller 起不来),headless Chrome + CDP 点开 GUI:
  - 输入框左侧出现「快捷 ▾」→ 0.3.2/0.3.3 的客户端 bundle 确实加载;
  - 打开真实会话后:`chatNodes=136, userSlots=2, ourRow=2, rcBtn=9` → **用户消息下方的操作行渲染正常**
    (2 条可见的用户消息:一条 5 按钮含「修改并重发」,一条 4 按钮);
  - 新会话发一条消息:同样 `ourRow=1, rcBtn=5`。
- 结论:0.3.3 的客户端代码在 0.3.0-rc.5 + 真实会话数据上是对的;用户端看不到极可能是**运行中 host 的
  client bundle 缓存**:client-modules 的 bundle URL 带 `&rev=`,rev 来自文件 mtime/size,
  发新包时若 host 未重建 graph,浏览器会继续用旧的 immutable 缓存(bundle 响应带
  `max-age=31536000, immutable`)。**完全退出并重开 DSH**(或让 client-hmr 检测到文件变化后重建)才会换新 rev。
- 0.3.4 同时加固 `analyzeUserMessage`:messageId 按 String 比较;location 缺失时用 turnOrder / completedTurnEnds 兜底。


## 12. 0.3.5:按用户反馈回到助手消息操作行(👍👎/用量)并修正节点查找

用户先反馈「编辑按钮放用户发出那条消息那里更合适」→ 0.3.3 改挂 `user-actions`;
随后又核对后觉得回退按钮**还是放在 👍👎/用量 那行比较好** → 0.3.5 改回 `assistant-actions`,
并修掉 0.3.1 那次失败的真正原因。

- 0.3.1 失败原因:assistant-step 节点**没有** `data.messageId`;TurnTail 传给
  `assistant-actions` 的 owner `messageId` 来自 `closing.finalNode.messageId`
  (`closing` = 有文本的 assistant-step 的 `data.finalNode`)。按 `data.messageId` 找节点恒找不到。
- 0.3.5 的 `analyzeAssistantMessage`:匹配 `n.data.finalNode.messageId`(兼容 `data.messageId`),
  turn 取 `n.data.turn` → 兜底 `location.turn.turn` → 再兜底 turnOrder 的 location 桶;
  `closingSeq` 用 `n.data.finalNode.seq`。
- 槽位:`conversation.chat.assistant-actions`(list/session,owner props `{ messageId }`),
  由 `MessageIconActions` 以 `extraActions` 渲染;我们的外层容器 `display:inline-flex; order:999`
  是 `.actions`(flex row,gap 8px) 的直接 flex 子项(`display:contents` 包装层不产生盒子),
  实测排在用量/时间之后。
- 守卫 C11:契约 key/kind/scope + `messageId: MessageId` + `renderSlot(...{messageId})` +
  **`closing.finalNode.messageId` 来源** + `extraActions: assistantActions` 接缝。

### GUI 实测(隔离 home + 真实渲染)

用 headless Chrome + CDP 打开复制来的真实会话(隔离 DSH_HOME、本地假模型端点),
在 GUI 里发一条消息等轮次结束后读 DOM:

```
assistantSlots=1, ourRow=1, rcBtn=5
rowParentSlot=conversation.chat.assistant-actions
rowTexts=回退到此|修改并重发|重新生成（保留文件）|复制本轮问答为 Markdown|收藏这条消息
DOM 祖先链: DIV[order:999,flex] -> DIV[display:contents] -> DIV[data-slot=conversation.chat.assistant-actions] -> DIV.ZITbJG_actions[flex,row,gap:8px] -> DIV.tii1Sq_root
console errors = 0
```


## 13. 0.3.6:编辑一键直达 + 图标换成官方同款(用户反馈)

**编辑**:用户反馈「点了修改并重发,没看到输入框可编辑的地方」——旧流程点 ✎ 只弹一个内联确认条
(勾选框+确认/取消),要再点一次「确认」才执行,很容易以为没反应。

- `onEdit` 改成立即执行:单击 ✎ → `doRollback(false, userText)` → 分叉、`openSession(child)`、
  `setDraftOn(child, 原问题)`;**不再二次确认**;**不还原工作区文件**(编辑文案不该动文件);
- `setDraftOn` 在 `setDraft` 后调用 `SessionInput.focus()`(0.3.0 facade 提供),并在编辑器
  尚未挂载时后台补试 12 次(每 80ms);编辑后 `document.activeElement` 实测是 contenteditable 输入框;
- GUI 实测:点 ✎ → 直接切到新会话,composer=`hello-ui-test-2`,焦点在输入框,再打字得到
  `hello-ui-test-2-EDITED`,0 console error。

**图标风格**:我们原来的 13px 手绘 SVG + 22px 圆形 55% 透明按钮,和官方 👍👎/用量 那行不搭。

- 改用官方 `@deepseek-ai/dsh-client-ui-primitives/client` 的图标组件(经 `require` 取):
  `IconEditOutlineRegular` / `IconRefreshOutlineRegular` / `IconCopyOutlineRegular`;
  (回退↶ 与 ⭐ 官方没有对应图标,保留本地 SVG,但改为 16px / stroke 1.5 / 同一 viewBox)
- 按钮 CSS 对齐官方 `.ZITbJG_action`:28×28、padding 6、`border-radius: var(--dsw-radius-sm)`、
  `color: var(--dsw-alias-label-tertiary)`、hover `--dsw-alias-interactive-bg-hover` + label-secondary、
  svg 16px、gap 8px、disabled opacity .4;
- 实测 computed:`28px×28px`, r=8px, color rgb(173,178,184), padding 6px; svg 16px;
  官方三个图标带 `data-icon="dsw-icon-*-outline-regular"`(via `<use>`)。

## 13. 0.3.7:编辑流程改回「先改文字,再选要不要回退」

用户反馈:0.3.6 的 ✎ 单击就立刻分叉回退(把原问题塞回输入框)——"而不是先修改文字再选择要不要回退"。

改为:点 ✎ 先打开**编辑框**(textarea 预填原问题,自动聚焦,可改;Esc 关闭),
下面一个勾选框 **「回退到这条提问之前(不勾选＝直接发送)」**(默认勾)和 取消 / 确认:

- 勾选 → `doRollback(false, editedText)`:`cutBefore` 分叉新会话 + 把**改后**的文字填进新会话输入框(聚焦,回车发送);
- 不勾选 → `sendText(ctx, sessionId, editedText)`:不回退,把修改后的文字作为新消息发送到当前会话;
- 编辑框在文字为空时禁用确认。

GUI 实测(隔离 home + 假模型 + headless Chrome/CDP):
新建会话发「测试编辑 edit-flow-037」→ 轮次结束 `rows=1, editBtn=true` → 点 ✎ →
`textarea=true, value=原文本, checkbox=true`(没有回退)→ 改成「改后的提问 edit-037-done」→ 点确认 →
textarea 消失、composer=`改后的提问 edit-037-done`;console errors=0。
