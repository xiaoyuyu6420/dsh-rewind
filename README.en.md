# dsh-rewind

English | [中文](README.md)

Adds "re-do from before this question" to the DeepSeek Harness (DSH) Web UI:
each question gets a row of quick actions, and rewinding the conversation lets you
choose **whether** to also restore the workspace files the agent changed after that
question. Also ships a labelled **Quick ▾** composer menu (saved prompts, input
history with ↑↓, one-click "continue", starred-turn jump, rest reminder) and
"copy this turn as Markdown".

![Rollback confirm bar: floats under the action row and previews exactly how many files will be restored / deleted](assets/screenshots/rollback-confirm.png)

**In one sentence — how it differs**: rewinding **forks a new session before that question and archives the original session** (history is never rewritten); file restore uses **per-turn content-addressed (CAS) checkpoints** that honour `.gitignore` and need no git repository; an optional auto git commit can run before each turn; and there is a **"Quick ▾" composer workbench** on top. See [How it compares to other rewind plugins](#how-it-compares-to-other-rewind-plugins).

Targets **DSH 0.3.x** (0.3.8 was fully verified on **0.3.0-rc.5**; on 0.2.x hosts stay on plugin 0.2.2 — history in [docs/](docs/)).
Host-upgrade contract re-audits: [0.2.1-rc.2 → rc.5](docs/compat-rc5.md),
[0.2.1-rc.5 → 0.2.2-rc.5](docs/compat-022.md), [0.2.2-rc.5 → 0.3.0-rc.2](docs/compat-030.md).
The one thing to watch: rc.5 deprecates the whole synchronous session-event read family
(`snapshotEvents`/`ownEvents`/`eventAt`) — if it is ever removed, restore degrades to the
baseline snapshot (feature loss, no crash).

## Screenshots

| Rollback confirm: previews "will restore N files, delete M" first | Edit & resend: edit box floats below the action row |
|---|---|
| ![](assets/screenshots/rollback-confirm.png) | ![](assets/screenshots/edit-box.png) |
| After rollback: new session inherits history and re-fills the question | Composer "Quick ▾" menu |
| ![](assets/screenshots/after-rollback.png) | ![](assets/screenshots/quick-menu.png) |
| Action row after two turns (↶ ✎ 🔁 📋 ⭐ appended to the official assistant action row) | |
| ![](assets/screenshots/turn-actions.png) | |

## Features

### Per-turn action row

| Control | Effect |
|---|---|
| ↶ Roll back here | Forks a new session **before** this question and moves the original session to the archive (history is never rewritten); the confirm bar first dry-runs a preview ("will restore N files, delete M") and has an "also restore workspace files" checkbox (on by default) |
| ✎ Edit & resend | Last question only: opens an edit box first; then choose "roll back to before this question (fork)" or "send the edited text without rollback" |
| 🔁 Regenerate | Fork from before this question and re-ask it verbatim (keeps files, no restore) |
| 📋 Copy Markdown | Copy this turn's question + answer as Markdown |
| ⭐ Star | Star/unstar a message; jump back to it from the composer |

### Composer: one labelled "Quick ▾" menu

The left of the composer has a single text button **Quick ▾** (no more row of unlabelled icons).
Its menu labels every item:

- **Saved prompts** — locally stored phrases, click to fill the composer, editable
- **Continue** — send "continue" in one click
- **Input history** — pick from a list; **↑↓ still recalls directly in an empty composer**
- **Starred turns** — list starred messages and jump to that turn
- **Rest reminder** — nudges you to take a break (toggle in the menu)

### Host half

- Records a workspace file checkpoint on every `turn/end` (content-addressed CAS
  snapshots; ignores `.git`, `node_modules`, etc.; honours `.gitignore`)
- **Auto git-commits** before every `turn/start` (optional, on by default) as an extra safety net
- Exposes a restore API that returns the workspace to a given turn/event boundary

## Install

> ⚠️ **Not on npm yet** (publishing credentials are pending — see [docs/RELEASE.md](docs/RELEASE.md)).
> For now install from the **GitHub repo** or the prebuilt **`.tgz` attached to GitHub Releases**:
> see [Releases](https://github.com/xiaoyuyu6420/dsh-rewind/releases) (`v0.3.8` onward ships `dsh-rewind-0.3.8.tgz`).

### Desktop: plugin manager (recommended)

DSH Desktop **Settings → Plugins → Add plugin**, then enter the GitHub URL
`https://github.com/xiaoyuyu6420/dsh-rewind`, or the absolute path to the downloaded
`dsh-rewind-0.3.8.tgz`. Fully quit and restart DeepSeek Harness afterwards.

### Command line / web profile

```bash
dsh plugin --profile web add github:xiaoyuyu6420/dsh-rewind                  # GitHub (tracks main)
dsh plugin --profile web add /abs/path/dsh-rewind-0.3.8.tgz                   # prebuilt Release tarball
# once npm is published: dsh plugin --profile web add @xiaoyuyu6420/dsh-rewind
```

The bundled `install.sh` wraps every channel (it finds the bundled Desktop CLI
automatically; override with `DSH_CLI=/path/to/dsh`):

```bash
./install.sh                  # desktop profile, install from GitHub
./install.sh --npm            # install from npm (once published)
./install.sh --tarball FILE    # install from a local .tgz
./install.sh --link           # dev: link this folder; edits apply on restart
./install.sh --uninstall      # uninstall
PROFILE=web ./install.sh      # other profile (desktop by default)
```

> ⚠️ For development use `--link` (a `link:` dependency): a pnpm `file:` dependency is
> **copied**, so you must re-run `add` after every edit. Do not change the desktop profile
> from the command line while the app is running — it holds the profile lock
> (`timed out waiting for the writer lock`).
> The `headless` profile does not apply this plugin (it injects `webServer`/`connection`).

Full install/config/troubleshooting guide: [docs/INSTALL.md](docs/INSTALL.md).
> ℹ️ **Not the same as the unscoped `dsh-rewind` on npm** — that one is a different project by l-dot
> (last updated 2026-08, and it injects a `conversationEvents` service that no longer exists in DSH 0.2.1,
> so it does not work on current hosts). This project publishes as the scoped
> `@xiaoyuyu6420/dsh-rewind` from [xiaoyuyu6420/dsh-rewind](https://github.com/xiaoyuyu6420/dsh-rewind).

Release channels and their current status: [docs/RELEASE.md](docs/RELEASE.md).

## Verification

All green on DSH **0.3.0-rc.5** (macOS arm64, 0.3.8 acceptance; 0.2.x records in [docs/compat-022.md](docs/compat-022.md)):

| Gate | Command | Result |
|---|---|---|
| Host unit tests | `node scripts/test-host.mjs --strict` | **20/20** (snapshots/restore/auth/git auto-commit/concurrency/blob budget) |
| Real-host boot smoke | `node scripts/e2e-host.mjs` | **14/14** (isolated DSH_HOME, tarball install, boot 200, client bundle, API/401/405/404) |
| Real-turn end-to-end | `node scripts/e2e-turn.mjs` | **22/22** (isolated home + local fake model endpoint → **two real conversation turns** → checkpoints on disk → HTTP restore exactly restores files; see [docs/e2e-turn.md](docs/e2e-turn.md)) |
| Client static guard | `node scripts/check-client-static.mjs --strict` | **PASS** (`ctx.<service>` access matches `inject`; bundle loads and applies in a sandbox) |
| Runtime contract guard | `node scripts/check-runtime-contract.mjs` | **18/18 PASS** (`DSH_ASAR` may point at any host asar) (the host/client contracts this plugin depends on — **run this first after upgrading DSH**; see [docs/runtime-contract.md](docs/runtime-contract.md)) |
| GUI walkthrough (0.3.8) | ad-hoc CDP script (not a public gate) | two turns render the action row; ↶ previews "will restore 1 file, delete 1"; confirm restores files + archives the original session + re-fills the question in the new session; 0 console errors |

All tests use a temporary `DSH_HOME` and never touch your real `~/.dsh`; the e2e
script reports an explicit SKIP when `dsh`/`pnpm`/network are unavailable.

## Configuration

Host: `~/.dsh/storages/dsh-rewind/config.json`

```json
{
  "enabled": true,
  "gitAutoCommit": true,
  "gitCommitPrefix": "dsh: checkpoint before turn"
}
```

- `enabled: false` — disable file checkpoints
- `gitAutoCommit: false` — disable the per-turn auto git commit
  (it only runs when the session workspace is the git work-tree root, and skips
  while a merge/rebase/cherry-pick is in progress)
- Also tunable: `ignoreNames` / `ignorePatterns` / `trackSizeCap` / `blobSizeCap` /
  `maxFiles` / `maxTotalBlobBytes` / `enableGitignore`

Client (browser localStorage):

- `dsh-rewind.phrases` — saved prompts
- `dsh-rewind.restIntervalMs` — rest reminder interval (default 45 min)
- `dsh-rewind.history.<sessionId>` / `dsh-rewind.stars.<sessionId>` — history and stars

## How it compares to other rewind plugins

The DSH plugin list already has several rewind/rollback candidates (in-place rewind, git snapshots,
Change Ledger, …). The table below compares **checkable functional shapes** only, to help you pick
(not a review; check each plugin's own docs for its details):

| Dimension | This plugin | Common alternatives |
|---|---|---|
| How the conversation rewinds | **Forks a new session before that question** and **moves the original session to the archive** (nothing deleted, history never rewritten) | Rewrite/truncate the current session in place |
| How files are restored | **Per-turn content-addressed (CAS) checkpoints**: every `turn/end` snapshots the workspace (`.gitignore` honoured); restore writes back only files that turn changed and deletes files that turn added; **works without a git repo** | Rely on git stash / commits / worktree, or copy whole directories |
| Extra safety net | Optional auto git commit before every `turn/start` (only when the workspace is the git work-tree root and no merge/rebase is in progress; on by default, can be turned off) | — |
| Predictability | Confirm bar **dry-runs a preview** ("will restore N files, delete M") before you commit | Executes straight away |
| Extras | "**Quick ▾**" composer workbench: saved prompts, input history ↑↓, one-click continue, starred-turn jump, copy this turn as Markdown, rest reminder | Usually only the rewind itself |

Good fit when: you want a traceable history line (the original session stays intact), your workspace
is not a git repo or you don't want auto commits, or you also want composer productivity tools.
If you want "rewrite the current session in place without a new branch", pick one of those plugins.

## Known limitations

- **Restore is destructive**: files created by hand after the checkpoint (and not
  ignored) are deleted, and there is no "undo the last restore". The confirm bar
  dry-run-previews how many files are affected, but if the workspace changes between
  preview and execution, execution wins. Commit/back up important work first, or
  temporarily set `enabled: false`.
- Files larger than `blobSizeCap` (1MB by default) are fingerprinted but their
  content is not stored, so they are `skipped` on restore.
- A session workspace that is an **ancestor of `$DSH_HOME`** (for example the whole
  home directory) is not tracked, so `~/.dsh` (including credentials) never enters snapshots.
- The action row is mounted into the official **assistant message action row** (`conversation.chat.assistant-actions`,
  the same row as the shipped copy/feedback buttons), so it appears once the turn **finishes**;
  that turn's `/skill` name decoration (presentation only).
- History/stars live in browser localStorage per session; rewind/fork renumbers turns,
  so old stars may point at a different turn.
- Cold sessions restored after a host restart need checkpoints created while the
  session was live (they are read back from the session persistence log).
- Checkpoints live in `~/.dsh/storages/dsh-rewind/` (content-addressed blobs, evicted by `maxTotalBlobBytes`). If the session workspace contains credential directories (e.g. the "default workspace" is inside your home directory), those files enter snapshots too — exclude them with `ignoreNames`/`ignorePatterns`, or do not use a sensitive directory as a session workspace.
- The action row / confirm bar are `position: fixed` floating layers anchored to the row; a transform/filter ancestor on the host page could offset them (does not happen on current hosts).
- Web/desktop profiles only: the plugin injects `webServer` and `connection` (restore goes over
  HTTP), so the `headless` profile never applies it — no checkpoints under `dsh --profile headless` is expected.

## Crash safety

DSH clears an entire slot entry when a renderer throws
(`slot entry crashed in '<slot>'`). This plugin is built so a crash is structurally impossible:

- Every slot entry is wrapped in a **React error boundary** (unmounts the subtree, renders `null`)
- Snapshot computation goes through `safeCompute` (throw → fallback value)
- Async flows go through `runGuarded` (throw → uniform result, never rethrown)
- DOM access goes through `safeDom`
- Auth failures are **fail-closed** (503, never open)

Worst case: one slot silently disappears plus a
`[dsh-rewind] slot entry crashed` console line — no blanked UI, no impact on other plugins.

## Layout

```
dsh-rewind/
  index.js          Host half: file checkpoints, git auto-commit, restore API
  client.js         Client half: slot UI, quick actions, mood
  cordis.patch.yml  Loader plugin row
  package.json      dsh.bundle.patch + dsh.client
  install.sh        Install/uninstall (npm / GitHub / tarball / link dev mode)
  locale/*.json     Display name and description (zh/en)
  scripts/          Verification: host unit tests, real-host boot smoke, client static guard, runtime contract guard
  docs/             INSTALL guide, contract audits, fix records, test report, final verification, version compatibility, runtime contract
  icon.svg          package icon (vector, used by DSH Desktop plugin manager)
  assets/           storefront assets: icon-180.png (180x180 raster icon), screenshots/*.png (5 real-host captures)
  screenshots.json  screenshot manifest read by marketplaces (dsh-market etc.)
  .github/workflows/ release.yml (on tag: packs the tarball and creates the GitHub Release)
```

## License

MIT — see [LICENSE](LICENSE)
