# dsh-rewind

English | [中文](README.md)

Adds a "go back to before this question" action to the DeepSeek Harness (DSH) web UI. Every question gets a row of buttons under it, and when you rewind the conversation you can also restore the workspace files the agent changed after that point. There is a small "Quick ▾" menu next to the composer with saved prompts, input history, one-click continue, starred messages, a rest reminder, and copy-this-turn-as-Markdown.

![Rollback confirmation](assets/screenshots/rollback-confirm.png)

What is different from in-place rewind plugins: rewinding does not rewrite the current session. It forks a new session right before that question and moves the original one to the archive. File restore relies on a checkpoint taken at the end of every turn (content-addressed, honours `.gitignore`), so the workspace does not have to be a git repository. Details in [How it differs from other rewind plugins](#how-it-differs-from-other-rewind-plugins).

Targets DSH 0.3.x and 0.4.0-rc.x. 0.3.8 was tested end to end on 0.3.0-rc.5; 0.3.9 re-ran the contract check (18/18), host e2e (14/14) and real-turn e2e (22/22) on 0.4.0-rc.2 with zero plugin code changes. On a 0.2.x host stay on plugin 0.2.2. Contract re-audits after each host upgrade are in [docs/](docs/): [0.2.1-rc.2 → rc.5](docs/compat-rc5.md), [0.2.1-rc.5 → 0.2.2-rc.5](docs/compat-022.md), [0.2.2-rc.5 → 0.3.0-rc.2](docs/compat-030.md), [0.3.0-rc.5 → 0.4.0-rc.2](docs/compat-040.md).

## Screenshots

| Preview before rolling back | Edit the question and resend |
|---|---|
| ![](assets/screenshots/rollback-confirm.png) | ![](assets/screenshots/edit-box.png) |
| After rollback: the new session keeps the history and the question is back in the composer | The "Quick ▾" menu next to the composer |
| ![](assets/screenshots/after-rollback.png) | ![](assets/screenshots/quick-menu.png) |
| The button row under each answer | |
| ![](assets/screenshots/turn-actions.png) | |

## Features

Since 0.3.5 the button row is part of the official assistant action row (host slot `conversation.chat.assistant-actions`, same row as 👍👎, usage and time, placed last).

### Buttons under each answer

| Button | What it does |
|---|---|
| ↶ Roll back here | Forks a new session from before this question and moves the original session to the archive. A confirm bar shows "will restore N files, delete M" first; "also restore workspace files" is checked by default and can be unchecked |
| ✎ Edit & resend | Only on the last one. Opens an edit box for the question, then you choose "roll back to before this question" or "send without rolling back" |
| 🔁 Regenerate | Forks from before this question and asks it again, without touching files |
| 📋 Copy Markdown | Copies this turn's question and answer as Markdown |
| ⭐ Star | Stars or unstars a message; jump back to it later from the list next to the composer |

### The "Quick ▾" menu next to the composer

- Saved prompts: phrases stored locally, click to fill the composer, editable
- Continue: sends "continue"
- Input history: pick from a list, or press ↑↓ in an empty composer
- Starred turns: lists starred messages, click to jump to that turn
- Rest reminder: nudges you after a long stretch, can be turned on or off in the menu

### Host side

- On every `turn/end`, stores a checkpoint of the workspace files (content-addressed snapshot; skips `.git`, `node_modules` and the like; honours `.gitignore`)
- Optionally runs `git commit` before every `turn/start` (on by default)
- Exposes a restore API that returns the workspace to a given turn by event sequence

## Install

The package is not on npm yet; see [docs/RELEASE.md](docs/RELEASE.md) for why. For now install from GitHub or from the prebuilt `.tgz` attached to a GitHub Release on the [Releases](https://github.com/xiaoyuyu6420/dsh-rewind/releases) page (`dsh-rewind-0.3.8.tgz` from v0.3.8 on).

### Desktop: plugin manager

In DSH Desktop, open Settings → Plugins → Add plugin and enter the GitHub URL `https://github.com/xiaoyuyu6420/dsh-rewind`, or the local path of the downloaded `dsh-rewind-0.3.8.tgz`. Fully quit and restart DeepSeek Harness afterwards.

### Command line / web profile

```bash
dsh plugin --profile web add github:xiaoyuyu6420/dsh-rewind                  # tracks main
dsh plugin --profile web add /abs/path/dsh-rewind-0.3.8.tgz                   # pinned version
# once it is on npm: dsh plugin --profile web add @xiaoyuyu6420/dsh-rewind
```

`install.sh` in this repository wraps those channels and finds the CLI bundled with the Desktop app on its own (override with `DSH_CLI=/path/to/dsh`):

```bash
./install.sh                  # desktop profile, from GitHub
./install.sh --npm            # from npm (once published)
./install.sh --tarball FILE   # from a local .tgz
./install.sh --link           # development: link this folder, edits apply after restart
./install.sh --uninstall      # uninstall
PROFILE=web ./install.sh      # other profile (desktop by default)
```

For development use `--link` (a `link:` dependency). A pnpm `file:` dependency is copied, not linked, so you would have to re-run `add` after every edit. Do not change the desktop profile from the command line while the app is running; it holds the profile lock and the command fails with `timed out waiting for the writer lock`. The `headless` profile cannot use this plugin: it injects `webServer` and `connection`, which headless does not provide.

More on installing, configuring and troubleshooting in [docs/INSTALL.md](docs/INSTALL.md).

The unscoped `dsh-rewind` on npm is a different project by l-dot (last updated 2026-08) and has nothing to do with this one. It injects a `conversationEvents` service that no longer exists in DSH 0.2.1, so it does not work on current hosts. This project is the scoped `@xiaoyuyu6420/dsh-rewind`, repository [xiaoyuyu6420/dsh-rewind](https://github.com/xiaoyuyu6420/dsh-rewind).

Release channels and their current status: [docs/RELEASE.md](docs/RELEASE.md).

## Verification

All tests for 0.3.8 pass on DSH 0.3.0-rc.5 (macOS arm64). The 0.2.x records are in [docs/compat-022.md](docs/compat-022.md).

| Test | Command | Result |
|---|---|---|
| Host unit tests | `node scripts/test-host.mjs --strict` | 20/20 (snapshots, restore, auth, git auto-commit, concurrency, blob budget) |
| Real-host boot smoke | `node scripts/e2e-host.mjs` | 14/14 (isolated DSH_HOME, tarball install, boot, client bundle, API 401/405/404) |
| Two real turns | `node scripts/e2e-turn.mjs` | 22/22 (isolated home plus a local fake model endpoint; two real conversation turns, checkpoints written to disk, HTTP restore puts the files back; see [docs/e2e-turn.md](docs/e2e-turn.md)) |
| Client static check | `node scripts/check-client-static.mjs --strict` | PASS (`ctx.<service>` access matches the `inject` declaration; the bundle loads and applies in a sandbox) |
| Runtime contract check | `node scripts/check-runtime-contract.mjs` | 18/18 (`DSH_ASAR` may point at any host asar; run this first after upgrading DSH, see [docs/runtime-contract.md](docs/runtime-contract.md)) |
| GUI walkthrough (0.3.8) | ad-hoc CDP script, not a formal gate | two turns show the button row; ↶ previews "will restore 1 file, delete 1"; after confirming, files are restored, the original session is archived and the question is back in the new session's composer; 0 console errors |

All tests use a temporary `DSH_HOME` and never touch your real `~/.dsh`. The e2e scripts report an explicit SKIP when `dsh`, `pnpm` or the network is unavailable.

## Configuration

Host configuration lives in `~/.dsh/storages/dsh-rewind/config.json`:

```json
{
  "enabled": true,
  "gitAutoCommit": true,
  "gitCommitPrefix": "dsh: checkpoint before turn"
}
```

- `enabled: false`: turns file checkpoints off
- `gitAutoCommit: false`: turns the pre-turn git commit off. The auto commit only runs when the session workspace is the root of the git repository, and is skipped while a merge, rebase or cherry-pick is in progress
- Also tunable: `ignoreNames`, `ignorePatterns`, `trackSizeCap`, `blobSizeCap`, `maxFiles`, `maxTotalBlobBytes`, `enableGitignore`

The client side is stored in the browser's localStorage:

- `dsh-rewind.phrases`: saved prompts
- `dsh-rewind.restIntervalMs`: rest reminder interval, 45 minutes by default
- `dsh-rewind.history.<sessionId>` and `dsh-rewind.stars.<sessionId>`: input history and stars

## How it differs from other rewind plugins

There are more than a dozen rewind plugins for DSH. The left column is this plugin; the right column is the in-place approach, which most of them use.

| | This plugin | In-place rewind |
|---|---|---|
| Conversation | Forks a new session before that question and moves the original one to the archive. History is left as it was | Rewrite or truncate the current session in place |
| Files | A content-addressed checkpoint is stored at the end of every turn (honours `.gitignore`). Restore writes back only the files that turn changed and deletes the ones it added. Works without a git repository | git stash, commits or worktree, or copying whole directories |
| Before restoring | The confirm bar tells you "will restore N files, delete M" first | Usually runs immediately |
| git | Optional: one automatic commit before each turn. Only when the session's working directory is the repository root and no merge or rebase is in progress; on by default, can be turned off | Most do not |
| Other | The "Quick ▾" menu next to the composer | Most only do rewind |

Forking plus file restore is not unique to this plugin. `PerryLink/dsh-checkpoint-rewind` and `Anionex/dsh-turn-rewind` also fork the session and restore files, with more around it (a settings page, per-file selection, diffs, a snapshot before every tool call). What differs here: checkpoints are taken per turn rather than per tool call; there is no settings page, only the confirm bar; zero dependencies; an optional git commit before each turn (`yamingmou/dsh-retrace` has auto-commits too); and the "Quick ▾" menu. If you need per-file selection or diffs, pick one of those two.

## Known limitations

- Restore deletes files. Files created by hand after the checkpoint and not excluded by an ignore rule are removed, and there is no "undo the last restore". The confirm bar previews the number of affected files first, but if the workspace changes between preview and execution, execution wins. Commit or back up important work first, or temporarily set `enabled` to `false`.
- Files larger than `blobSizeCap` (1MB by default) are fingerprinted but their content is not stored, so they are skipped on restore and counted in `skipped`.
- A session workspace that is an ancestor of `$DSH_HOME` (for example the whole home directory) is not tracked, so `~/.dsh` and the credentials in it never end up in a snapshot.
- The button row is mounted into the official assistant action row (`conversation.chat.assistant-actions`, `order:999`, placed last), so it appears once the turn finishes. A running turn has none.
- Input history and stars live in the browser, per session. After a rewind or fork the turn numbers shift, so an old star may point at a different turn.
- For a cold session after a host restart, restore relies on the session persistence log, so the plugin must have created a checkpoint while the session was live.
- Checkpoints live in `~/.dsh/storages/dsh-rewind/` and are evicted by `maxTotalBlobBytes`. If the session workspace contains credential directories (for example the default workspace is inside your home directory), those files go into snapshots too. Exclude them with `ignoreNames` or `ignorePatterns`, or do not use a sensitive directory as a session workspace.
- The button row and confirm bar are `position: fixed` layers anchored to the row. A transform or filter on an ancestor element could offset them; this has not happened on current hosts.
- Web and desktop profiles only. The plugin injects `webServer` and `connection` (restore goes over HTTP); the `headless` profile has neither, so the plugin never applies there. No checkpoints under `dsh --profile headless` is expected.

## Crash handling

DSH clears an entire slot when a renderer throws: it logs `slot entry crashed in '<slot>'` and blanks that slot. So the plugin is written so that a crash only takes down its own piece:

- Every slot entry is wrapped in a React error boundary; on error the subtree unmounts and renders `null`
- Snapshot computation goes through `safeCompute`; an exception returns a fallback value
- Async flows go through `runGuarded`; an exception becomes a uniform result and is not rethrown
- DOM access goes through `safeDom`
- When admission is unavailable the handler fails closed and returns 503

Worst case: one slot silently disappears and the console gets one `[dsh-rewind] slot entry crashed` line. No blank page, no effect on other plugins.

## Layout

```
dsh-rewind/
  index.js            Host half: file checkpoints, git auto-commit, restore API
  client.js           Client half: slot UI, buttons, Quick menu
  cordis.patch.yml    Loader plugin row
  package.json        dsh.bundle.patch + dsh.client
  install.sh          Install/uninstall into the desktop profile (link for development)
  locale/*.json       Display name and description (zh/en)
  scripts/            Tests: host unit tests, real-host boot smoke, client static check, runtime contract check
  docs/               Install guide, contract audits, fix records, test report, version compatibility, runtime contract
  icon.svg            package icon
  assets/             Marketplace assets: icon-180.png and 5 screenshots under screenshots/
  screenshots.json    Screenshot manifest read by plugin marketplaces
  .github/workflows/  release.yml packs the tarball and creates the GitHub Release on tag
```

## License

MIT, see [LICENSE](LICENSE)
