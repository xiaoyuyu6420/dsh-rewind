# 契约复核：DSH 0.3.0-rc.5 → 0.4.0-rc.2（插件 0.3.9）

日期：2026-12-30。目标：确认 0.3.8 的插件代码在 DSH 0.4.0-rc.2（npm `@deepseek-ai/dsh@0.4.0-rc.2`，2026-12-29 发布）上是否仍然成立。

## 结论

**插件代码零改动**。18 条运行时契约、14 条 host e2e、22 条真实轮次 e2e 在 0.4.0-rc.2 上全部通过；
0.3.0-rc.5（本机桌面安装）上重跑同样全绿。0.3.9 只做了三件事：

1. `engines.dsh` 从 `>=0.3.0-rc.1 <0.4.0` 放宽为 `>=0.3.0-rc.1 <0.4.0 || >=0.4.0-rc.1 <0.4.1-0`。
   只声明实测过的 0.4.0-rc 线；0.4.1-alpha 未测，不包含。
2. `scripts/e2e-turn.mjs` 的会话日志交叉校验兼容 0.4 的 RPC 改名（见下）。
3. 两个 e2e 脚本的版本提示从"按 0.2.x 编写"更新为 0.3.x / 0.4.x 适配范围。

## 0.4 相对 0.3 的可见变化（与本插件相关的部分）

| 项 | 0.3.0-rc.5 | 0.4.0-rc.2 | 对本插件的影响 |
|---|---|---|---|
| 会话历史分页 RPC | `session/page` | 改名 `session/events`（请求 `SessionPageRequest` 与返回 `records[].event` 形状不变） | 插件本身不调这个 RPC（回退走客户端 `uiWorkspace` + host `session` 服务）；只有 e2e 脚本的交叉校验用到，已加"先 page、404 再 events"的回退 |
| Fork RPC（`SessionForkRequest.atSeq`） | 有 | 有，契约 H5 通过 | 无 |
| `conversation.chat.assistant-actions` 槽（list/session，props `{messageId}`） | 有 | 有，契约 C11 通过 | 回退按钮挂载点不变 |
| `conversation.input.left` 槽 | 有 | 有，契约 C4 通过 | 「快捷 ▾」菜单挂载点不变 |
| `uiWorkspace.archiveSession / openSession` | 有 | 有，契约 C7 通过 | 归档 + 打开分叉会话的客户端路径不变 |
| `dsh.client` 的 inject/external/immediately 解析 | 有 | 有，契约 C10 通过 | 无 |
| 主题变量 `--dsw-alias-bg-layer-1` / `--dsw-alias-interactive-bg-hover` | 有 | 有，契约 C9 通过 | 无 |

## 实测记录（0.4.0-rc.2）

环境：`npm install @deepseek-ai/dsh@0.4.0-rc.2` 于隔离目录（670 包），`DSH_BIN` 指向其 CLI；pnpm 经 corepack shim 提供。

- `check-runtime-contract.mjs --checkout <0.4 安装目录>`：**PASS=18 FAIL=0 SKIP=0**
- `e2e-host.mjs`：**14/14**（隔离 profile 安装 tarball → boot 1026ms → bundle 组合 → API 鉴权 fail-closed → 进程存活）
- `e2e-turn.mjs`：**22/22**（真实会话两轮 → turn-1/turn-2 检查点 → dryRun → restore 还原/删除核对 → baseline 还原 → 宿主日志 turn/end seq 与检查点 endSeq 一致）
  - 首跑时交叉校验因 `session/page` 404 被跳过（21/21）；加 `session/events` 回退后复跑 22/22。

## 实测记录（0.3.0-rc.5，回归）

- `test-host.mjs --strict`：20/20
- `check-client-static.mjs --strict`：PASS（FAIL=0 WARN=0）
- `check-runtime-contract.mjs`（默认桌面 asar）：18/18
- `e2e-host.mjs`：14/14；`e2e-turn.mjs`：22/22

## 未覆盖

- 0.4.0-rc.1 未单独实测（engines 里声明了，依据是 rc.1 → rc.2 之间本插件契约面无变化；dsh-backup 0.15.2 的验收基线就是 0.4.0-rc.1，同一批宿主服务在那边验过）。
- 0.4.1-alpha.1 未测，engines 不包含。
- 桌面 Electron 壳的 0.4 构建未到手（本机桌面仍是 0.3.0-rc.5）；以上用 npm CLI 的 `dsh web` 验证，与桌面共用同一 host/client 组合层。