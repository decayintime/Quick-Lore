/**
 * Quick Lore — Lumiverse Spindle Backend
 *
 * Provides fast, composer-first Lorebook / World Book management across all 4
 * Lumiverse scopes:
 *  - Character (`character.world_book_ids` / `character.extensions.world_book_ids`)
 *  - Active Persona (`persona.attached_world_book_id`)
 *  - Active Chat (`chat.metadata.chat_world_book_ids`)
 *  - Global (`spindle.world_books.getGlobal / activateGlobal / deactivateGlobal`)
 *
 * Plus full entry listing, 1-tap enable/disable & constant toggles, quick-edit,
 * quick-create, and live `getActivated(chatId)` firing indicators.
 *
 * Operator-scoped safe: forwards `userId` and replies via `frontendSessionId`.
 */

declare const spindle: any;

interface BookSummary {
  id: string;
  name: string;
  description: string;
}

interface EntrySummary {
  id: string;
  world_book_id: string;
  comment: string;
  key: string[];
  keysecondary: string[];
  content: string;
  constant: boolean;
  disabled: boolean;
  selective: boolean;
  order_value: number;
}

function replyTo(payload: Record<string, unknown>, userId?: string, frontendSessionId?: string) {
  const opts = frontendSessionId ? { frontendSessionId } : undefined;
  spindle.sendToFrontend(payload, userId, opts);
}

/**
 * Paginate through a Lumiverse list({ limit, offset, userId? }) endpoint.
 */
async function listAll<T>(
  fn: (opts: Record<string, unknown>) => Promise<{ data?: T[]; total?: number }>,
  baseOpts: Record<string, unknown>,
  maxItems = 400,
): Promise<T[]> {
  const out: T[] = [];
  const limit = 200;
  let offset = 0;
  while (out.length < maxItems) {
    const res = await fn({ ...baseOpts, limit, offset });
    const batch = Array.isArray(res?.data) ? res.data : [];
    out.push(...batch);
    const total = typeof res?.total === 'number' ? res.total : out.length;
    if (batch.length < limit || out.length >= total) break;
    offset += limit;
  }
  return out;
}

/**
 * Safely read the active persona (handles both user-scoped and operator-scoped signatures).
 */
async function getActivePersona(userId?: string): Promise<any | null> {
  const uOpt = userId ? { userId } : {};
  try {
    const active = userId
      ? await spindle.personas.getActive(userId).catch(() => spindle.personas.getActive())
      : await spindle.personas.getActive();
    if (active) return active;
  } catch {}

  try {
    const def = userId
      ? await spindle.personas.getDefault(userId).catch(() => spindle.personas.getDefault())
      : await spindle.personas.getDefault();
    if (def) return def;
  } catch {}

  try {
    const all = await listAll<any>((o) => spindle.personas.list(o), uOpt, 50);
    return all.find((p) => p?.is_default) || all[0] || null;
  } catch {
    return null;
  }
}

/**
 * Safely read globally active world book IDs.
 */
async function getGlobalIds(userId?: string): Promise<string[]> {
  try {
    const ids = userId
      ? await spindle.world_books.getGlobal(userId).catch(() => spindle.world_books.getGlobal())
      : await spindle.world_books.getGlobal();
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Extract attached world book IDs from a CharacterDTO (supports both top-level and extensions).
 */
function getCharBookIds(char: any): string[] {
  if (!char || typeof char !== 'object') return [];
  const raw = Array.isArray(char.world_book_ids)
    ? char.world_book_ids
    : Array.isArray(char.extensions?.world_book_ids)
      ? char.extensions.world_book_ids
      : [];
  return [...new Set(raw.map(String).filter(Boolean))];
}

/**
 * Extract attached world book IDs from a ChatDTO's metadata.
 */
function getChatBookIds(chat: any): string[] {
  const raw = chat?.metadata?.chat_world_book_ids;
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map(String).filter(Boolean))];
}

/**
 * Load full overview of all books + active attachments for the current chat, character, persona, and global.
 */
async function loadOverview(chatId: string, userId?: string) {
  const uOpt = userId ? { userId } : {};

  const [booksRaw, globalIds, activePersona] = await Promise.all([
    listAll<any>((o) => spindle.world_books.list(o), uOpt, 300).catch(() => []),
    getGlobalIds(userId),
    getActivePersona(userId),
  ]);

  const books: BookSummary[] = booksRaw
    .filter((b) => b && b.id)
    .map((b) => ({
      id: String(b.id),
      name: String(b.name || 'Untitled Book').trim(),
      description: String(b.description || '').trim(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  let chat: any = null;
  let character: any = null;

  if (chatId) {
    try { chat = await spindle.chats.get(chatId); } catch {}
    if (!chat) {
      try {
        const chats = await listAll<any>((o) => spindle.chats.list(o), uOpt, 200);
        chat = chats.find((c) => String(c.id) === String(chatId)) || null;
      } catch {}
    }

    if (chat?.character_id) {
      const cid = String(chat.character_id);
      try { character = await spindle.characters.get(cid); } catch {}
      if (!character) {
        try {
          const chars = await listAll<any>((o) => spindle.characters.list(o), uOpt, 200);
          character = chars.find((c) => String(c.id) === cid) || null;
        } catch {}
      }
    }
  }

  // Query which entries are currently firing in this chat (optional — safe fallback to [])
  let activatedEntries: Array<{ id: string; bookId?: string; bookSource?: string; source?: string }> = [];
  if (chatId && typeof spindle.world_books?.getActivated === 'function') {
    try {
      const act = userId
        ? await spindle.world_books.getActivated(chatId, userId).catch(() => spindle.world_books.getActivated(chatId))
        : await spindle.world_books.getActivated(chatId);
      if (Array.isArray(act)) {
        activatedEntries = act.map((e: any) => ({
          id: String(e.id || ''),
          bookId: e.bookId ? String(e.bookId) : undefined,
          bookSource: e.bookSource ? String(e.bookSource) : undefined,
          source: e.source ? String(e.source) : 'keyword',
        }));
      }
    } catch {}
  }

  return {
    chatId: chatId || null,
    books,
    character: character
      ? {
          id: String(character.id),
          name: String(character.name || 'Character'),
          imageId: character.image_id ? String(character.image_id) : null,
          bookIds: getCharBookIds(character),
        }
      : null,
    persona: activePersona
      ? {
          id: String(activePersona.id),
          name: String(activePersona.name || 'Persona'),
          imageId: activePersona.image_id ? String(activePersona.image_id) : null,
          bookId: activePersona.attached_world_book_id ? String(activePersona.attached_world_book_id) : null,
        }
      : null,
    chatBookIds: chat ? getChatBookIds(chat) : [],
    globalIds,
    activatedEntries,
  };
}

/**
 * List all entries inside a specific World Book.
 */
async function loadEntries(bookId: string, userId?: string): Promise<EntrySummary[]> {
  if (!bookId) return [];
  const uOpt = userId ? { userId } : {};
  const raw = await listAll<any>(
    (o) => spindle.world_books.entries.list(bookId, o),
    uOpt,
    300,
  );
  return raw
    .filter((e) => e && e.id)
    .map((e) => ({
      id: String(e.id),
      world_book_id: String(e.world_book_id || bookId),
      comment: String(e.comment || '').trim(),
      key: Array.isArray(e.key) ? e.key.map(String).filter(Boolean) : [],
      keysecondary: Array.isArray(e.keysecondary) ? e.keysecondary.map(String).filter(Boolean) : [],
      content: String(e.content || ''),
      constant: Boolean(e.constant),
      disabled: Boolean(e.disabled),
      selective: Boolean(e.selective),
      order_value: Number.isFinite(Number(e.order_value)) ? Number(e.order_value) : 100,
    }))
    .sort((a, b) => a.order_value - b.order_value || a.comment.localeCompare(b.comment));
}

spindle.onFrontendMessage(async (payload: any, userId?: string, frontendSessionId?: string) => {
  if (!payload || typeof payload !== 'object' || !payload.type) return;
  const reqId = payload.reqId;

  const ok = (data: unknown) => replyTo({ type: 'ql_res', reqId, ok: true, data }, userId, frontendSessionId);
  const fail = (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    spindle.log?.error?.(`[Quick Lore] ${payload.type} failed:`, err);
    replyTo({ type: 'ql_res', reqId, ok: false, error: message }, userId, frontendSessionId);
  };

  try {
    switch (payload.type) {
      case 'ql_load': {
        const chatId = String(payload.chatId || '');
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_entries': {
        const bookId = String(payload.bookId || '');
        const entries = await loadEntries(bookId, userId);
        ok({ bookId, entries });
        break;
      }

      case 'ql_toggle_char_book': {
        const chatId = String(payload.chatId || '');
        const charId = String(payload.charId || '');
        const bookId = String(payload.bookId || '');
        if (!charId || !bookId) throw new Error('Missing character or book ID.');

        const char = await spindle.characters.get(charId);
        if (!char) throw new Error('Character not found.');
        const current = getCharBookIds(char);
        const next = current.includes(bookId)
          ? current.filter((id) => id !== bookId)
          : [...current, bookId];

        await spindle.characters.update(charId, { world_book_ids: next });
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_set_persona_book': {
        const chatId = String(payload.chatId || '');
        const personaId = String(payload.personaId || '');
        const bookId = payload.bookId ? String(payload.bookId) : null;
        if (!personaId) throw new Error('No active persona found.');

        await spindle.personas.update(personaId, { attached_world_book_id: bookId });
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_toggle_chat_book': {
        const chatId = String(payload.chatId || '');
        const bookId = String(payload.bookId || '');
        if (!chatId || !bookId) throw new Error('Open a chat first to attach a chat lorebook.');

        const chat = await spindle.chats.get(chatId);
        if (!chat) throw new Error('Chat not found.');
        const current = getChatBookIds(chat);
        const next = current.includes(bookId)
          ? current.filter((id) => id !== bookId)
          : [...current, bookId];

        const prevMeta = chat.metadata && typeof chat.metadata === 'object' ? chat.metadata : {};
        await spindle.chats.update(chatId, {
          metadata: { ...prevMeta, chat_world_book_ids: next },
        });
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_toggle_global_book': {
        const chatId = String(payload.chatId || '');
        const bookId = String(payload.bookId || '');
        if (!bookId) throw new Error('Missing book ID.');

        const globals = await getGlobalIds(userId);
        if (globals.includes(bookId)) {
          if (userId) {
            await spindle.world_books.deactivateGlobal(bookId, userId).catch(() => spindle.world_books.deactivateGlobal(bookId));
          } else {
            await spindle.world_books.deactivateGlobal(bookId);
          }
        } else {
          if (userId) {
            await spindle.world_books.activateGlobal(bookId, userId).catch(() => spindle.world_books.activateGlobal(bookId));
          } else {
            await spindle.world_books.activateGlobal(bookId);
          }
        }
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_update_entry': {
        const entryId = String(payload.entryId || '');
        const bookId = String(payload.bookId || '');
        if (!entryId) throw new Error('Missing entry ID.');

        const patch: Record<string, unknown> = {};
        if (typeof payload.disabled === 'boolean') patch.disabled = payload.disabled;
        if (typeof payload.constant === 'boolean') patch.constant = payload.constant;
        if (typeof payload.comment === 'string') patch.comment = payload.comment.trim();
        if (typeof payload.content === 'string') patch.content = payload.content;
        if (Array.isArray(payload.key)) {
          patch.key = payload.key.map((k: unknown) => String(k || '').trim()).filter(Boolean);
        }

        await spindle.world_books.entries.update(entryId, patch);
        const entries = bookId ? await loadEntries(bookId, userId) : [];
        ok({ bookId, entries });
        break;
      }

      case 'ql_create_entry': {
        const bookId = String(payload.bookId || '');
        if (!bookId) throw new Error('Select a lorebook first.');

        const keys = Array.isArray(payload.key)
          ? payload.key.map((k: unknown) => String(k || '').trim()).filter(Boolean)
          : [];
        const comment = String(payload.comment || '').trim() || 'New Entry';
        const content = String(payload.content || '').trim();
        const constant = Boolean(payload.constant);

        if (!content) throw new Error('Entry content cannot be empty.');

        await spindle.world_books.entries.create(bookId, {
          comment,
          key: keys,
          content,
          constant,
          disabled: false,
        });
        const entries = await loadEntries(bookId, userId);
        ok({ bookId, entries });
        break;
      }

      case 'ql_delete_entry': {
        const entryId = String(payload.entryId || '');
        const bookId = String(payload.bookId || '');
        if (!entryId) throw new Error('Missing entry ID.');

        await spindle.world_books.entries.delete(entryId);
        const entries = bookId ? await loadEntries(bookId, userId) : [];
        ok({ bookId, entries });
        break;
      }

      default:
        break;
    }
  } catch (err) {
    fail(err);
  }
});
