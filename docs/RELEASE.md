# 发版渠道与当前状态(dsh-rewind)

对照 dsh-backup 的发版形态整理。**npm 渠道当前被凭据卡住**(见 §2);
**GitHub 仓库 / GitHub Release 预构建 tarball / 插件市场收录**渠道已可用(§9 为 0.3.8 状态)。

## 1. 渠道一览

| 渠道 | 状态 | 怎么用 |
|---|---|---|
| **GitHub 仓库** | ✅ 已上线 | `https://github.com/xiaoyuyu6420/dsh-rewind`(public,main 已推,CI 绿) |
| **GitHub 安装** | ✅ 已实测 | `dsh plugin --profile web add github:xiaoyuyu6420/dsh-rewind`;桌面「设置 → 插件 → 添加插件」填仓库 URL |
| **GitHub Release tarball** | ✅ 0.3.8 起 | 推 `v*` tag 由 `.github/workflows/release.yml` 打包并挂资产:`dsh-rewind-<version>.tgz` |
| **npm** | ⛔ 未发布 | 见 §2:本地 token 已吊销、账号 2FA 丢失;本仓库无 `NPM_TOKEN` secret |
| **桌面插件管理器** | ✅ 可用 | 设置 → 插件 → 添加插件:GitHub URL / 本地 `.tgz`(npm 发布后才可填 npm 名) |
| **离线 tarball** | ✅ 可用 | 下载 Release 的 `dsh-rewind-0.3.8.tgz`,或 `npm pack` → `dsh plugin --profile <p> add <tgz>` |
| **插件市场索引** | 🚧 0.3.8 开始投稿 | awesome-dsh-plugin(PR,数据文件 `data/plugins/xiaoyuyu6420__dsh-rewind.yml`,驱动 dshmarket / awesome-dsh-plugin.com / dshmarket.com)、DSH Get(issue);官方实验性 plugin-market 无公共索引;OMDSH Hub 未投 |

发版流水线(tag → 门禁 → `npm publish`)已就位:`.github/workflows/publish.yml`(幂等:版本已存在则跳过),
CI 门禁在 `.github/workflows/ci.yml`。**推送 `v*` tag 即触发发布**(前提:仓库里有 `NPM_TOKEN` secret)。

## 2. npm 凭据现状(2026-10-30)

- `~/.npmrc` 里的 token(本机唯一一份)已失效:`npm whoami` → **401 Unauthorized**。
- 账号 2FA 设备在另一台无法登录的 Mac 上,**未保存恢复码**,所以自助登录走不通。
- 但 **dsh-backup 仓库的 `NPM_TOKEN` secret 仍可用**:2026-10-30T03:04Z 的 `v0.14.1`
  发布流水线成功,说明那是一个绕过 2FA 的自动化 token。GitHub secret 是只写不可读的,
  所以它只能在 Actions 里被使用,读不出来拷到别处。

### 实测结果(2026-10-30 15:0x,借 dsh-backup 的 secret 跑了一次 dispatch)

- 门禁全过、tarball 正确(12 文件 / 34.3 kB / `@xiaoyuyu6420/dsh-rewind@0.2.0`);
- `npm publish` 在 **PUT 建包** 这一步失败:`E404 Not Found - PUT .../@xiaoyuyu6420%2fdsh-rewind`;
- 当时的结论:该 `NPM_TOKEN` 是按包授权的 granular token,不能创建新包。
  **2026-12-30 更正**:dsh-backup 的 `NPM_TOKEN` secret 在 2026-12-07 更新过,12-29 还成功发布了
  `dsh-backup@0.15.2`(账号 yuchengtang)。10-30 测的是旧 token,对现在这份 token 的权限没有结论;
  它能不能创建新包,要真正发一次才知道。
- 临时工作流已用 PR #136 回滚:dsh-backup 的 `.github/workflows/` 只剩 `ci.yml / compat.yml / publish.yml`,
  `package.json` 仍是 0.14.2,发布逻辑未变(只在 Actions 历史里多了一条失败 run)。

### 名字占用提醒

npm 上无作用域的 `dsh-rewind` 已被第三方占用(`l-dot`,`github.com/LJH-dot/dsh-rewind`,v0.11.12,
"Claude Code-style /rewind for DSH"),所以:

- 本插件**必须**用带作用域的名字 `@xiaoyuyu6420/dsh-rewind`;
- 对外说明时建议带上作者/仓库地址,避免与那个同名插件混淆。

### 可选处置

1. **找回账号**:优先找 TOTP 是否还在别的设备/密码管理器里(iCloud 钥匙串、1Password、
   Bitwarden、浏览器同步),npm 的 TOTP 条目名通常是 `npm` 或 `registry.npmjs.org`;
   否则只能走 npm 官方支持重置 2FA(<https://www.npmjs.com/support>,需能收账号邮箱)。
   恢复后**立刻**新建 automation token 存进密码管理器 + 两个仓库的 secret,并把恢复码存档。
2. **不登录也能发(借助现有 CI token)**:在 dsh-backup 仓库加一个 `workflow_dispatch`
   工作流,checkout 本仓库 → 跑门禁 → `npm publish`(token 由该仓库 secret 注入,不落盘)。
   一次性的发完即可删除;想长期这么发就留成常驻工作流。
   注意:若该 token 是单包作用域的 granular token,发别的包会 403。
3. **不用 npm**:GitHub 渠道已经能把插件装到桌面/Web,功能完全一致(npm 只是分发方式)。

## 3. 发 0.2.0 的具体动作(任选其一)

```bash
# A. 账号恢复后(本地有可用 token):
npm publish --access public          # 仓库根目录;已验证 dry-run
git tag v0.2.0 && git push origin v0.2.0   # 打 tag 让流水线留痕(幂等,不会重复发布)

# B. 账号未恢复、借 CI token:先按 §2-2 在 dsh-backup 加工作流,dispatch 它。
# C. 先不发 npm:直接走 GitHub 安装,dsh-rewind 的 npm 发布留待日后。
```

## 4. 发版检查单(以后每次)

1. `npm run verify`(五道门禁;需要本机装有 DSH,否则契约守卫会 SKIP)
2. 更新 `package.json` 的 `version` 与 README「验证」表里的数字
3. `npm publish --dry-run` 看包内容(应为 12 个文件,约 34 kB)
4. `git commit` → `git tag vX.Y.Z` → `git push origin main --tags`
5. 发布后:`dsh plugin --profile web add @xiaoyuyu6420/dsh-rewind@X.Y.Z` 在隔离 profile 实测一次

## 7. 同类项目对照(npm 上的无作用域 `dsh-rewind`)

结论:**痛点同源,产品不撞车**;对方在 DSH 0.2.1-rc.5 上已经跑不起来,但**名字撞车**需在文档里讲清。

| 项目 | 事实 |
|---|---|
| 包/仓库 | `dsh-rewind`(无作用域,2026-08-14 首版,2026-08-16 后停更)/ `github.com/LJH-dot/dsh-rewind` |
| 体量 | 10 个版本(0.1.0→0.11.12)、6 个文件 54 KB、1 star / 0 fork;近 30 天下载 968、近 7 天 614(多为镜像/爬虫) |
| 交互 | Claude Code 风格斜杠命令:`/rewind [n] [--conversation\|--code]`、`/unrewind` |
| 文件还原 | `git stash create` 快照 → `git reset --hard` + `git stash apply`;非 git 工作区自动 `git init` 建基线 |
| 对话还原 | 从 vault 备份**原地硬覆写**会话,用空内容 assistant 事件当切点 |
| 宿主兼容 | ❌ 在新版不生效:client inject 的 `conversationEvents` 服务在 0.2.1-rc.5 全宿主 **0 处**;`dsh.client.inject` 声明的 `@deepseek-ai/dsh-client-runtime` 包**已不存在**;且未声明 `engines.dsh`(装了只会"没反应") |

对照本项目:

| 维度 | 对方 | 本项目 |
|---|---|---|
| 入口 | 斜杠命令 | 每条提问下方内联按钮 + 输入框工具区 |
| 还原粒度 | 整仓 `git reset --hard`(README 自认:含仓库外改动、未跟踪文件可能残留) | 按轮 CAS 检查点,只还原该轮动过的文件,尊重 `.gitignore`,有大小上限 |
| 对话还原 | 原地覆写(不可逆) | 分叉新会话 + 旧会话归档(历史可追) |
| 附带能力 | 无 | 常用提示词、输入历史、一键继续、收藏跳转、复制本轮、心情/休息提醒 |
| 兼容保障 | 无门禁、无 `engines` | 五道门禁 + 契约守卫 + 真机两轮闭环 + `engines.dsh` 范围声明 |

因此:包名必须带作用域(`@xiaoyuyu6420/dsh-rewind`);README 已加「与 npm 上同名包无关」的说明,
对外介绍带上作者与仓库地址,避免用户装错。

## 8. 版本记录与 0.2.2 适配(2026-12-06)

| 版本 | 日期 | 内容 | npm |
|---|---|---|---|
| 0.2.0 | 2026-10-30 | 首个公开版:回退 + 可选按轮还原、内联入口、6 项附赠功能 | ⛔ 未发布(建包权限被 token 限制,见§2) |
| 0.2.1 | 2026-12-06 | 适配 DSH **0.2.2-rc.5**:契约守卫兼容新版 bundle 的模板字符串最小化风格(C1/C2/C3/C4/C6/C8/C9 七条误报修正);运行时代码零改动;五道门禁在新宿主上全绿。见 [compat-022.md](./compat-022.md) | ⛔ 同上 |
| 0.2.2 | 2026-12-13 | 修复 0.2.2 真机上「每条提问下方操作行不渲染」:弃用自定义 chat node,改用官方槽 `conversation.chat.turnTail`;`engines.dsh` 收紧到 `>=0.2.2-rc.1`;守卫新增 C11。见 [compat-022.md](./compat-022.md) §8 | ⛔ 同上 |
| 0.3.0 | 2026-12-20 | 适配 DSH **0.3.0-rc.2**:① `engines.dsh` 改为 `>=0.3.0-rc.1 <0.4.0`(旧区间在默认 semver 模式下不匹配 0.3.0 预发布 → 升级时 bundle 被摘除);② H1:Session 事件读取改走 `readEvents()`(异步,首选),`snapshotEvents` 系降为回退;③ H3:`connection.requestRejection` 已移除 → 路由 `auth:"required"` + handler 收 `(req,res,peer)`。客户端 C1–C11 全过、无需改代码。见 [compat-030.md](./compat-030.md) | ⛔ 同上 |
| 0.3.1 | 2026-12-24 | UI 调整:操作行从 `conversation.chat.turnTail` 另一行并入官方消息操作行 `conversation.chat.assistant-actions`(复制/👍👎/用量同一行,`order:999` 排最末);新增 `analyzeMessage(messageId)`;守卫 C11 改盯 assistant-actions。见 [compat-030.md](./compat-030.md) §8 | ⛔ 同上 |
| 0.3.3 | 2026-12-25 | 修:0.3.1 的 assistant-actions 挂点不渲染(消息 id 在 data.finalNode.messageId);按用户反馈改挂**用户消息**操作行 `conversation.chat.user-actions`(时间/复制同一行)。见 [compat-030.md](./compat-030.md) §10 | ⛔ 同上 |
| 0.3.4 | 2026-12-26 | 修 0.3.2 引入的 `ReferenceError: restIntervalMs is not defined`(QuickMenu 常量丢失,运行中每秒报错);加固 `analyzeUserMessage` 的 messageId/turn 查找。用真实会话拷贝 + headless Chrome 验证 `conversation.chat.user-actions` 渲染正常(2 行 9 按钮)。见 [compat-030.md](./compat-030.md) §11 | ⛔ 同上 |
| 0.3.5 | 2026-12-26 | 按用户反馈把操作行改回**助手消息操作行** `conversation.chat.assistant-actions`(👍👎/用量/时间同一行,`order:999` 排最后),并修掉 0.3.1 的根因:assistant-step 的 messageId 在 `data.finalNode.messageId`;GUI(CDP 实测)确认 `assistantSlots=1, ourRow=1, rcBtn=5`,0 console error。见 [compat-030.md](./compat-030.md) §12 | ⛔ 同上 |
| 0.3.6 | 2026-12-27 | ① 编辑一键直达:点 ✎ 不再弹确认条,立即分叉并把原问题填回输入框(并 focus 输入框),不还原文件;② 图标/按钮改成官方同款(官方 primitives 图标组件 + 官方 .action 的 28px/6px 圆角/16px/tertiary 样式)。见 [compat-030.md](./compat-030.md) §13 | ⛔ 同上 |
| 0.3.7 | 2026-12-29 | 编辑流程:点 ✎ 先弹编辑框(预填原问题可改),再勾选「回退到这条提问之前」或「不回退直接发送」;不再单击即回退。GUI 实测通过。见 [compat-030.md](./compat-030.md) §13 | ⛔ 同上 |
| 0.3.8 | 2026-12-30 | 在 **0.3.0-rc.5** 上复验并修:① 回退确认条新增 **dryRun 预览**(「将还原 N 个文件,删除 M 个」);② 确认文案改为「从这条提问之前分叉新会话,原会话移入归档」;③ 宿主操作行 `.actions` 固定高度导致的遮挡 → 编辑框/确认条改为 `position:fixed` 悬浮层(按锚点计算,自动上下翻转,滚动/resize 跟随,`data-action-ongoing` 保持操作行可见);④ 「快捷 ▾」菜单新增外部点击关闭;⑤ 切会话时重置输入历史游标 `historyIndex`;⑥ `totalBlobBytes` 在 store 重建后从 0 起算会突破 `maxTotalBlobBytes` → 新增 `loadBlobBytes()`(读盘累加),补单测(host 19→20);⑦ `install.sh` 默认渠道改 GitHub、新增 `--npm`;⑧ 新增店面素材 `assets/icon-180.png`、`assets/screenshots/*.png`、`screenshots.json`;新增 `release.yml`;修 `publish.yml` 的 `if: env.NODE_AUTH_TOKEN` 作用域(移到 job 级 env)。门禁:host 20/20、contract 18/18、e2e-host 14/14、e2e-turn 22/22(0.3.0-rc.5)、GUI 走查全过 | ⛔ 同上 |

0.2.2-rc.5 的验证方式:**不重启宿主**,直接从更新器缓存
(`~/Library/Caches/@deepseek-aidsh-desktop-updater/pending/deepseek-harness-0.2.2-rc.5-mac-arm64.zip`)
解出 app.asar 与 CLI,用 `DSH_ASAR` / `DSH_BIN` 指向它们跑门禁 —— 这样适配在用户重启前就完成了。

npm 恢复后应补发的顺序:`0.2.0`(先,保持版本连续)→ `0.2.1` → … → `0.3.8`。所有版本的 GitHub 渠道已经可用。

## 9. 0.3.8 发版状态(2026-12-30)

- **npm 未发布。根因更正(2026-12-30,用 API 复核)**:
  - 本仓库的 Actions secrets 数量是 **0**(`GET /actions/secrets` → total_count 0),`NPM_TOKEN` 根本不存在。
    之前"仓库里有 NPM_TOKEN、是按包授权的 granular token"的判断是错的:
    v0.3.8 的 publish run 里 `NODE_AUTH_TOKEN` 实际为空(日志里显示为 XXXXX 占位),
    npm 带着无效凭据 PUT 建包 → registry 对未认证的新建包请求返回 E404;
    手动触发的 `npm-check.yml` 里 `npm whoami` → E401,同样说明没有有效 token。
  - 有效的那份 token 在 **dsh-backup 仓库**的 `NPM_TOKEN` secret 里(12-07 存入,12-29 成功发布 0.15.2)。
    GitHub secret 只写不可读,无法直接拷到本仓库。两条路:
    ① 用户手里有 token 原文的话:`gh secret set NPM_TOKEN -R xiaoyuyu6420/dsh-rewind`,
    然后 `gh workflow run publish.yml --ref v0.3.8`;
    ② 在 dsh-backup 加一个临时 `workflow_dispatch` 工作流,checkout 本仓库 v0.3.8 → 门禁 → `npm publish`
    (用该仓库自己的 secret,10-30 用过一次这个办法,当时是旧 token)。发完删除。
  - `publish.yml` 对 `E404/E403/EOTP` 只发 warning 并放行(不把 tag 变成红色构建);其它错误照常失败。
- **GitHub Release**:`v0.3.8` tag 触发 `release.yml`(门禁 → `npm pack` → `gh release create`),产出并挂载 `dsh-rewind-0.3.8.tgz`
  (`https://github.com/xiaoyuyu6420/dsh-rewind/releases/download/v0.3.8/dsh-rewind-0.3.8.tgz`)。
  首次 tag 时 `npm pack --pack-destination dist` 因 `dist/` 不存在失败 → 已加 `mkdir -p dist` 并重推 tag。
- **插件市场**:
  - awesome-dsh-plugin(数据文件 PR)→ 合并后自动进入 dshmarket / dshmarket.com / awesome-dsh-plugin.com / DSH Get 的部分视图;
  - DSH Get(dshget.com)→ 通过 `bobby-sheng/dshget-data` issue 提交;
  - 官方实验性 plugin-market:无公共索引,用户需自配 URL,不投稿;
  - OMDSH Hub(`omdsh-dev/dsh-hub-workshop`):需要额外 `package.json#dshWorkshop` 清单与证据 JSON,本轮未做。
- **仓库元数据**:topics(`dsh-plugin` 等)、description、homepage 已更新;`screenshots.json` 在仓库根(5 张,顺序:rollback-confirm / turn-actions / after-rollback / edit-box / quick-menu)。

## 10. 0.3.9 发版状态(2026-12-30)

- **内容**:DSH 0.4.0-rc.2 适配验证(插件代码零改动)+ `engines.dsh` 放宽为
  `>=0.3.0-rc.1 <0.4.0 || >=0.4.0-rc.1 <0.4.1-0` + e2e-turn 交叉校验兼容 0.4 的
  `session/page → session/events` RPC 改名。完整复核记录见 [docs/compat-040.md](compat-040.md)。
- **门禁(0.4.0-rc.2,npm CLI 隔离安装)**:契约 18/18、e2e-host 14/14、e2e-turn 22/22。
- **门禁(0.3.0-rc.5,本机桌面,回归)**:test-host 20/20、client static PASS、契约 18/18、e2e-host 14/14、e2e-turn 22/22。
- **npm**:仍未发布(本仓库无 `NPM_TOKEN` secret,见 §9 的根因更正)。用户选择自行存入 token;
  存好后 `gh workflow run publish.yml --ref v0.3.9`。**发布前先定合并/改名方向**(见下),避免把包名发死。
- **合并/命名(用户思考中,未决)**:用户考虑把本插件并入 dsh-backup 做成多功能组件并改二次元名。
  核实:dsh-backup 已有「会话 Rewind(分叉)」v1(只复制会话日志,不回滚工作区文件),
  本插件的文件检查点/还原 + 助手消息行按钮 + 快捷菜单正好是它的升级件,合并是自然路径。
  候选名:「世界线」Worldline(命运石之门,分叉=跳世界线)、RE:DSH、dsh-toki。未拍板前不动 npm。
