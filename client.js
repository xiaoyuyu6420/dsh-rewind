// Client half of @xiaoyuyu6420/dsh-rewind (crash-hardened).
//
// Rendering contract: this plugin MUST NOT crash a host slot. Any uncaught
// throw inside a slot renderer makes DSH log `slot entry crashed in '<slot>'`
// and blank that slot entry. Every slot entry therefore goes through
// SlotErrorBoundary, every pure computation through safeCompute, every async
// flow through runGuarded, and every DOM touch through safeDom.
//
// 操作行挂在助手消息的官方操作行:槽 conversation.chat.assistant-actions
// (list/session,owner props `{ messageId }` = closing.finalNode.messageId),
// 由官方 MessageIconActions 以 extraActions 渲染在 👍👎/用量/时间 同一行,
// 用 CSS order:999 排到最末。节点查找认 data.finalNode.messageId(0.3.0 的
// assistant-step 没有 data.messageId;0.3.1 的失败即因按 data.messageId 找不到)。
// open via `uiWorkspace.openSession`, archive via `workspaces.archiveSession({ sessionId })`,
// prompt via `session.prompt([{ type: "text", text }], "queue")`,
// create accepts `{ workspaceId }` or `{ cwd }`.
window.__ModuleLoader__.load({
  id: "@xiaoyuyu6420/dsh-rewind",
  factory(require) {
    const React = require("react");
    const { useState, useEffect, useRef, useCallback, Component } = React;
    const h = React.createElement;

    const NS = "dsh-rewind";

    const ZH = {
      rollback: "回退到此",
      rollbackConfirm: "确认回退？将从这条提问之前分叉新会话，原会话移入归档",
      rollbackBusy: "回退中…",
      rollbackPreviewChecking: "正在检查工作区改动…",
      rollbackPreview: "将还原 {restored} 个文件，删除 {deleted} 个",
      rollbackPreviewPartial: "将还原 {restored} 个文件，删除 {deleted} 个（{skipped} 个跳过）",
      rollbackPreviewNone: "本会话没有可还原的文件记录",
      rollbackPreviewNothing: "工作区与检查点一致，无需还原",
      rollbackPreviewFailed: "无法预览文件改动：{message}",
      rollbackDone: "已回退：还原 {restored} 个文件，删除 {deleted} 个",
      rollbackPartial: "已回退：还原 {restored} 个文件，删除 {deleted} 个（{skipped} 个跳过）",
      rollbackNone: "已回退（本会话没有可还原的文件记录）",
      rollbackUnchanged: "已回退（工作区没有需要还原的改动）",
      restoreFailed: "对话已回退，但工作区文件还原失败：{message}",
      restoreFiles: "同时还原工作区文件",
      forkFailed: "创建子会话失败",
      edit: "修改并重发",
      editPlaceholder: "修改这条提问…",
      editRollback: "回退到这条提问之前（不勾选＝直接发送）",
      editConfirm: "确认",
      sendFailed: "发送失败",
      editBusy: "处理中…",
      regenerate: "重新生成（保留文件）",
      regenerateFailed: "重新生成失败",
      copyMarkdown: "复制本轮问答为 Markdown",
      copyDone: "已复制",
      copyFailed: "复制失败",
      star: "收藏这条消息",
      starRemove: "取消收藏",
      continueBtn: "继续",
      continueText: "继续",
      continueFailed: "发送「继续」失败",
      history: "输入历史",
      historyEmpty: "暂无历史",
      phrasePanel: "常用提示词",
      phraseEdit: "编辑",
      phraseSave: "保存",
      phraseEmpty: "暂无短语，点「编辑」添加",
      phraseHint: "每行一条短语",
      starred: "收藏的消息",
      starredEmpty: "暂无收藏",
      starTurn: "第 {turn} 轮",
      cancel: "取消",
      confirm: "确认",
      errorPrefix: "操作失败：",
      mood: "状态",
      quickMenu: "快捷",
      quickMenuTitle: "快捷工具：提示词 / 历史 / 收藏 / 休息提醒",
      quickBack: "返回",
      restReminder: "休息提醒",
      restOn: "开",
      restOff: "关",
      "mood.cheer1": "这轮结束啦，辛苦 ☕",
      "mood.cheer2": "搞定 ✨ 继续加油",
      "mood.cheer3": "稳稳的，挺好 🌿",
      "mood.cheer4": "想换个方向？点 ↶ 就能回退",
      "mood.rest1": "已经忙了一阵，起来走走 🧋",
      "mood.rest2": "喝口水，看看远处 🌿"
    };
    const EN = {
      rollback: "Roll back here",
      rollbackConfirm: "Confirm rollback? A new session will be forked before this question and the current one archived",
      rollbackBusy: "Rolling back…",
      rollbackPreviewChecking: "Checking workspace changes…",
      rollbackPreview: "Will restore {restored} files and delete {deleted}",
      rollbackPreviewPartial: "Will restore {restored} files and delete {deleted} ({skipped} skipped)",
      rollbackPreviewNone: "No restorable file records for this session",
      rollbackPreviewNothing: "Workspace matches the checkpoint — nothing to restore",
      rollbackPreviewFailed: "Could not preview file changes: {message}",
      rollbackDone: "Rolled back: restored {restored} files, deleted {deleted}",
      rollbackPartial: "Rolled back: restored {restored}, deleted {deleted} ({skipped} skipped)",
      rollbackNone: "Rolled back (no restorable file records for this session)",
      rollbackUnchanged: "Rolled back (no workspace changes to restore)",
      restoreFailed: "Conversation rolled back, but restoring workspace files failed: {message}",
      restoreFiles: "Also restore workspace files",
      forkFailed: "Failed to create the forked session",
      edit: "Edit & resend",
      editPlaceholder: "Edit this question…",
      editRollback: "Roll back to before this question (unchecked = send as-is)",
      editConfirm: "Confirm",
      sendFailed: "Send failed",
      editBusy: "Working…",
      regenerate: "Regenerate (keep files)",
      regenerateFailed: "Regenerate failed",
      copyMarkdown: "Copy this turn as Markdown",
      copyDone: "Copied",
      copyFailed: "Copy failed",
      star: "Star this message",
      starRemove: "Unstar",
      continueBtn: "Continue",
      continueText: "Continue",
      continueFailed: "Sending “continue” failed",
      history: "Input history",
      historyEmpty: "No history",
      phrasePanel: "Saved prompts",
      phraseEdit: "Edit",
      phraseSave: "Save",
      phraseEmpty: "No saved prompts, click Edit to add",
      phraseHint: "One prompt per line",
      starred: "Starred messages",
      starredEmpty: "No starred messages",
      starTurn: "Turn {turn}",
      cancel: "Cancel",
      confirm: "Confirm",
      errorPrefix: "Failed: ",
      mood: "Status",
      quickMenu: "Quick",
      quickMenuTitle: "Quick tools: prompts / history / stars / rest reminder",
      quickBack: "Back",
      restReminder: "Rest reminder",
      restOn: "On",
      restOff: "Off",
      "mood.cheer1": "That turn's done — nice work ☕",
      "mood.cheer2": "Done ✨ keep going",
      "mood.cheer3": "Smooth 🌿",
      "mood.cheer4": "Want a do-over? Hit ↶ to rewind",
      "mood.rest1": "You've been at it a while — stretch 🧋",
      "mood.rest2": "Water break, look away for a bit 🌿"
    };

    // ---- module-level state ----
    let pluginCtx = null;
    let currentSessionId = null;
    let historyIndex = -1;
    const historyCache = new Map();
    const wrappedSessions = new Set();

    // ---- crash-proofing primitives ----

    /** Run a pure-ish computation; on throw, return `fallback` instead of crashing the slot. */
    function safeCompute(fallback, fn) {
      try { return fn(); } catch (error) { console.error("[dsh-rewind] compute failed:", error); return fallback; }
    }

    /** Run an async flow; never throws — always resolves to { ok, value?, message? }. */
    async function runGuarded(fn) {
      try {
        const value = await fn();
        return { ok: true, value };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error("[dsh-rewind] action failed:", error);
        return { ok: false, message };
      }
    }

    /** Touch the DOM without ever throwing or returning a value we depend on. */
    function safeDom(fn) {
      try { fn(); return true; } catch { return false; }
    }

    /** Read localStorage as a parsed value, or `fallback` on any failure. */
    function readStore(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null || raw === undefined) return fallback;
        const parsed = JSON.parse(raw);
        return parsed ?? fallback;
      } catch { return fallback; }
    }
    function writeStore(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
    }

    /** Awaited value that resolves even if the promise rejects. */
    async function settle(promise) {
      try { const value = await promise; return { ok: true, value }; }
      catch (error) { return { ok: false, error }; }
    }

    // ---- helpers ----
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    async function callApi(method, payload) {
      const res = await fetch(`/dsh-rewind/api/${method}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload)
      });
      let body = null;
      try { body = await res.json(); } catch {}
      if (body === null || body.ok !== true) {
        throw new Error(body?.error?.message ?? `dsh-rewind ${method} failed (HTTP ${res.status})`);
      }
      return body.value;
    }

    /** Cancel a running turn; never throws. */
    async function cancelIfRunning(ctx, sessionId) {
      const binding = safeCompute(undefined, () => ctx.sessions.binding(sessionId));
      if (binding === undefined || binding.session === undefined) return;
      await settle(binding.session.cancel());
    }

    /** Archive the old session; never throws. Signature is (sessionId, options?) on the client. */
    async function archive(ctx, sessionId) {
      await settle(ctx.workspaces.archiveSession(sessionId));
    }

    /** Replace the composer draft for a session; never throws. */
    async function setDraftOn(ctx, sessionId, text) {
      const conversation = safeCompute(undefined, () => ctx.get("conversation"));
      if (conversation === undefined) return false;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const scope = safeCompute(undefined, () => ctx.sessions.scope(sessionId));
        const ok = safeCompute(false, () => {
          const input = conversation.input.for(scope);
          input.setDraft(text);
          safeCompute(false, () => { input.focus(); return true; });
          return true;
        });
        if (ok) {
          // 编辑器可能还没挂载:再补几次 focus(每次都重取 scope;失败无妨)。
          void (async () => {
            for (let i = 0; i < 12; i += 1) {
              await sleep(80);
              let done = false;
              try {
                const s = ctx.sessions.scope(sessionId);
                if (s !== undefined) { conversation.input.for(s).focus(); done = true; }
              } catch {}
              if (done) return;
            }
          })();
          return true;
        }
        await sleep(50);
      }
      return false;
    }

    /** Send one text block into a session; returns whether the host accepted it. */
    async function sendText(ctx, sessionId, text) {
      const binding = safeCompute(undefined, () => ctx.sessions.binding(sessionId));
      if (binding === undefined || binding.session === undefined) return false;
      const result = await settle(binding.session.prompt([{ type: "text", text }], "queue"));
      if (!result.ok) return false;
      return result.value === undefined ? true : result.value.ok !== false;
    }

    /**
     * Cut the conversation back to `boundarySeqOrNull` and open the child.
     * Never throws. Restoring files happens best-effort — a restore failure
     * still leaves the conversation cut complete, and is reported separately.
     */
    async function cutBefore(ctx, sessionId, boundarySeqOrNull, restoreFiles, draftText) {
      await cancelIfRunning(ctx, sessionId);
      const cut = { childId: null, restore: null, restoreError: "" };
      const createOrFork = async () => {
        if (boundarySeqOrNull === null) {
          const cwd = safeCompute(undefined, () => ctx.sessions.list.getSnapshot().byId[sessionId]?.cwd);
          const workspace = safeCompute(undefined, () => {
            const items = ctx.workspaces.list.getSnapshot().items;
            return Array.isArray(items) ? items.find((i) => i !== null && i.path === cwd) : undefined;
          });
          const request = workspace !== undefined && workspace.workspaceId !== undefined
            ? { workspaceId: workspace.workspaceId }
            : (typeof cwd === "string" && cwd !== "" ? { cwd } : {});
          return ctx.sessions.create(request);
        }
        return ctx.sessions.fork({ sessionId, atSeq: boundarySeqOrNull });
      };

      const created = await settle(createOrFork());
      if (created.ok && (typeof created.value === "string" || typeof created.value === "number")) {
        cut.childId = String(created.value);
      }

      if (restoreFiles) {
        const payload = boundarySeqOrNull === null
          ? { sessionId, baseline: true, dryRun: false }
          : { sessionId, atSeq: boundarySeqOrNull, dryRun: false };
        const restored = await settle(callApi("restore", payload));
        if (restored.ok) cut.restore = restored.value ?? null;
        else cut.restoreError = restored.error instanceof Error ? restored.error.message : String(restored.error);
      }

      if (cut.childId !== null) {
        safeCompute(undefined, () => ctx.uiWorkspace.openSession(cut.childId));
        if (typeof draftText === "string" && draftText !== "") await setDraftOn(ctx, cut.childId, draftText);
        // Archive only after the child exists and was opened: a failed fork keeps
        // the current session selectable instead of archiving it for nothing.
        await archive(ctx, sessionId);
      }
      return cut;
    }

    async function copyText(text) {
      try { await navigator.clipboard.writeText(text); return true; }
      catch {
        return safeCompute(false, () => {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          return true;
        });
      }
    }

    // ---- input history ----
    function historyKey(sessionId) { return `dsh-rewind.history.${sessionId}`; }
    function loadHistory(sessionId) {
      const arr = readStore(historyKey(sessionId), []);
      if (!Array.isArray(arr)) return [];
      return arr.filter((s) => typeof s === "string" && s !== "");
    }
    function saveHistory(sessionId, arr) { writeStore(historyKey(sessionId), arr.slice(-50)); }
    function ensurePromptWrapped(sessionId) {
      if (pluginCtx === null || wrappedSessions.has(sessionId)) return;
      const binding = safeCompute(undefined, () => pluginCtx.sessions.binding(sessionId));
      if (binding === undefined || binding.session === undefined) return;
      const session = binding.session;
      if (session.__rewindHistoryWrapped === true) return;
      session.__rewindHistoryWrapped = true;
      wrappedSessions.add(sessionId);
      const original = safeCompute(null, () => session.prompt.bind(session));
      if (original === null) return;
      session.prompt = async (content, mode, signal, requestId) => {
        const text = safeCompute("", () => {
          if (typeof content === "string") return content;
          if (Array.isArray(content)) return content.filter((b) => b?.type === "text").map((b) => b.text ?? "").join("\n");
          return "";
        });
        if (text.trim() !== "") {
          const arr = loadHistory(sessionId);
          arr.push(text);
          saveHistory(sessionId, arr);
          historyCache.set(sessionId, arr);
          historyIndex = -1;
        }
        return original(content, mode, signal, requestId);
      };
    }
    function setDraftNow(sessionId, text) { void setDraftOn(pluginCtx, sessionId, text); }

    // ---- starred ----
    function starsKey(sessionId) { return `dsh-rewind.stars.${sessionId}`; }
    function loadStars(sessionId) {
      const arr = readStore(starsKey(sessionId), []);
      if (!Array.isArray(arr)) return [];
      return arr.filter((n) => Number.isInteger(n));
    }
    function saveStars(sessionId, arr) { writeStore(starsKey(sessionId), arr); }
    function jumpToTurn(turn) {
      safeDom(() => {
        const el = document.querySelector(`[data-chat-turn="${turn}"]`);
        if (el !== null && typeof el.scrollIntoView === "function") {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    // ---- snapshot helpers (all wrapped by safeCompute at call sites) ----
    function textOfContent(content) {
      if (!Array.isArray(content)) return "";
      return content.filter((block) => block?.type === "text" && typeof block.text === "string").map((block) => block.text).join("\n");
    }
    function completedTurnEnds(chatSnap) {
      const ends = new Map();
      const turns = chatSnap.timeline?.turns;
      if (turns === undefined || typeof turns.values !== "function") return ends;
      for (const turn of turns.values()) {
        if (turn !== null && turn !== undefined && turn.end !== undefined && turn.end !== null) {
          ends.set(turn.turn, turn.end.seq);
        }
      }
      return ends;
    }
    /**
     * Resolve the user node and cut boundaries for one finished turn.
     * `conversation.chat.turnTail` hands us `{ turn, seq }`; the question node is
     * located by the turn it belongs to (fallback: last user node at/before seq).
     */
    function analyzeTurn(chatSnap, turnNumber, closingSeq) {
      if (!Number.isInteger(turnNumber)) return null;
      const nodes = safeCompute([], () => [...chatSnap.nodes.values()]);
      let userNode;
      for (const n of nodes) {
        if (n === null || n === undefined || n.kind !== "user") continue;
        const location = n.location;
        const located = location !== null && location !== undefined && (location.kind === "turn" || location.kind === "step")
          ? Number(location.turn?.turn)
          : undefined;
        if (located === turnNumber) { userNode = n; break; }
      }
      if (userNode === undefined) {
        let best;
        for (const n of nodes) {
          if (n === null || n === undefined || n.kind !== "user" || typeof n.anchorSeq !== "number") continue;
          if (typeof closingSeq === "number" && n.anchorSeq > closingSeq) continue;
          if (best === undefined || n.anchorSeq > best.anchorSeq) best = n;
        }
        userNode = best;
      }
      if (userNode === undefined) return null;
      const nodeSeq = typeof userNode.anchorSeq === "number" ? userNode.anchorSeq : closingSeq;
      const userText = textOfContent(userNode.data?.content);
      const ends = completedTurnEnds(chatSnap);
      const previousCompleted = [...ends.keys()].filter((c) => Number.isInteger(c) && c < turnNumber).sort((a, b) => a - b).at(-1);
      const boundarySeq = previousCompleted === undefined ? null : ends.get(previousCompleted) ?? null;
      const order = safeCompute([], () => chatSnap.timeline?.turnOrder);
      const isLastQuestion = Array.isArray(order) && order.length > 0 && order.at(-1) === turnNumber;
      return { turn: turnNumber, nodeSeq, userText, isLastQuestion, boundarySeq };
    }
    /**
     * Resolve one assistant message (official owner props `messageId` of
     * `conversation.chat.assistant-actions`) to its turn, then reuse the
     * turn-level analysis.
     *
     * 0.3.0 chat: TurnTailNodeView passes `closing.finalNode.messageId` ——
     * `closing` 是 `turn-tail` 的 `closing`(取自 assistant-step 的 `data.finalNode`),
     * 所以节点查找要认 `data.finalNode.messageId`(而不是 `data.messageId`)。
     */
    function analyzeAssistantMessage(chatSnap, messageId) {
      if (messageId === undefined || messageId === null) return null;
      const want = String(messageId);
      const nodes = safeCompute([], () => [...chatSnap.nodes.values()]);
      for (const n of nodes) {
        if (n === null || n === undefined) continue;
        const mid = n.data?.finalNode?.messageId ?? n.data?.messageId ?? n.messageId;
        if (mid === undefined || mid === null || String(mid) !== want) continue;
        let tn;
        if (typeof n.data?.turn === "number" && Number.isInteger(n.data.turn)) tn = n.data.turn;
        const location = n.location;
        if (tn === undefined && location !== null && location !== undefined && (location.kind === "turn" || location.kind === "step")) {
          const v = Number(location.turn?.turn);
          if (Number.isInteger(v)) tn = v;
        }
        if (tn === undefined) {
          const order = safeCompute([], () => chatSnap.timeline?.turnOrder);
          if (Array.isArray(order)) {
            for (const turn of order) {
              const keys = safeCompute([], () => chatSnap.locations.getTurn(turn));
              if (Array.isArray(keys) && keys.includes(n.key)) { tn = Number(turn); break; }
            }
          }
        }
        if (Number.isInteger(tn)) return analyzeTurn(chatSnap, tn, n.data?.finalNode?.seq);
      }
      return null;
    }
    /** Assistant text of one turn. Blocks use `kind` in 0.2.x (ui-chat assistantText); accept `type` too. */
    function assistantTextOfTurn(chatSnap, turn) {
      const keys = safeCompute([], () => chatSnap.locations.getTurn(turn));
      const parts = [];
      for (const key of keys) {
        const n = safeCompute(undefined, () => chatSnap.nodes.get(key));
        if (n === undefined || n === null || n.kind !== "assistant-step") continue;
        const blocks = n.data?.blocks;
        if (Array.isArray(blocks)) {
          for (const b of blocks) {
            const isText = b?.kind === "text" || b?.type === "text";
            if (isText && typeof b.text === "string" && b.text.trim() !== "") parts.push(b.text);
          }
        }
      }
      return parts.join("\n\n");
    }

    // ---- icons ----
    // 操作行图标与官方 👍👎/复制 同一套:优先用 @deepseek-ai/dsh-client-ui-primitives 的
    // 线性图标组件(16px),拿不到再退回同尺寸同线宽(1.5)的本地 SVG。
    let uiPrimitives = null;
    try { uiPrimitives = require("@deepseek-ai/dsh-client-ui-primitives/client"); } catch { uiPrimitives = null; }
    const svgProps = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
    const UndoIcon = () => h("svg", svgProps, h("path", { d: "M4.2 6.5h5.3a3.5 3.5 0 0 1 0 7H5.5" }), h("path", { d: "M6.8 3.6 3.6 6.5l3.2 2.9" }));
    const EditIcon = (uiPrimitives && uiPrimitives.IconEditOutlineRegular) || (() => h("svg", svgProps, h("path", { d: "M11.2 2.8 13.2 4.8 5.4 12.6l-3 .9.9-3z" }), h("path", { d: "m10.2 3.8 2 2" })));
    const RegenerateIcon = (uiPrimitives && uiPrimitives.IconRefreshOutlineRegular) || (() => h("svg", svgProps, h("path", { d: "M13 8a5 5 0 1 1-1.5-3.5" }), h("path", { d: "M13 2v3h-3" })));
    const CopyIcon = (uiPrimitives && uiPrimitives.IconCopyOutlineRegular) || (() => h("svg", svgProps, h("rect", { x: 5, y: 5, width: 8, height: 8, rx: 1 }), h("path", { d: "M3 11V4a1 1 0 0 1 1-1h7" })));
    const StarIcon = ({ filled }) => h("svg", { ...svgProps, fill: filled ? "currentColor" : "none" }, h("path", { d: "M8 2l1.8 3.6 4 .6-2.9 2.8.7 4L8 11.2 4.4 13l.7-4L2.2 6.2l4-.6z" }));
    const ContinueIcon = () => h("svg", { ...svgProps, fill: "currentColor", stroke: "none" }, h("path", { d: "M5 3l8 5-8 5z" }));
    const HistoryIcon = () => h("svg", svgProps, h("path", { d: "M3 12a9 9 0 1 1 1.5-6.5" }), h("path", { d: "M3 3v4h4" }), h("path", { d: "M8 5v4l3 2" }));
    const PhraseIcon = () => h("svg", { ...svgProps, strokeWidth: 1.5 }, h("path", { d: "M3 5h10M5 3h6l2 2v9H5z" }), h("path", { d: "M6 9h4M6 11h2" }));

    const textButtonStyle = { border: "none", background: "transparent", cursor: "pointer", color: "var(--dsw-alias-label-secondary, inherit)", padding: "0 6px", height: 22, borderRadius: 6, fontSize: 12 };

    /**
     * Last line of defence: if anything below throws during render, unmount the
     * whole subtree and render nothing. The host slot stays alive.
     */
    class SlotErrorBoundary extends Component {
      constructor(props) {
        super(props);
        this.state = { crashed: false };
      }
      static getDerivedStateFromError() { return { crashed: true }; }
      componentDidCatch(error) { console.error(`[dsh-rewind] slot entry crashed (${this.props.label ?? "slot"}):`, error); }
      render() {
        if (this.state.crashed) return null;
        return this.props.children ?? null;
      }
    }
    const guardSlot = (label, element) => h(SlotErrorBoundary, { label }, element);

    /** Subscribe to a host snapshot hook defensively; a missing hook yields the fallback. */
    function useSnapshot(useHook, fallback, select) {
      if (typeof useHook !== "function") return fallback;
      return useHook((snap) => safeCompute(fallback, () => select(snap)));
    }

    // ---- per-turn action row: 并入助手消息的官方操作行(👍👎/用量/时间同一行,排最末) ----
    function TurnActions(props) {
      // Owner props from `conversation.chat.assistant-actions`: { messageId }(closing.finalNode.messageId)。
      // 由 messageId 找 assistant 节点(data.finalNode.messageId),取 turn,再走 analyzeTurn。
      const { messageId, sessionId, useChat, t, ctx } = props;
      // Selectors MUST return primitives: the session standard hook is
      // useSyncExternalStoreWithSelector bound to a freshly created selector
      // identity on every render, so a fresh object would read as a changed
      // snapshot forever. The info tuple is encoded into one stable string.
      const infoKey = useSnapshot(useChat, "", (snap) => {
        const q = analyzeAssistantMessage(snap, messageId);
        if (q === null) return "";
        return [q.turn, q.nodeSeq ?? "", q.boundarySeq ?? "", q.isLastQuestion ? 1 : 0, q.userText].join("\u0000");
      });
      const info = safeCompute(null, () => {
        if (typeof infoKey !== "string" || infoKey === "") return null;
        const parts = infoKey.split("\u0000");
        const turn = Number(parts[0]);
        if (!Number.isInteger(turn)) return null;
        return {
          turn,
          nodeSeq: parts[1] === "" ? undefined : Number(parts[1]),
          boundarySeq: parts[2] === "" ? null : Number(parts[2]),
          isLastQuestion: parts[3] === "1",
          userText: parts.slice(4).join("\u0000")
        };
      });
      const mdText = useSnapshot(useChat, "", (snap) => {
        const q = analyzeAssistantMessage(snap, messageId);
        if (q === null) return "";
        return `## Q\n${q.userText}\n\n## A\n${assistantTextOfTurn(snap, q.turn)}`;
      });
      const [confirming, setConfirming] = useState(false);
      const [preview, setPreview] = useState(null);
      const [editing, setEditing] = useState(false);
      const [editText, setEditText] = useState("");
      const [editRollback, setEditRollback] = useState(true);
      const [restoreFiles, setRestoreFiles] = useState(true);
      const [busy, setBusy] = useState(false);
      const [note, setNote] = useState(null);
      const [starred, setStarred] = useState(() => safeCompute(false, () => loadStars(sessionId).includes(info?.turn)));

      useEffect(() => {
        const turn = info?.turn;
        setStarred(turn !== undefined && safeCompute(false, () => loadStars(sessionId).includes(turn)));
      }, [sessionId, info?.turn]);

      // 面板(编辑框/确认条/提示)用 position: fixed 悬浮在操作行下方:宿主操作行固定 28px 高、
      // 滚动区域底部还会裁剪溢出内容,流内展开会被裁掉或把图标行顶到正文上;fixed 不受裁剪影响。
      // 位置按操作行 rect 计算(右边缘对齐,下方放不下时翻到上方),滚动/缩放时跟随。
      const hasPopover = editing || confirming || busy || note !== null;
      const anchorRef = useRef(null);
      const floatRef = useRef(null);
      const [floatPos, setFloatPos] = useState(null);
      const useIsoLayoutEffect = React.useLayoutEffect ?? useEffect;
      useIsoLayoutEffect(() => {
        if (!hasPopover) { setFloatPos(null); return; }
        const place = () => {
          safeDom(() => {
            const a = anchorRef.current, p = floatRef.current;
            if (!a || !p) return;
            const r = a.getBoundingClientRect();
            const vw = window.innerWidth, vh = window.innerHeight;
            const w = p.offsetWidth || 320, h = p.offsetHeight || 40;
            const left = Math.round(Math.max(8, Math.min(r.right - w, vw - w - 8)));
            let top = Math.round(r.bottom + 6);
            if (top + h > vh - 8) top = Math.round(Math.max(8, r.top - h - 6));
            setFloatPos((old) => (old !== null && old.left === left && old.top === top ? old : { left, top }));
          });
        };
        place();
        window.addEventListener("resize", place);
        window.addEventListener("scroll", place, true);
        return () => {
          window.removeEventListener("resize", place);
          window.removeEventListener("scroll", place, true);
        };
      }, [hasPopover, editing, confirming, busy, note, preview]);

      if (info === null) return null;
      const canEdit = info.isLastQuestion === true;

      const show = (text, tone) => setNote({ text, tone: tone ?? "info" });

      const doRollback = async (restore, draftText) => {
        setBusy(true);
        setNote(null);
        const result = await runGuarded(() => cutBefore(ctx, sessionId, info.boundarySeq, restore, draftText));
        if (!result.ok) {
          setBusy(false);
          show(t("errorPrefix") + result.message, "error");
          return;
        }
        const cut = result.value;
        if (cut.childId === null) {
          setBusy(false);
          show(t("errorPrefix") + t("forkFailed"), "error");
          return;
        }
        if (cut.restoreError !== "") {
          show(t("restoreFailed", { message: cut.restoreError }), "error");
        } else if (restore) {
          const r = cut.restore;
          const restored = r?.restored?.length ?? 0;
          const deleted = r?.deleted?.length ?? 0;
          const skipped = r?.skipped?.length ?? 0;
          if (r === null || r === undefined || (restored === 0 && deleted === 0)) {
            show(r?.mode === "none" || r === null || r === undefined ? t("rollbackNone") : t("rollbackUnchanged"), "info");
          } else if (skipped > 0) {
            show(t("rollbackPartial", { restored, deleted, skipped }), "info");
          } else {
            show(t("rollbackDone", { restored, deleted }), "info");
          }
        }
        setBusy(false);
      };

      // 打开确认条时先做一次 dryRun 预览,把「将还原 N 个文件、删除 M 个」摆给用户看
      // (还原是破坏性的,先给影响面);预览失败不阻断确认。
      const previewRestore = async () => {
        setPreview(null);
        const payload = info.boundarySeq === null
          ? { sessionId, baseline: true, dryRun: true }
          : { sessionId, atSeq: info.boundarySeq, dryRun: true };
        const result = await settle(callApi("restore", payload));
        if (result.ok) {
          const r = result.value ?? {};
          setPreview({
            ok: true,
            mode: r.mode,
            restored: Array.isArray(r.restored) ? r.restored.length : 0,
            deleted: Array.isArray(r.deleted) ? r.deleted.length : 0,
            skipped: Array.isArray(r.skipped) ? r.skipped.length : 0
          });
        } else {
          setPreview({ ok: false, message: result.error instanceof Error ? result.error.message : String(result.error) });
        }
      };

      const onRollback = () => {
        if (busy) return;
        if (!confirming) { setConfirming(true); void previewRestore(); return; }
        setConfirming(false);
        void doRollback(restoreFiles, undefined);
      };
      const onEdit = () => {
        if (busy || !canEdit) return;
        // 点 ✎ 只打开编辑框(预填原文,可改),不立刻回退;改完文字后再选要不要回退。
        setConfirming(false);
        setEditText(info.userText);
        setEditRollback(true);
        setEditing(true);
      };
      const cancelEdit = () => { setEditing(false); };
      const confirmEdit = async () => {
        const text = editText.trim();
        if (text === "" || busy) return;
        setEditing(false);
        if (editRollback) {
          // 勾选「回退到这条提问之前」:分叉新会话,并把改好的文字填进新会话输入框(聚焦,可直接回车发送)
          await doRollback(false, text);
        } else {
          // 不勾选:不回退,把修改后的文字作为一条新消息发送到当前会话
          setBusy(true);
          setNote(null);
          const sent = await runGuarded(() => sendText(ctx, sessionId, text));
          setBusy(false);
          if (!sent.ok || sent.value !== true) show(t("errorPrefix") + t("sendFailed"), "error");
        }
      };
      const onRegenerate = async () => {
        if (busy) return;
        setBusy(true);
        setNote(null);
        const result = await runGuarded(async () => {
          const cut = await cutBefore(ctx, sessionId, info.boundarySeq, false, undefined);
          if (cut.childId === null) return { ok: false };
          for (let attempt = 0; attempt < 40; attempt += 1) {
            const sent = await sendText(ctx, cut.childId, info.userText);
            if (sent) return { ok: true };
            await sleep(50);
          }
          return { ok: false };
        });
        setBusy(false);
        if (!result.ok || result.value?.ok !== true) show(t("regenerateFailed"), "error");
      };
      const onCopy = async () => {
        const ok = await runGuarded(() => copyText(typeof mdText === "string" ? mdText : ""));
        if (ok.ok && ok.value === true) show(t("copyDone"), "info");
        else show(t("copyFailed"), "error");
      };
      const onStar = () => {
        safeDom(() => {
          const next = loadStars(sessionId);
          const i = next.indexOf(info.turn);
          if (i >= 0) next.splice(i, 1); else next.push(info.turn);
          saveStars(sessionId, next);
          setStarred(i < 0);
        });
      };

      const chip = { display: "inline-flex", alignItems: "center", gap: 6, fontSize: "12px", color: "var(--dsw-alias-label-secondary, inherit)" };
      // 悬浮面板容器 + 不透明底(盖在正文/输入框上方时不透字);data-action-ongoing 沿用宿主
      // 约定,让"悬停才显示"的操作行在面板打开期间保持可见。
      const popover = { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 };
      const panelSurface = { background: "var(--dsw-alias-bg-layer-2, #fff)", boxShadow: "0 6px 18px rgba(0, 0, 0, 0.14)", borderRadius: "8px" };

      return h("div",
        { ref: anchorRef, "data-action-ongoing": hasPopover ? "1" : undefined, style: { display: "inline-flex", alignItems: "center", margin: "0 0 0 4px", order: 999 }, "data-dsh-rewind-actions": `t${info.turn}` },
        h("div", { style: { display: "flex", alignItems: "center", gap: 8, height: 28 } },
          h("button", {
            type: "button", className: "rc-icon-btn", disabled: busy,
            style: confirming ? { color: "#fff", background: "#d9534f" } : undefined,
            title: confirming ? t("rollbackConfirm") : t("rollback"), "aria-label": confirming ? t("rollbackConfirm") : t("rollback"), onClick: onRollback
          }, h(UndoIcon)),
          canEdit ? h("button", { type: "button", className: "rc-icon-btn", disabled: busy, title: t("edit"), "aria-label": t("edit"), onClick: onEdit }, h(EditIcon)) : null,
          h("button", { type: "button", className: "rc-icon-btn", disabled: busy, title: t("regenerate"), "aria-label": t("regenerate"), onClick: () => void onRegenerate() }, h(RegenerateIcon)),
          h("button", { type: "button", className: "rc-icon-btn", title: t("copyMarkdown"), "aria-label": t("copyMarkdown"), onClick: () => void onCopy() }, h(CopyIcon)),
          h("button", { type: "button", className: "rc-icon-btn", style: starred ? { color: "var(--dsw-alias-label-secondary)" } : undefined, title: starred ? t("starRemove") : t("star"), "aria-label": starred ? t("starRemove") : t("star"), onClick: onStar }, h(StarIcon, { filled: starred }))
        ),
        hasPopover ? h("div", { ref: floatRef, "data-dsh-rewind-float": "1", style: { position: "fixed", zIndex: 1000, left: floatPos !== null ? floatPos.left : -9999, top: floatPos !== null ? floatPos.top : -9999, ...popover } },
        editing ? h("div", { style: { ...chip, ...panelSurface, flexDirection: "column", alignItems: "stretch", gap: 6, padding: "6px 8px", border: "1px solid var(--dsw-alias-border-l1, #333)", width: 380, maxWidth: "70vw" } },
          h("textarea", {
            value: editText, onChange: (e) => setEditText(e.target.value), rows: 3, autoFocus: true, placeholder: t("editPlaceholder"),
            style: { width: "100%", boxSizing: "border-box", resize: "vertical", fontSize: 13, lineHeight: 1.5, padding: 6, borderRadius: 6, border: "1px solid var(--dsw-alias-border-l1, #333)", background: "transparent", color: "inherit", fontFamily: "inherit" },
            onKeyDown: (e) => { if (e.key === "Escape") cancelEdit(); }
          }),
          h("label", { style: { ...chip, cursor: "pointer" } },
            h("input", { type: "checkbox", checked: editRollback, onChange: (e) => setEditRollback(e.target.checked) }),
            t("editRollback")),
          h("div", { style: { display: "flex", justifyContent: "flex-end", gap: 6 } },
            h("button", { type: "button", style: textButtonStyle, onClick: cancelEdit }, t("cancel")),
            h("button", { type: "button", style: textButtonStyle, disabled: busy || editText.trim() === "", onClick: () => void confirmEdit() }, t("editConfirm")))
        ) : null,
        confirming ? h("div", { style: { ...chip, ...panelSurface, padding: "4px 8px", border: "1px solid var(--dsw-alias-border-l1, #333)", flexWrap: "wrap", maxWidth: "70vw" } },
          h("label", { style: chip },
            h("input", { type: "checkbox", checked: restoreFiles, onChange: (e) => setRestoreFiles(e.target.checked) }),
            t("restoreFiles")),
          restoreFiles
            ? h("span", { style: { fontSize: 12, opacity: 0.75 }, "data-dsh-rewind-preview": "1" },
                preview === null
                  ? t("rollbackPreviewChecking")
                  : preview.ok === false
                    ? t("rollbackPreviewFailed", { message: preview.message })
                    : preview.mode === "none"
                      ? t("rollbackPreviewNone")
                      : preview.restored === 0 && preview.deleted === 0
                        ? t("rollbackPreviewNothing")
                        : preview.skipped > 0
                          ? t("rollbackPreviewPartial", { restored: preview.restored, deleted: preview.deleted, skipped: preview.skipped })
                          : t("rollbackPreview", { restored: preview.restored, deleted: preview.deleted }))
            : null,
          h("button", { type: "button", style: textButtonStyle, onClick: () => { setConfirming(false); void doRollback(restoreFiles, canEdit ? info.userText : undefined); } }, t("confirm")),
          h("button", { type: "button", style: textButtonStyle, onClick: () => { setConfirming(false); setPreview(null); } }, t("cancel"))
        ) : null,
        busy ? h("div", { style: { ...chip, ...panelSurface, padding: "4px 8px" } }, t("rollbackBusy")) : null,
        note !== null ? h("div", { style: { ...chip, ...panelSurface, padding: "4px 8px", color: note.tone === "error" ? "#d9534f" : undefined } }, note.text) : null
        ) : null
      );
    }

    // ---- composer toolbar ----

    const PHRASES_KEY = "dsh-rewind.phrases";
    function loadPhrases() {
      const arr = readStore(PHRASES_KEY, []);
      return Array.isArray(arr) ? arr.filter((s) => typeof s === "string" && s !== "") : [];
    }
    function useActiveSession(sessionId) {
      useEffect(() => {
        currentSessionId = sessionId;
        historyIndex = -1; // 切会话后旧的 ↑↓ 游标不再有效
        return () => { if (currentSessionId === sessionId) currentSessionId = null; };
      }, [sessionId]);
    }
    const composerBtn = {
      display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer",
      border: "none", background: "transparent", padding: "4px",
      color: "var(--dsw-alias-label-tertiary, inherit)", borderRadius: "6px"
    };
    const popBase = {
      position: "absolute", bottom: "calc(100% + 6px)", left: 0, zIndex: 1000,
      minWidth: 220, maxWidth: 340, maxHeight: 320, overflow: "auto",
      background: "var(--dsw-alias-bg-layer-1, #fff)", color: "var(--dsw-alias-label-primary, inherit)",
      border: "1px solid var(--dsw-alias-border-l1, #333)", borderRadius: "10px",
      boxShadow: "0 8px 24px rgba(0,0,0,.18)", padding: 8
    };
    const popRow = { display: "block", width: "100%", textAlign: "left", padding: "6px 8px", border: "none", background: "transparent", color: "inherit", cursor: "pointer", borderRadius: "6px", fontSize: "13px" };

    // ---- composer quick menu ----
    // 原本这里有 5 个无文字小图标（提示词 / 继续 / 历史 / 收藏 / 心情）。反馈「看不懂、很乱」后
    // 收成一个带文字的「快捷 ▾」按钮 + 菜单：每项都有文字标签，不再占一排。
    const REST_ENABLED_KEY = "dsh-rewind.restEnabled";
    function restEnabled() { return readStore(REST_ENABLED_KEY, true) !== false; }
    function setRestEnabled(on) { writeStore(REST_ENABLED_KEY, on); }

    // ---- mood companion (rest reminder) ----
    const MOOD_CHEER = ["mood.cheer1", "mood.cheer2", "mood.cheer3", "mood.cheer4"];
    const MOOD_REST = ["mood.rest1", "mood.rest2"];
    const REST_DEFAULT_MS = 45 * 60 * 1000;
    const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)] ?? arr[0];
    function restIntervalMs() {
      const raw = safeCompute(null, () => localStorage.getItem("dsh-rewind.restIntervalMs"));
      const v = Number(raw);
      if (Number.isFinite(v) && v >= 60 * 1000) return v;
      return REST_DEFAULT_MS;
    }

    function useCompanion(ctx, sessionId, t) {
      const readRunning = () => safeCompute(false, () => ctx.sessions.list.getSnapshot().byId[sessionId]?.running === true);
      const [running, setRunning] = useState(readRunning);
      const [mood, setMood] = useState(null);
      const prev = useRef(running);
      const activeSince = useRef(null);
      const lastRemind = useRef(0);

      useEffect(() => {
        const id = setInterval(() => {
          const now = Date.now();
          const r = readRunning();
          setRunning((old) => (old === r ? old : r));
          if (r && !prev.current) activeSince.current = now;
          else if (!r && prev.current) {
            activeSince.current = null;
            if (restEnabled()) setMood({ emoji: "✨", text: t(pickOne(MOOD_CHEER)), until: now + 4000 });
          }
          prev.current = r;
          if (restEnabled() && r && activeSince.current !== null && now - activeSince.current >= restIntervalMs() && now - lastRemind.current >= restIntervalMs()) {
            lastRemind.current = now;
            setMood({ emoji: "🧋", text: t(pickOne(MOOD_REST)), until: now + 6000 });
          }
          setMood((m) => (m !== null && m.until < now ? null : m));
        }, 1000);
        return () => clearInterval(id);
      }, [sessionId, ctx, t]);

      return mood;
    }

    function QuickMenu(props) {
      const { sessionId, t, ctx } = props;
      useActiveSession(sessionId);
      const mood = useCompanion(ctx, sessionId, t);
      const [open, setOpen] = useState(false);
      const [view, setView] = useState("root");
      const [editing, setEditing] = useState(false);
      const [draft, setDraft] = useState("");
      const [phrases, setPhrases] = useState(loadPhrases);
      const [items, setItems] = useState(() => historyCache.get(sessionId) ?? loadHistory(sessionId));
      const [stars, setStars] = useState(() => loadStars(sessionId));
      const [busy, setBusy] = useState(false);
      const [failed, setFailed] = useState(false);
      const [restOn, setRestOn] = useState(() => restEnabled());

      useEffect(() => { ensurePromptWrapped(sessionId); }, [sessionId]);

      const close = () => { setOpen(false); setView("root"); setEditing(false); };
      // 点菜单外部任意处收起菜单(此前只能再点一次「快捷」或选一项才能关)
      const rootRef = useRef(null);
      useEffect(() => {
        if (!open) return;
        const onDown = (e) => {
          if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) close();
        };
        document.addEventListener("pointerdown", onDown, true);
        return () => document.removeEventListener("pointerdown", onDown, true);
      }, [open]);
      const openView = (v) => {
        if (v === "history") setItems(historyCache.get(sessionId) ?? loadHistory(sessionId));
        if (v === "stars") setStars(loadStars(sessionId));
        setEditing(false);
        setView(v);
      };
      const insert = (text) => { void setDraftOn(ctx, sessionId, text); close(); };
      const save = () => {
        const next = draft.split("\n").map((s) => s.trim()).filter((s) => s !== "");
        writeStore(PHRASES_KEY, next);
        setPhrases(next);
        setEditing(false);
      };
      const doContinue = async () => {
        if (busy) return;
        setBusy(true);
        setFailed(false);
        const sent = await runGuarded(() => sendText(ctx, sessionId, t("continueText")));
        setBusy(false);
        if (!sent.ok || sent.value !== true) setFailed(true);
        else close();
      };
      const toggleRest = () => { const next = !restOn; setRestOn(next); setRestEnabled(next); };

      const menuRow = (label, onClick, opts = {}) => h("button", {
        type: "button",
        style: { ...popRow, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 },
        disabled: opts.disabled === true,
        onClick
      }, h("span", null, label), opts.hint === undefined ? null : h("span", { style: { opacity: 0.45, fontSize: 12 } }, opts.hint));

      return h("div", { ref: rootRef, style: { position: "relative", display: "inline-flex", alignItems: "center" } },
        h("button", {
          type: "button",
          style: { ...composerBtn, fontSize: 13, gap: 2, padding: "4px 6px" },
          title: t("quickMenuTitle"),
          onClick: () => { if (open) close(); else { setOpen(true); setView("root"); } }
        }, t("quickMenu"), h("span", { style: { fontSize: 10, opacity: 0.7 } }, "▾")),
        open ? h("div", { style: { ...popBase, minWidth: 220 } },
          editing
            ? h("div", null,
                h("textarea", { style: { width: "100%", minHeight: 120, boxSizing: "border-box", background: "transparent", color: "inherit", border: "1px solid var(--dsw-alias-border-l1, #333)", borderRadius: "6px", padding: 6, fontSize: 13 }, value: draft, onChange: (e) => setDraft(e.target.value), placeholder: t("phraseHint") }),
                h("div", { style: { display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 6 } },
                  h("button", { type: "button", style: popRow, onClick: save }, t("phraseSave")),
                  h("button", { type: "button", style: popRow, onClick: () => setEditing(false) }, t("cancel"))))
            : view === "root"
              ? h("div", null,
                  menuRow(t("phrasePanel"), () => openView("phrases"), { hint: "›" }),
                  menuRow(t("continueBtn"), () => void doContinue(), { hint: busy ? "…" : "⏎", disabled: busy }),
                  menuRow(t("history"), () => openView("history"), { hint: "›" }),
                  menuRow(t("starred"), () => openView("stars"), { hint: "›" }),
                  menuRow(t("restReminder"), toggleRest, { hint: restOn ? t("restOn") : t("restOff") }),
                  failed ? h("div", { style: { padding: "4px 8px", fontSize: 12, color: "#d9534f" } }, t("continueFailed")) : null)
              : view === "phrases"
                ? h("div", null,
                    menuRow("‹ " + t("quickBack"), () => setView("root")),
                    phrases.length === 0 ? h("div", { style: { ...popRow, cursor: "default", opacity: 0.6 } }, t("phraseEmpty")) : null,
                    phrases.map((p) => h("button", { key: p, type: "button", style: popRow, onClick: () => insert(p) }, p)),
                    h("div", { style: { display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 4, borderTop: "1px solid var(--dsw-alias-border-l1, #333)", paddingTop: 6 } },
                      h("button", { type: "button", style: popRow, onClick: () => { setDraft(phrases.join("\n")); setEditing(true); } }, t("phraseEdit"))))
                : view === "history"
                  ? h("div", null,
                      menuRow("‹ " + t("quickBack"), () => setView("root")),
                      items.length === 0
                        ? h("div", { style: { ...popRow, cursor: "default", opacity: 0.6 } }, t("historyEmpty"))
                        : items.slice().reverse().map((p, i) => h("button", { key: `${i}-${p.slice(0, 20)}`, type: "button", style: popRow, onClick: () => insert(p) }, p)))
                  : h("div", null,
                      menuRow("‹ " + t("quickBack"), () => setView("root")),
                      stars.length === 0
                        ? h("div", { style: { ...popRow, cursor: "default", opacity: 0.6 } }, t("starredEmpty"))
                        : stars.map((turn) => h("button", { key: String(turn), type: "button", style: popRow, onClick: () => { jumpToTurn(turn); close(); } }, t("starTurn", { turn }))))) : null,
        mood !== null ? h("div", { style: {
          position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: 84, zIndex: 1100,
          background: "var(--dsw-alias-bg-layer-1, #fff)", color: "var(--dsw-alias-label-primary, inherit)",
          border: "1px solid var(--dsw-alias-border-l1, #333)", borderRadius: "12px",
          padding: "6px 12px", fontSize: "13px", boxShadow: "0 6px 20px rgba(0,0,0,.18)", whiteSpace: "nowrap"
        } }, mood.text) : null
      );
    }

    return {
      inject: ["slots", "sessions", "workspaces", "uiWorkspace", "locale"],
      apply(ctx) {
        pluginCtx = ctx;

        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), "dsh-rewind: locale");

        ctx.effect(() => {
          const style = document.createElement("style");
          style.textContent = [
            /* 与官方 MessageIconActions .action 同款:28px 方形、6px 圆角、16px 图标、tertiary 色 */
            ".rc-icon-btn{width:28px;height:28px;padding:6px;border:none;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary,inherit);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background .15s ease,color .15s ease}",
            ".rc-icon-btn svg{width:16px;height:16px;flex:none}",
            ".rc-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));color:var(--dsw-alias-label-secondary,inherit)}",
            ".rc-icon-btn:disabled{opacity:.4;cursor:default}"
          ].join("");
          document.head.appendChild(style);
          return () => style.remove();
        }, "dsh-rewind: icon styles");

        ctx.slots.inject("conversation.chat.assistant-actions", () => ctx.slots.register({
          name: "conversation.chat.assistant-actions", id: "dsh-rewind-actions", order: 100, locale: NS, inject: (sessionId) => ({ sessionId })
        }, (p) => guardSlot("conversation.chat.assistant-actions", TurnActions({ ...p, ctx }))));

        ctx.slots.inject("conversation.input.left", () => ctx.slots.register({
          name: "conversation.input.left", id: "dsh-rewind-quick", order: 90, locale: NS, inject: (sessionId) => ({ sessionId })
        }, (p) => guardSlot("conversation.input.left", QuickMenu({ ...p, ctx }))));

        ctx.effect(() => {
          const onKey = (e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            const sid = currentSessionId;
            if (sid == null) return;
            const hist = historyCache.get(sid) ?? loadHistory(sid);
            if (hist.length === 0) return;
            const focused = safeCompute(null, () => document.activeElement);
            if (focused === null || focused === undefined) return;
            const editable = focused.tagName === "TEXTAREA" || focused.tagName === "INPUT"
              || focused.isContentEditable === true
              || safeCompute(false, () => focused.getAttribute("role") === "textbox")
              || safeCompute(false, () => focused.getAttribute("contenteditable") === "true");
            if (!editable) return;
            const empty = safeCompute(false, () => {
              const raw = focused.value !== undefined ? focused.value : focused.textContent;
              return (raw ?? "").trim() === "";
            });
            if (!empty) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.key === "ArrowUp") historyIndex = historyIndex < 0 ? hist.length - 1 : Math.max(0, historyIndex - 1);
            else historyIndex = historyIndex < 0 ? hist.length - 1 : Math.min(hist.length - 1, historyIndex + 1);
            const text = hist[historyIndex];
            if (text !== undefined) setDraftNow(sid, text);
          };
          document.addEventListener("keydown", onKey, true);
          return () => document.removeEventListener("keydown", onKey, true);
        }, "dsh-rewind: input history keys");
      }
    };
  }
});
