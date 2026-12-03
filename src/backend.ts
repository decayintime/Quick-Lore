/**
 * Quick Lore — Lumiverse Spindle Backend (v1.0.1)
 *
 * Provides fast, composer-first Lorebook / World Book management across all 4
 * Lumiverse scopes:
 *  - Character (`character.world_book_ids` / `character.extensions.world_book_ids`)
 *  - Active Persona (`persona.attached_world_book_id`)
 *  - Active Chat (`chat.metadata.chat_world_book_ids`)
 *  - Global (`spindle.world_books.getGlobal / activateGlobal / deactivateGlobal`)
 *
 * Operator-scoped safe: forwards `userId` on EVERY read and mutation call
 * and replies strictly to the requesting `frontendSessionId`.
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
 * Operator-scoped safe call wrapper: passes `userId` as a trailing string
 * argument first, and falls back to `{ userId }` if the host method expects
 * an options object instead.
 */
async function callWithUser<T>(
  fn: (...args: any[]) => Promise<T>,
  baseArgs: any[],
  userId?: string,
): Promise<T> {
  if (!userId) return fn(...baseArgs);
  try {
    return await fn(...baseArgs, userId);
  } catch (err: any) {
    const msg = String(err?.message || err || '');
    if (msg.includes('userId') || msg.includes('operator-scoped')) {
      return await fn(...baseArgs, { userId });
    }
    throw err;
  }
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
 * Safely read the active persona.
 */
async function getActivePersona(userId?: string): Promise<any | null> {
  const uOpt = userId ? { userId } : {};
  try {
    const active = await callWithUser(
      (...a) => spindle.personas.getActive(...a),
      [],
      userId,
    );
    if (active) return active;
  } catch {}

  try {
    const def = await callWithUser(
      (...a) => spindle.personas.getDefault(...a),
      [],
      userId,
    );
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
    const ids = await callWithUser(
      (...a) => spindle.world_books.getGlobal(...a),
      [],
      userId,
    );
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Extract attached world book IDs from a CharacterDTO.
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
    try {
      chat = await callWithUser((...a) => spindle.chats.get(...a), [chatId], userId);
    } catch {}
    if (!chat) {
      try {
        const chats = await listAll<any>((o) => spindle.chats.list(o), uOpt, 200);
        chat = chats.find((c) => String(c.id) === String(chatId)) || null;
      } catch {}
    }

    if (chat?.character_id) {
      const cid = String(chat.character_id);
      try {
        character = await callWithUser((...a) => spindle.characters.get(...a), [cid], userId);
      } catch {}
      if (!character) {
        try {
          const chars = await listAll<any>((o) => spindle.characters.list(o), uOpt, 200);
          character = chars.find((c) => String(c.id) === cid) || null;
        } catch {}
      }
    }
  }

  let activatedEntries: Array<{ id: string; bookId?: string; bookSource?: string; source?: string }> = [];
  if (chatId && typeof spindle.world_books?.getActivated === 'function') {
    try {
      const act = await callWithUser(
        (...a) => spindle.world_books.getActivated(...a),
        [chatId],
        userId,
      );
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

        const char = await callWithUser((...a) => spindle.characters.get(...a), [charId], userId);
        if (!char) throw new Error('Character not found.');
        const current = getCharBookIds(char);
        const next = current.includes(bookId)
          ? current.filter((id) => id !== bookId)
          : [...current, bookId];

        await callWithUser(
          (...a) => spindle.characters.update(...a),
          [charId, { world_book_ids: next }],
          userId,
        );
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_set_persona_book': {
        const chatId = String(payload.chatId || '');
        const personaId = String(payload.personaId || '');
        const bookId = payload.bookId ? String(payload.bookId) : null;
        if (!personaId) throw new Error('No active persona found.');

        await callWithUser(
          (...a) => spindle.personas.update(...a),
          [personaId, { attached_world_book_id: bookId }],
          userId,
        );
        const overview = await loadOverview(chatId, userId);
        ok(overview);
        break;
      }

      case 'ql_toggle_chat_book': {
        const chatId = String(payload.chatId || '');
        const bookId = String(payload.bookId || '');
        if (!chatId || !bookId) throw new Error('Open a chat first to attach a chat lorebook.');

        const chat = await callWithUser((...a) => spindle.chats.get(...a), [chatId], userId);
        if (!chat) throw new Error('Chat not found.');
        const current = getChatBookIds(chat);
        const next = current.includes(bookId)
          ? current.filter((id) => id !== bookId)
          : [...current, bookId];

        const prevMeta = chat.metadata && typeof chat.metadata === 'object' ? chat.metadata : {};
        await callWithUser(
          (...a) => spindle.chats.update(...a),
          [chatId, { metadata: { ...prevMeta, chat_world_book_ids: next } }],
          userId,
        );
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
          await callWithUser((...a) => spindle.world_books.deactivateGlobal(...a), [bookId], userId);
        } else {
          await callWithUser((...a) => spindle.world_books.activateGlobal(...a), [bookId], userId);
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

        await callWithUser(
          (...a) => spindle.world_books.entries.update(...a),
          [entryId, patch],
          userId,
        );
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

        await callWithUser(
          (...a) => spindle.world_books.entries.create(...a),
          [bookId, { comment, key: keys, content, constant, disabled: false }],
          userId,
        );
        const entries = await loadEntries(bookId, userId);
        ok({ bookId, entries });
        break;
      }

      case 'ql_delete_entry': {
        const entryId = String(payload.entryId || '');
        const bookId = String(payload.bookId || '');
        if (!entryId) throw new Error('Missing entry ID.');

        await callWithUser(
          (...a) => spindle.world_books.entries.delete(...a),
          [entryId],
          userId,
        );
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
