/**
 * Quick Lore — Lumiverse Spindle Frontend
 *
 * - Lives directly in your Chat Composer via `ctx.ui.registerInputBarAction` (zero sidebar tabs!)
 * - Sleek, fast glassmorphic bottom sheet with 3 focused tabs:
 *     1. Active  — Manage Character ({{char}}), Persona ({{user}}), Chat, and Global lorebooks in 1 tap
 *     2. Entries — Search, toggle Enabled / Constant, see live ⚡ Firing badges, quick-edit, or add new entries
 *     3. Books   — Browse all World Books and assign them to Char / Persona / Chat / Global in 1 tap
 */

const BOOK_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>' +
  '<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' +
  '<line x1="8.5" y1="7" x2="15.5" y2="7"/>' +
  '<line x1="8.5" y1="11" x2="13.5" y2="11"/>' +
  '</svg>';

const CLOSE_SVG =
  '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">' +
  '<path d="M18 6 6 18M6 6l12 12"/>' +
  '</svg>';

const REFRESH_SVG =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M21 12a9 9 0 1 1-2.64-6.36"/>' +
  '<path d="M21 3v6h-6"/>' +
  '</svg>';

type PaneId = 'active' | 'entries' | 'books';

const STYLE_CSS = `
#ql_overlay {
  position: fixed !important;
  inset: 0 !important;
  z-index: 41080 !important;
  background: rgba(5, 6, 11, 0.76) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 14px !important;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif !important;
  color: #f4f4f8 !important;
  box-sizing: border-box !important;
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
  transition: opacity 0.16s ease-out, visibility 0s linear 0.16s !important;
}
#ql_overlay.open {
  opacity: 1 !important;
  visibility: visible !important;
  pointer-events: auto !important;
  transition: opacity 0.16s ease-out, visibility 0s linear 0s !important;
}
#ql_overlay *, #ql_overlay *::before, #ql_overlay *::after {
  box-sizing: border-box !important;
  margin: 0;
  padding: 0;
}

#ql_overlay .ql-sheet {
  width: 100% !important;
  max-width: 440px !important;
  max-height: 88dvh !important;
  display: flex !important;
  flex-direction: column !important;
  border-radius: 22px !important;
  background: linear-gradient(180deg, #161722 0%, #0d0e15 100%) !important;
  border: 1px solid rgba(255, 255, 255, 0.11) !important;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.72) !important;
  overflow: hidden !important;
  transform: translate3d(0, 14px, 0) !important;
  transition: transform 0.18s ease-out !important;
}
#ql_overlay.open .ql-sheet {
  transform: translate3d(0, 0, 0) !important;
}
@media (max-width: 600px) {
  #ql_overlay { align-items: flex-end !important; padding: 0 !important; }
  #ql_overlay .ql-sheet {
    max-width: 100% !important;
    max-height: 91dvh !important;
    border-radius: 22px 22px 0 0 !important;
    border-bottom: 0 !important;
    padding-bottom: env(safe-area-inset-bottom, 0px) !important;
  }
}

/* Header */
#ql_overlay .ql-top {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 15px 16px 11px !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07) !important;
  flex: none !important;
}
#ql_overlay .ql-brand {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
}
#ql_overlay .ql-dot {
  width: 9px !important;
  height: 9px !important;
  border-radius: 50% !important;
  background: linear-gradient(135deg, #38bdf8, #818cf8) !important;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.6) !important;
}
#ql_overlay .ql-brand h2 {
  font-size: 16px !important;
  font-weight: 800 !important;
  letter-spacing: -0.02em !important;
  color: #fff !important;
}
#ql_overlay .ql-fire-pill {
  font-size: 10px !important;
  font-weight: 800 !important;
  padding: 2px 7px !important;
  border-radius: 999px !important;
  background: rgba(74, 222, 128, 0.14) !important;
  border: 1px solid rgba(74, 222, 128, 0.35) !important;
  color: #86efac !important;
}
#ql_overlay .ql-top-btns {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#ql_overlay .ql-icon-btn {
  width: 31px !important;
  height: 31px !important;
  border-radius: 999px !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
  background: rgba(255, 255, 255, 0.05) !important;
  color: #e4e4ec !important;
  display: grid !important;
  place-items: center !important;
  cursor: pointer !important;
}
#ql_overlay .ql-icon-btn:active { transform: scale(0.94) !important; }

/* Segmented Tabs */
#ql_overlay .ql-tabs {
  display: grid !important;
  grid-template-columns: repeat(3, 1fr) !important;
  gap: 4px !important;
  margin: 11px 14px 0 !important;
  padding: 3px !important;
  border-radius: 12px !important;
  background: rgba(255, 255, 255, 0.045) !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  flex: none !important;
}
#ql_overlay .ql-tab {
  border: 0 !important;
  border-radius: 9px !important;
  background: transparent !important;
  color: rgba(255, 255, 255, 0.56) !important;
  font-size: 12px !important;
  font-weight: 700 !important;
  padding: 7px 6px !important;
  cursor: pointer !important;
  transition: background 0.15s ease, color 0.15s ease !important;
}
#ql_overlay .ql-tab.on {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.24), rgba(129, 140, 248, 0.24)) !important;
  color: #fff !important;
}

/* Scrollable Body */
#ql_overlay .ql-body {
  flex: 1 !important;
  min-height: 0 !important;
  overflow-y: auto !important;
  padding: 12px 14px 20px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 10px !important;
  -webkit-overflow-scrolling: touch !important;
}

/* Cards */
#ql_overlay .ql-card {
  background: rgba(255, 255, 255, 0.038) !important;
  border: 1px solid rgba(255, 255, 255, 0.085) !important;
  border-radius: 14px !important;
  padding: 12px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 9px !important;
}
#ql_overlay .ql-card-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}
#ql_overlay .ql-who {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  min-width: 0 !important;
}
#ql_overlay .ql-av {
  width: 28px !important;
  height: 28px !important;
  border-radius: 8px !important;
  object-fit: cover !important;
  object-position: center 15% !important;
  border: 1px solid rgba(255, 255, 255, 0.15) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  display: grid !important;
  place-items: center !important;
  font-size: 13px !important;
  flex: none !important;
}
#ql_overlay .ql-kicker {
  font-size: 10px !important;
  font-weight: 800 !important;
  letter-spacing: 0.09em !important;
  text-transform: uppercase !important;
  color: #7dd3fc !important;
}
#ql_overlay .ql-title {
  font-size: 13px !important;
  font-weight: 700 !important;
  color: #fff !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#ql_overlay .ql-muted {
  font-size: 11.5px !important;
  color: rgba(255, 255, 255, 0.52) !important;
  line-height: 1.38 !important;
}

/* Attached Book Chips */
#ql_overlay .ql-chips {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 6px !important;
}
#ql_overlay .ql-book-pill {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  padding: 5px 8px 5px 10px !important;
  border-radius: 999px !important;
  background: rgba(56, 189, 248, 0.12) !important;
  border: 1px solid rgba(56, 189, 248, 0.34) !important;
  color: #e0f2fe !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  max-width: 100% !important;
}
#ql_overlay .ql-book-pill.persona {
  background: rgba(244, 114, 182, 0.13) !important;
  border-color: rgba(244, 114, 182, 0.36) !important;
  color: #fce7f3 !important;
}
#ql_overlay .ql-book-pill.chat {
  background: rgba(167, 139, 250, 0.14) !important;
  border-color: rgba(167, 139, 250, 0.36) !important;
  color: #ede9fe !important;
}
#ql_overlay .ql-book-pill.global {
  background: rgba(74, 222, 128, 0.12) !important;
  border-color: rgba(74, 222, 128, 0.32) !important;
  color: #dcfce7 !important;
}
#ql_overlay .ql-pill-open {
  background: transparent !important;
  border: 0 !important;
  color: inherit !important;
  font: inherit !important;
  cursor: pointer !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
#ql_overlay .ql-pill-x {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  border: 0 !important;
  background: rgba(255, 255, 255, 0.12) !important;
  color: inherit !important;
  font-size: 12px !important;
  font-weight: 800 !important;
  display: grid !important;
  place-items: center !important;
  cursor: pointer !important;
  flex: none !important;
}

/* Inputs & Controls */
#ql_overlay .ql-row {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}
#ql_overlay .ql-select,
#ql_overlay .ql-input,
#ql_overlay .ql-textarea {
  width: 100% !important;
  padding: 8px 10px !important;
  border-radius: 10px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: rgba(0, 0, 0, 0.38) !important;
  color: #fff !important;
  font-family: inherit !important;
  font-size: 12.5px !important;
  outline: none !important;
}
#ql_overlay .ql-select:focus,
#ql_overlay .ql-input:focus,
#ql_overlay .ql-textarea:focus {
  border-color: rgba(56, 189, 248, 0.55) !important;
}
#ql_overlay .ql-textarea {
  resize: vertical !important;
  min-height: 76px !important;
  line-height: 1.45 !important;
}
#ql_overlay .ql-btn {
  padding: 7px 12px !important;
  border-radius: 10px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: rgba(255, 255, 255, 0.06) !important;
  color: #fff !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  cursor: pointer !important;
  flex: none !important;
}
#ql_overlay .ql-btn.primary {
  background: linear-gradient(135deg, #38bdf8, #818cf8) !important;
  border-color: transparent !important;
  color: #0b0d14 !important;
}
#ql_overlay .ql-btn.danger {
  background: rgba(239, 68, 68, 0.16) !important;
  border-color: rgba(239, 68, 68, 0.45) !important;
  color: #fca5a5 !important;
}
#ql_overlay .ql-btn:disabled { opacity: 0.45 !important; cursor: default !important; }

/* Entries List */
#ql_overlay .ql-entry {
  background: rgba(255, 255, 255, 0.035) !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  border-radius: 12px !important;
  padding: 10px 11px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
}
#ql_overlay .ql-entry.off { opacity: 0.52 !important; }
#ql_overlay .ql-entry.firing {
  border-color: rgba(74, 222, 128, 0.48) !important;
  background: rgba(74, 222, 128, 0.06) !important;
}
#ql_overlay .ql-entry-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
}
#ql_overlay .ql-entry-title-btn {
  flex: 1 !important;
  min-width: 0 !important;
  text-align: left !important;
  background: transparent !important;
  border: 0 !important;
  color: #fff !important;
  cursor: pointer !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}
#ql_overlay .ql-entry-name {
  font-size: 12.5px !important;
  font-weight: 700 !important;
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
  flex-wrap: wrap !important;
}
#ql_overlay .ql-entry-keys {
  font-size: 11px !important;
  color: rgba(255, 255, 255, 0.5) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}
#ql_overlay .ql-tag {
  font-size: 9.5px !important;
  font-weight: 800 !important;
  padding: 1px 6px !important;
  border-radius: 999px !important;
}
#ql_overlay .ql-tag.fire { background: rgba(74, 222, 128, 0.2) !important; color: #86efac !important; }
#ql_overlay .ql-tag.const { background: rgba(250, 204, 21, 0.18) !important; color: #fde047 !important; }

/* Mini Toggle Switch */
#ql_overlay .ql-sw {
  width: 34px !important;
  height: 20px !important;
  border-radius: 999px !important;
  border: 1px solid rgba(255, 255, 255, 0.16) !important;
  background: rgba(0, 0, 0, 0.4) !important;
  position: relative !important;
  cursor: pointer !important;
  flex: none !important;
  transition: background 0.16s ease, border-color 0.16s ease !important;
}
#ql_overlay .ql-sw::after {
  content: "" !important;
  position: absolute !important;
  top: 2px !important;
  left: 2px !important;
  width: 14px !important;
  height: 14px !important;
  border-radius: 50% !important;
  background: rgba(255, 255, 255, 0.5) !important;
  transition: transform 0.16s ease, background 0.16s ease !important;
}
#ql_overlay .ql-sw.on {
  background: rgba(56, 189, 248, 0.45) !important;
  border-color: rgba(56, 189, 248, 0.8) !important;
}
#ql_overlay .ql-sw.on::after {
  transform: translateX(14px) !important;
  background: #fff !important;
}

#ql_overlay .ql-mini-icon {
  padding: 4px 7px !important;
  border-radius: 7px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: rgba(255, 255, 255, 0.04) !important;
  color: rgba(255, 255, 255, 0.65) !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  cursor: pointer !important;
  flex: none !important;
}
#ql_overlay .ql-mini-icon.on {
  background: rgba(250, 204, 21, 0.18) !important;
  border-color: rgba(250, 204, 21, 0.5) !important;
  color: #fde047 !important;
}

/* All Books Scope Chips */
#ql_overlay .ql-book-row {
  background: rgba(255, 255, 255, 0.035) !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  border-radius: 12px !important;
  padding: 10px 11px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 7px !important;
}
#ql_overlay .ql-scope-btn {
  padding: 4px 9px !important;
  border-radius: 999px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  background: rgba(255, 255, 255, 0.04) !important;
  color: rgba(255, 255, 255, 0.62) !important;
  font-size: 10.5px !important;
  font-weight: 700 !important;
  cursor: pointer !important;
}
#ql_overlay .ql-scope-btn.on-char { background: rgba(56, 189, 248, 0.2) !important; border-color: rgba(56, 189, 248, 0.55) !important; color: #bae6fd !important; }
#ql_overlay .ql-scope-btn.on-persona { background: rgba(244, 114, 182, 0.2) !important; border-color: rgba(244, 114, 182, 0.55) !important; color: #fbcfe8 !important; }
#ql_overlay .ql-scope-btn.on-chat { background: rgba(167, 139, 250, 0.2) !important; border-color: rgba(167, 139, 250, 0.55) !important; color: #ddd6fe !important; }
#ql_overlay .ql-scope-btn.on-global { background: rgba(74, 222, 128, 0.2) !important; border-color: rgba(74, 222, 128, 0.55) !important; color: #bbf7d0 !important; }

#ql_overlay .ql-err {
  padding: 8px 11px !important;
  border-radius: 10px !important;
  background: rgba(239, 68, 68, 0.14) !important;
  border: 1px solid rgba(239, 68, 68, 0.4) !important;
  color: #fca5a5 !important;
  font-size: 11.5px !important;
}
#ql_overlay .ql-ok {
  padding: 7px 11px !important;
  border-radius: 10px !important;
  background: rgba(74, 222, 128, 0.14) !important;
  border: 1px solid rgba(74, 222, 128, 0.35) !important;
  color: #86efac !important;
  font-size: 11.5px !important;
}
`;

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

export function setup(ctx: any) {
  document.getElementById('ql_styles')?.remove();
  const styleEl = document.createElement('style');
  styleEl.id = 'ql_styles';
  styleEl.textContent = STYLE_CSS;
  document.head.appendChild(styleEl);

  let seq = 0;
  const pending = new Map<string, { resolve: (v: any) => void; reject: (e: Error) => void }>();

  const unsubBackend = ctx.onBackendMessage((msg: any) => {
    if (!msg || msg.type !== 'ql_res' || !msg.reqId) return;
    const entry = pending.get(msg.reqId);
    if (!entry) return;
    pending.delete(msg.reqId);
    if (msg.ok) entry.resolve(msg.data);
    else entry.reject(new Error(msg.error || 'Request failed'));
  });

  function rpc(type: string, payload: Record<string, unknown> = {}, timeoutMs = 15000): Promise<any> {
    const reqId = `ql_${Date.now()}_${++seq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(reqId);
        reject(new Error(`Timeout on ${type}`));
      }, timeoutMs);
      pending.set(reqId, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      ctx.sendToBackend({ type, reqId, ...payload });
    });
  }

  // ---------- Native Composer Action (Zero Sidebar Tabs!) ----------
  let composerAction: any = null;
  let unsubActionClick: (() => void) | null = null;
  if (typeof ctx.ui?.registerInputBarAction === 'function') {
    composerAction = ctx.ui.registerInputBarAction({
      id: 'quick_lore',
      label: 'Quick Lore',
      iconSvg: BOOK_ICON_SVG,
      enabled: true,
    });
    const u = composerAction.onClick?.(() => openSheet());
    if (typeof u === 'function') unsubActionClick = u;
  }

  // ---------- Modal Shell ----------
  document.getElementById('ql_overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'ql_overlay';
  overlay.innerHTML = `
    <div class="ql-sheet">
      <div class="ql-top">
        <div class="ql-brand">
          <i class="ql-dot"></i>
          <h2>Quick Lore</h2>
          <span class="ql-fire-pill" id="ql_fire_pill" style="display:none;">⚡ 0 firing</span>
        </div>
        <div class="ql-top-btns">
          <button type="button" class="ql-icon-btn" data-act="refresh" title="Refresh">${REFRESH_SVG}</button>
          <button type="button" class="ql-icon-btn" data-act="close" title="Close">${CLOSE_SVG}</button>
        </div>
      </div>

      <div class="ql-tabs">
        <button type="button" class="ql-tab on" data-pane="active">Attached</button>
        <button type="button" class="ql-tab" data-pane="entries">Entries</button>
        <button type="button" class="ql-tab" data-pane="books">All Books</button>
      </div>

      <div class="ql-body" id="ql_body"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const firePillEl = overlay.querySelector('#ql_fire_pill') as HTMLElement;
  const bodyEl = overlay.querySelector('#ql_body') as HTMLElement;

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeSheet();
  });
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) closeSheet();
  };
  window.addEventListener('keydown', onKeyDown);

  // ---------- State ----------
  let isOpen = false;
  let activePane: PaneId = 'active';
  let currentChatId: string | null = null;
  let overview: any = null;
  let selectedBookId = '';
  let entriesCache = new Map<string, any[]>();
  let expandedEntryId = '';
  let confirmDeleteId = '';
  let showNewEntry = false;
  let entrySearch = '';
  let bookSearch = '';
  let busy = false;
  let errMsg = '';
  let okMsg = '';

  function detectChatIdFromUrl(): string | null {
    const m = location.pathname.match(/\/chats?\/([a-zA-Z0-9_-]+)/);
    return m ? m[1] : null;
  }

  function flashOk(msg: string) {
    okMsg = msg;
    renderBody(true);
    setTimeout(() => {
      if (okMsg === msg) { okMsg = ''; renderBody(true); }
    }, 2200);
  }

  function bookName(id: string): string {
    return overview?.books?.find((b: any) => b.id === id)?.name || 'Unknown Book';
  }

  function pickDefaultBook(): string {
    if (selectedBookId && overview?.books?.some((b: any) => b.id === selectedBookId)) return selectedBookId;
    const first =
      overview?.character?.bookIds?.[0] ||
      overview?.persona?.bookId ||
      overview?.chatBookIds?.[0] ||
      overview?.globalIds?.[0] ||
      overview?.books?.[0]?.id ||
      '';
    selectedBookId = first;
    return first;
  }

  function syncTopMeta() {
    const firingCount = overview?.activatedEntries?.length || 0;
    if (firingCount > 0) {
      firePillEl.textContent = `⚡ ${firingCount} firing`;
      firePillEl.style.display = 'inline-block';
    } else {
      firePillEl.style.display = 'none';
    }

    if (composerAction?.setLabel) {
      const attached = new Set<string>([
        ...(overview?.character?.bookIds || []),
        ...(overview?.persona?.bookId ? [overview.persona.bookId] : []),
        ...(overview?.chatBookIds || []),
        ...(overview?.globalIds || []),
      ]);
      composerAction.setLabel(attached.size ? `Quick Lore (${attached.size} active)` : 'Quick Lore');
    }

    overlay.querySelectorAll('[data-pane]').forEach((b) => {
      b.classList.toggle('on', (b as HTMLElement).dataset.pane === activePane);
    });
  }

  function renderActivePane(): string {
    if (!overview) return `<div class="ql-card"><span class="ql-muted">Loading lorebooks…</span></div>`;
    const books: any[] = overview.books || [];
    const ch = overview.character;
    const pe = overview.persona;
    const chatIds: string[] = overview.chatBookIds || [];
    const globalIds: string[] = overview.globalIds || [];

    const charAv = ch?.imageId
      ? `<img class="ql-av" src="/api/v1/images/${encodeURIComponent(ch.imageId)}" alt="" />`
      : `<div class="ql-av">👤</div>`;
    const charUnattached = ch ? books.filter((b) => !ch.bookIds.includes(b.id)) : [];

    const personaAv = pe?.imageId
      ? `<img class="ql-av" src="/api/v1/images/${encodeURIComponent(pe.imageId)}" alt="" />`
      : `<div class="ql-av">🎭</div>`;

    const chatUnattached = books.filter((b) => !chatIds.includes(b.id));
    const globalUnattached = books.filter((b) => !globalIds.includes(b.id));

    return `
      <!-- Character ({{char}}) Lorebooks -->
      <div class="ql-card">
        <div class="ql-card-head">
          <div class="ql-who">
            ${charAv}
            <div style="min-width:0;">
              <div class="ql-kicker">Character ({{char}})</div>
              <div class="ql-title">${ch ? esc(ch.name) : 'Open a chat to manage character lore'}</div>
            </div>
          </div>
        </div>
        ${ch ? `
          <div class="ql-chips">
            ${ch.bookIds.length
              ? ch.bookIds.map((id: string) => `
                  <span class="ql-book-pill">
                    <button type="button" class="ql-pill-open" data-open-book="${esc(id)}" title="Open entries">📖 ${esc(bookName(id))}</button>
                    <button type="button" class="ql-pill-x" data-toggle-char="${esc(id)}" title="Detach">×</button>
                  </span>
                `).join('')
              : `<span class="ql-muted">No lorebooks attached to ${esc(ch.name)}.</span>`}
          </div>
          ${charUnattached.length ? `
            <div class="ql-row">
              <select class="ql-select" id="ql_add_char">
                <option value="">+ Attach lorebook to ${esc(ch.name)}…</option>
                ${charUnattached.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}
              </select>
            </div>` : ''}
        ` : ''}
      </div>

      <!-- Active Persona ({{user}}) Lorebook -->
      <div class="ql-card">
        <div class="ql-card-head">
          <div class="ql-who">
            ${personaAv}
            <div style="min-width:0;">
              <div class="ql-kicker" style="color:#f9a8d4 !important;">Persona ({{user}})</div>
              <div class="ql-title">${pe ? esc(pe.name) : 'No active persona'}</div>
            </div>
          </div>
          ${pe?.bookId ? `<button type="button" class="ql-btn" data-open-book="${esc(pe.bookId)}" style="padding:4px 9px !important;font-size:11px !important;">Entries →</button>` : ''}
        </div>
        ${pe ? `
          <div class="ql-row">
            <select class="ql-select" id="ql_persona_book">
              <option value="" ${!pe.bookId ? 'selected' : ''}>— None attached —</option>
              ${books.map((b) => `<option value="${esc(b.id)}" ${pe.bookId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
            </select>
          </div>
        ` : `<span class="ql-muted">Activate a persona in Lumiverse to attach a persona lorebook.</span>`}
      </div>

      <!-- This Chat Lorebooks -->
      ${currentChatId ? `
        <div class="ql-card">
          <div class="ql-card-head">
            <div class="ql-kicker" style="color:#c4b5fd !important;">This Chat Only</div>
          </div>
          <div class="ql-chips">
            ${chatIds.length
              ? chatIds.map((id: string) => `
                  <span class="ql-book-pill chat">
                    <button type="button" class="ql-pill-open" data-open-book="${esc(id)}">📖 ${esc(bookName(id))}</button>
                    <button type="button" class="ql-pill-x" data-toggle-chat="${esc(id)}" title="Detach">×</button>
                  </span>
                `).join('')
              : `<span class="ql-muted">No chat-specific lorebooks attached.</span>`}
          </div>
          ${chatUnattached.length ? `
            <select class="ql-select" id="ql_add_chat">
              <option value="">+ Attach lorebook to this chat…</option>
              ${chatUnattached.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}
            </select>` : ''}
        </div>` : ''}

      <!-- Global Lorebooks -->
      <div class="ql-card">
        <div class="ql-card-head">
          <div class="ql-kicker" style="color:#86efac !important;">Global Lorebooks</div>
        </div>
        <div class="ql-chips">
          ${globalIds.length
            ? globalIds.map((id: string) => `
                <span class="ql-book-pill global">
                  <button type="button" class="ql-pill-open" data-open-book="${esc(id)}">🌐 ${esc(bookName(id))}</button>
                  <button type="button" class="ql-pill-x" data-toggle-global="${esc(id)}" title="Disable globally">×</button>
                </span>
              `).join('')
            : `<span class="ql-muted">No global lorebooks active.</span>`}
        </div>
        ${globalUnattached.length ? `
          <select class="ql-select" id="ql_add_global">
            <option value="">+ Activate global lorebook…</option>
            ${globalUnattached.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}
          </select>` : ''}
      </div>
    `;
  }

  function renderEntriesPane(): string {
    const books: any[] = overview?.books || [];
    if (!books.length) return `<div class="ql-card"><span class="ql-muted">No World Books found in your Lumiverse library.</span></div>`;

    const bid = pickDefaultBook();
    const entries = entriesCache.get(bid);
    const firingSet = new Set((overview?.activatedEntries || []).map((a: any) => a.id));

    const attachedSet = new Set<string>([
      ...(overview?.character?.bookIds || []),
      ...(overview?.persona?.bookId ? [overview.persona.bookId] : []),
      ...(overview?.chatBookIds || []),
      ...(overview?.globalIds || []),
    ]);

    const q = entrySearch.trim().toLowerCase();
    const filtered = (entries || []).filter((e) => {
      if (!q) return true;
      return (
        e.comment.toLowerCase().includes(q) ||
        e.key.join(' ').toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q)
      );
    });

    const newForm = showNewEntry
      ? `
        <div class="ql-card" style="border-color:rgba(56,189,248,0.4) !important;">
          <div class="ql-kicker">New Entry in ${esc(bookName(bid))}</div>
          <input type="text" class="ql-input" id="ql_new_comment" placeholder="Title / label (e.g. Kagami's Apartment)" />
          <input type="text" class="ql-input" id="ql_new_keys" placeholder="Keywords comma-separated (e.g. apartment, home)" />
          <textarea class="ql-textarea" id="ql_new_content" placeholder="Lore text to inject when triggered…"></textarea>
          <div class="ql-row" style="justify-content:space-between;">
            <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:rgba(255,255,255,0.8);cursor:pointer;">
              <input type="checkbox" id="ql_new_const" /> 📌 Always Active (Constant)
            </label>
            <div class="ql-row">
              <button type="button" class="ql-btn" data-act="toggleNew">Cancel</button>
              <button type="button" class="ql-btn primary" data-act="createEntry" ${busy ? 'disabled' : ''}>Save</button>
            </div>
          </div>
        </div>
      `
      : '';

    const listHtml = !entries
      ? `<div class="ql-card"><span class="ql-muted">Loading entries…</span></div>`
      : filtered.length
        ? filtered.map((e) => {
            const isFiring = firingSet.has(e.id);
            const isOpenEdit = expandedEntryId === e.id;
            const isConfirmDel = confirmDeleteId === e.id;
            return `
              <div class="ql-entry${e.disabled ? ' off' : ''}${isFiring ? ' firing' : ''}">
                <div class="ql-entry-head">
                  <button type="button" class="ql-entry-title-btn" data-expand="${esc(e.id)}">
                    <span class="ql-entry-name">
                      <span>${esc(e.comment || 'Untitled Entry')}</span>
                      ${isFiring ? `<span class="ql-tag fire">⚡ Firing</span>` : ''}
                      ${e.constant ? `<span class="ql-tag const">📌 Constant</span>` : ''}
                    </span>
                    <span class="ql-entry-keys">${e.key.length ? esc(e.key.join(', ')) : (e.constant ? 'Always injected' : 'No keywords')}</span>
                  </button>
                  <button type="button" class="ql-mini-icon${e.constant ? ' on' : ''}" data-toggle-const="${esc(e.id)}" title="Toggle Constant (Always On)">📌</button>
                  <button type="button" class="ql-sw${!e.disabled ? ' on' : ''}" data-toggle-en="${esc(e.id)}" title="Enable / Disable entry" aria-label="Enable entry"></button>
                </div>
                ${isOpenEdit ? `
                  <div style="display:flex;flex-direction:column;gap:7px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);">
                    <input type="text" class="ql-input" id="ql_ed_comment" value="${esc(e.comment)}" placeholder="Entry title" />
                    <input type="text" class="ql-input" id="ql_ed_keys" value="${esc(e.key.join(', '))}" placeholder="Keywords (comma-separated)" />
                    <textarea class="ql-textarea" id="ql_ed_content">${esc(e.content)}</textarea>
                    <div class="ql-row" style="justify-content:space-between;">
                      <button type="button" class="ql-btn danger" data-del-entry="${esc(e.id)}">${isConfirmDel ? 'Confirm Delete?' : 'Delete'}</button>
                      <div class="ql-row">
                        <button type="button" class="ql-btn" data-expand="${esc(e.id)}">Close</button>
                        <button type="button" class="ql-btn primary" data-save-entry="${esc(e.id)}" ${busy ? 'disabled' : ''}>Save</button>
                      </div>
                    </div>
                  </div>` : ''}
              </div>
            `;
          }).join('')
        : `<div class="ql-card"><span class="ql-muted">${q ? 'No entries match your search.' : 'This lorebook has no entries yet. Tap + New to add one!'}</span></div>`;

    return `
      <div class="ql-row">
        <select class="ql-select" id="ql_book_picker" style="flex:1;">
          ${books.map((b) => `<option value="${esc(b.id)}" ${b.id === bid ? 'selected' : ''}>${attachedSet.has(b.id) ? '★ ' : ''}${esc(b.name)}</option>`).join('')}
        </select>
        <button type="button" class="ql-btn primary" data-act="toggleNew">${showNewEntry ? '×' : '+ New'}</button>
      </div>
      <input type="text" class="ql-input" id="ql_entry_search" value="${esc(entrySearch)}" placeholder="Filter entries by title, keyword, or text…" />
      ${newForm}
      ${listHtml}
    `;
  }

  function renderBooksPane(): string {
    const books: any[] = overview?.books || [];
    const q = bookSearch.trim().toLowerCase();
    const filtered = books.filter((b) => !q || b.name.toLowerCase().includes(q) || b.description.toLowerCase().includes(q));
    const ch = overview?.character;
    const pe = overview?.persona;
    const chatIds: string[] = overview?.chatBookIds || [];
    const globalIds: string[] = overview?.globalIds || [];

    return `
      <input type="text" class="ql-input" id="ql_book_search" value="${esc(bookSearch)}" placeholder="Search all ${books.length} lorebooks…" />
      ${filtered.length
        ? filtered.map((b) => {
            const onChar = Boolean(ch?.bookIds?.includes(b.id));
            const onPersona = Boolean(pe && pe.bookId === b.id);
            const onChat = chatIds.includes(b.id);
            const onGlobal = globalIds.includes(b.id);
            return `
              <div class="ql-book-row">
                <div class="ql-card-head">
                  <div style="min-width:0;">
                    <div class="ql-title">${esc(b.name)}</div>
                    ${b.description ? `<div class="ql-muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(b.description)}</div>` : ''}
                  </div>
                  <button type="button" class="ql-btn" data-open-book="${esc(b.id)}" style="padding:4px 9px !important;font-size:11px !important;">Entries</button>
                </div>
                <div class="ql-chips">
                  ${ch ? `<button type="button" class="ql-scope-btn${onChar ? ' on-char' : ''}" data-toggle-char="${esc(b.id)}">${onChar ? '✓ ' : '+ '}Char</button>` : ''}
                  ${pe ? `<button type="button" class="ql-scope-btn${onPersona ? ' on-persona' : ''}" data-toggle-persona="${esc(b.id)}">${onPersona ? '✓ ' : '+ '}Persona</button>` : ''}
                  ${currentChatId ? `<button type="button" class="ql-scope-btn${onChat ? ' on-chat' : ''}" data-toggle-chat="${esc(b.id)}">${onChat ? '✓ ' : '+ '}Chat</button>` : ''}
                  <button type="button" class="ql-scope-btn${onGlobal ? ' on-global' : ''}" data-toggle-global="${esc(b.id)}">${onGlobal ? '✓ ' : '+ '}Global</button>
                </div>
              </div>
            `;
          }).join('')
        : `<div class="ql-card"><span class="ql-muted">No matching lorebooks found.</span></div>`}
    `;
  }

  function renderBody(preserveScroll = true) {
    syncTopMeta();
    const prevScroll = preserveScroll ? bodyEl.scrollTop : 0;
    const banners = [
      errMsg ? `<div class="ql-err">${esc(errMsg)}</div>` : '',
      okMsg ? `<div class="ql-ok">${esc(okMsg)}</div>` : '',
    ].join('');

    const content =
      activePane === 'entries'
        ? renderEntriesPane()
        : activePane === 'books'
          ? renderBooksPane()
          : renderActivePane();

    bodyEl.innerHTML = banners + content;
    bodyEl.scrollTop = prevScroll;
  }

  async function ensureEntriesLoaded(bookId: string, force = false) {
    if (!bookId) return;
    if (!force && entriesCache.has(bookId)) return;
    try {
      const res = await rpc('ql_entries', { bookId }, 15000);
      entriesCache.set(bookId, Array.isArray(res?.entries) ? res.entries : []);
      errMsg = '';
    } catch (err: any) {
      errMsg = err?.message || String(err);
    }
    if (isOpen) renderBody(true);
  }

  async function loadAll(forceEntries = false) {
    if (!currentChatId) currentChatId = detectChatIdFromUrl();
    try {
      overview = await rpc('ql_load', { chatId: currentChatId || '' }, 15000);
      errMsg = '';
      if (activePane === 'entries') {
        const bid = pickDefaultBook();
        if (bid) await ensureEntriesLoaded(bid, forceEntries);
      }
    } catch (err: any) {
      errMsg = err?.message || String(err);
    }
    if (isOpen) renderBody(true);
    else syncTopMeta();
  }

  function openSheet() {
    isOpen = true;
    errMsg = '';
    confirmDeleteId = '';
    overlay.classList.add('open');
    renderBody(false);
    void loadAll(false);
  }

  function closeSheet() {
    isOpen = false;
    overlay.classList.remove('open');
  }

  // ---------- Event Delegation ----------
  overlay.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;

    const paneBtn = t?.closest?.('[data-pane]') as HTMLElement | null;
    if (paneBtn) {
      activePane = paneBtn.dataset.pane as PaneId;
      errMsg = '';
      confirmDeleteId = '';
      renderBody(false);
      if (activePane === 'entries') {
        const bid = pickDefaultBook();
        if (bid) void ensureEntriesLoaded(bid, false);
      }
      return;
    }

    const openBookBtn = t?.closest?.('[data-open-book]') as HTMLElement | null;
    if (openBookBtn) {
      selectedBookId = openBookBtn.dataset.openBook!;
      activePane = 'entries';
      expandedEntryId = '';
      showNewEntry = false;
      renderBody(false);
      void ensureEntriesLoaded(selectedBookId, false);
      return;
    }

    const toggleCharBtn = t?.closest?.('[data-toggle-char]') as HTMLElement | null;
    if (toggleCharBtn && overview?.character?.id) {
      try {
        overview = await rpc('ql_toggle_char_book', {
          chatId: currentChatId || '',
          charId: overview.character.id,
          bookId: toggleCharBtn.dataset.toggleChar!,
        });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const togglePersonaBtn = t?.closest?.('[data-toggle-persona]') as HTMLElement | null;
    if (togglePersonaBtn && overview?.persona?.id) {
      const bid = togglePersonaBtn.dataset.togglePersona!;
      const next = overview.persona.bookId === bid ? null : bid;
      try {
        overview = await rpc('ql_set_persona_book', {
          chatId: currentChatId || '',
          personaId: overview.persona.id,
          bookId: next,
        });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const toggleChatBtn = t?.closest?.('[data-toggle-chat]') as HTMLElement | null;
    if (toggleChatBtn && currentChatId) {
      try {
        overview = await rpc('ql_toggle_chat_book', {
          chatId: currentChatId,
          bookId: toggleChatBtn.dataset.toggleChat!,
        });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const toggleGlobalBtn = t?.closest?.('[data-toggle-global]') as HTMLElement | null;
    if (toggleGlobalBtn) {
      try {
        overview = await rpc('ql_toggle_global_book', {
          chatId: currentChatId || '',
          bookId: toggleGlobalBtn.dataset.toggleGlobal!,
        });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const expandBtn = t?.closest?.('[data-expand]') as HTMLElement | null;
    if (expandBtn) {
      const id = expandBtn.dataset.expand!;
      expandedEntryId = expandedEntryId === id ? '' : id;
      confirmDeleteId = '';
      renderBody(true);
      return;
    }

    const toggleEnBtn = t?.closest?.('[data-toggle-en]') as HTMLElement | null;
    if (toggleEnBtn) {
      const id = toggleEnBtn.dataset.toggleEn!;
      const bid = selectedBookId;
      const list = entriesCache.get(bid) || [];
      const item = list.find((x) => x.id === id);
      if (!item) return;
      item.disabled = !item.disabled;
      renderBody(true);
      try {
        const res = await rpc('ql_update_entry', { bookId: bid, entryId: id, disabled: item.disabled });
        if (Array.isArray(res?.entries)) entriesCache.set(bid, res.entries);
        void loadAll(false);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const toggleConstBtn = t?.closest?.('[data-toggle-const]') as HTMLElement | null;
    if (toggleConstBtn) {
      const id = toggleConstBtn.dataset.toggleConst!;
      const bid = selectedBookId;
      const list = entriesCache.get(bid) || [];
      const item = list.find((x) => x.id === id);
      if (!item) return;
      item.constant = !item.constant;
      renderBody(true);
      try {
        const res = await rpc('ql_update_entry', { bookId: bid, entryId: id, constant: item.constant });
        if (Array.isArray(res?.entries)) entriesCache.set(bid, res.entries);
        void loadAll(false);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const saveEntryBtn = t?.closest?.('[data-save-entry]') as HTMLElement | null;
    if (saveEntryBtn && !busy) {
      const id = saveEntryBtn.dataset.saveEntry!;
      const bid = selectedBookId;
      const comment = (bodyEl.querySelector('#ql_ed_comment') as HTMLInputElement)?.value || '';
      const keysRaw = (bodyEl.querySelector('#ql_ed_keys') as HTMLInputElement)?.value || '';
      const content = (bodyEl.querySelector('#ql_ed_content') as HTMLTextAreaElement)?.value || '';
      const key = keysRaw.split(',').map((s) => s.trim()).filter(Boolean);
      busy = true;
      renderBody(true);
      try {
        const res = await rpc('ql_update_entry', { bookId: bid, entryId: id, comment, key, content });
        if (Array.isArray(res?.entries)) entriesCache.set(bid, res.entries);
        expandedEntryId = '';
        flashOk('Entry saved.');
      } catch (err: any) { errMsg = err?.message || String(err); }
      finally { busy = false; renderBody(true); }
      return;
    }

    const delEntryBtn = t?.closest?.('[data-del-entry]') as HTMLElement | null;
    if (delEntryBtn) {
      const id = delEntryBtn.dataset.delEntry!;
      if (confirmDeleteId !== id) {
        confirmDeleteId = id;
        renderBody(true);
        return;
      }
      const bid = selectedBookId;
      confirmDeleteId = '';
      try {
        const res = await rpc('ql_delete_entry', { bookId: bid, entryId: id });
        if (Array.isArray(res?.entries)) entriesCache.set(bid, res.entries);
        expandedEntryId = '';
        flashOk('Entry deleted.');
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
      return;
    }

    const actBtn = t?.closest?.('[data-act]') as HTMLElement | null;
    if (!actBtn) return;
    const act = actBtn.dataset.act;

    if (act === 'close') {
      closeSheet();
    } else if (act === 'refresh') {
      entriesCache.clear();
      void loadAll(true);
    } else if (act === 'toggleNew') {
      showNewEntry = !showNewEntry;
      renderBody(true);
    } else if (act === 'createEntry' && !busy) {
      const bid = pickDefaultBook();
      const comment = (bodyEl.querySelector('#ql_new_comment') as HTMLInputElement)?.value?.trim() || '';
      const keysRaw = (bodyEl.querySelector('#ql_new_keys') as HTMLInputElement)?.value || '';
      const content = (bodyEl.querySelector('#ql_new_content') as HTMLTextAreaElement)?.value?.trim() || '';
      const constant = Boolean((bodyEl.querySelector('#ql_new_const') as HTMLInputElement)?.checked);
      if (!content) { errMsg = 'Write some lore text first.'; renderBody(true); return; }
      const key = keysRaw.split(',').map((s) => s.trim()).filter(Boolean);
      busy = true;
      errMsg = '';
      renderBody(true);
      try {
        const res = await rpc('ql_create_entry', { bookId: bid, comment, key, content, constant });
        if (Array.isArray(res?.entries)) entriesCache.set(bid, res.entries);
        showNewEntry = false;
        flashOk('New entry added.');
      } catch (err: any) { errMsg = err?.message || String(err); }
      finally { busy = false; renderBody(true); }
    }
  });

  overlay.addEventListener('change', async (e: Event) => {
    const t = e.target as HTMLSelectElement;
    if (!t) return;

    if (t.id === 'ql_add_char' && t.value && overview?.character?.id) {
      try {
        overview = await rpc('ql_toggle_char_book', { chatId: currentChatId || '', charId: overview.character.id, bookId: t.value });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
    } else if (t.id === 'ql_persona_book' && overview?.persona?.id) {
      try {
        overview = await rpc('ql_set_persona_book', { chatId: currentChatId || '', personaId: overview.persona.id, bookId: t.value || null });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
    } else if (t.id === 'ql_add_chat' && t.value && currentChatId) {
      try {
        overview = await rpc('ql_toggle_chat_book', { chatId: currentChatId, bookId: t.value });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
    } else if (t.id === 'ql_add_global' && t.value) {
      try {
        overview = await rpc('ql_toggle_global_book', { chatId: currentChatId || '', bookId: t.value });
        renderBody(true);
      } catch (err: any) { errMsg = err?.message || String(err); renderBody(true); }
    } else if (t.id === 'ql_book_picker' && t.value) {
      selectedBookId = t.value;
      expandedEntryId = '';
      showNewEntry = false;
      renderBody(false);
      void ensureEntriesLoaded(selectedBookId, false);
    }
  });

  overlay.addEventListener('input', (e: Event) => {
    const t = e.target as HTMLInputElement;
    if (t?.id === 'ql_entry_search') {
      entrySearch = t.value;
      renderBody(true);
      const next = bodyEl.querySelector('#ql_entry_search') as HTMLInputElement | null;
      if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
    } else if (t?.id === 'ql_book_search') {
      bookSearch = t.value;
      renderBody(true);
      const next = bodyEl.querySelector('#ql_book_search') as HTMLInputElement | null;
      if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
    }
  });

  const unsubs: Array<() => void> = [];
  if (typeof ctx.events?.on === 'function') {
    const u1 = ctx.events.on('CHAT_SWITCHED', (p: any) => {
      currentChatId = p?.chatId || null;
      selectedBookId = '';
      expandedEntryId = '';
      if (isOpen) void loadAll(false);
    });
    if (typeof u1 === 'function') unsubs.push(u1);
  }

  currentChatId = detectChatIdFromUrl();

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    unsubBackend?.();
    unsubActionClick?.();
    composerAction?.destroy?.();
    for (const u of unsubs) u();
    for (const [, entry] of pending) entry.reject(new Error('Extension unloaded'));
    pending.clear();
    overlay.remove();
    styleEl.remove();
  };
}
