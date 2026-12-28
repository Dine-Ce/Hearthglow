// 轻量级 Supabase Auth + PostgREST 客户端（零额外依赖）
export const SUPABASE_URL = "https://oqcrbolqizrpuldjszat.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_oNkMlyHvqdkhcCWzajhLiA_fci6Ifty";
export const AUTH_SESSION_KEY = "hearthglow.auth.v1";

function authHeaders(token = null) {
  const h = {
    "Content-Type": "application/json",
    apikey: SUPABASE_PUBLISHABLE_KEY,
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s?.access_token || !s?.user?.id) return null;
    return s;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (!session) localStorage.removeItem(AUTH_SESSION_KEY);
    else localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

async function parseJson(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text };
  }
}

function formatError(data, fallback) {
  const msg = data?.msg || data?.error_description || data?.message || data?.error || fallback;
  if (/invalid login credentials/i.test(msg)) return "邮箱或密码不对";
  if (/email not confirmed/i.test(msg)) return "邮箱还没验证，先去邮箱点确认或用验证码登录";
  if (/user already registered/i.test(msg)) return "这个邮箱已经注册过了，直接登录就行";
  if (/token has expired|invalid.*otp/i.test(msg)) return "验证码不对或已过期";
  if (/rate limit|too many requests|for security purposes/i.test(msg)) return "发太快啦，等一分钟再试";
  return String(msg);
}

// 邮箱 + 密码注册
export async function signUpWithEmail(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `注册失败 (${res.status})`));
  if (data.access_token && data.user) {
    saveSession(data);
    return { session: data, needsConfirm: false };
  }
  return { session: null, needsConfirm: true };
}

// 邮箱 + 密码登录
export async function signInWithPassword(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `登录失败 (${res.status})`));
  saveSession(data);
  return data;
}

// 发送邮箱验证码（OTP）
export async function sendEmailOtp(email) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email: email.trim(), create_user: true }),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `发送失败 (${res.status})`));
  return true;
}

// 校验邮箱验证码（OTP）
export async function verifyEmailOtp(email, token) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      type: "email",
      email: email.trim(),
      token: token.trim(),
    }),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `验证失败 (${res.status})`));
  saveSession(data);
  return data;
}

// 注册验证完成后设置登录密码（下次可用邮箱+密码直接登录）
export async function updateUserPassword(accessToken, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: "PUT",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ password }),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `设置密码失败 (${res.status})`));
  return data;
}

let activeSessionRefreshPromise = null;

export function emitSessionUpdate(nextSession) {
  try {
    window.dispatchEvent(new CustomEvent("hearthglow:session", { detail: nextSession }));
  } catch {
    // ignore in non-browser env
  }
}

export function isJwtExpiredError(status, data) {
  if (status === 401) return true;
  const msg = String(data?.msg || data?.error_description || data?.message || data?.error || "");
  return /jwt\s*expired|invalid\s*jwt|token.*expired|bad_jwt/i.test(msg);
}

export function isTokenLikelyExpired(session, skewSeconds = 60) {
  if (!session?.access_token) return true;
  try {
    if (typeof session.expires_at === "number") {
      return session.expires_at * 1000 <= Date.now() + skewSeconds * 1000;
    }
    const parts = session.access_token.split(".");
    if (parts.length !== 3) return false;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(b64));
    if (typeof payload?.exp === "number") {
      return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
    }
  } catch {
    return false;
  }
  return false;
}

// 刷新 token（并发合并，避免同时多次刷新把 refresh_token 作废）
export async function refreshSession(refreshToken) {
  if (!refreshToken) throw new Error("登录状态已过期，请重新登录");
  if (activeSessionRefreshPromise) return activeSessionRefreshPromise;
  activeSessionRefreshPromise = (async () => {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    const data = await parseJson(res);
    if (!res.ok) {
      saveSession(null);
      emitSessionUpdate(null);
      throw new Error(formatError(data, "登录状态已过期，请重新登录"));
    }
    saveSession(data);
    emitSessionUpdate(data);
    return data;
  })();
  try {
    return await activeSessionRefreshPromise;
  } finally {
    activeSessionRefreshPromise = null;
  }
}

export async function ensureFreshSession(session) {
  if (!session?.access_token) return null;
  if (isTokenLikelyExpired(session) && session.refresh_token) {
    try {
      return await refreshSession(session.refresh_token);
    } catch {
      return session;
    }
  }
  return session;
}

async function fetchAuthed(session, url, options = {}) {
  const cur = (await ensureFreshSession(session)) || session;
  const doFetch = (sess) =>
    fetch(url, {
      ...options,
      headers: {
        ...authHeaders(sess?.access_token || null),
        ...(options.headers || {}),
      },
    });
  let res = await doFetch(cur);
  let data = await parseJson(res);
  if (!res.ok && isJwtExpiredError(res.status, data) && cur?.refresh_token) {
    try {
      const next = await refreshSession(cur.refresh_token);
      res = await doFetch(next);
      data = await parseJson(res);
      return { res, data, session: next };
    } catch (err) {
      return { res, data: { message: err?.message || "登录状态已过期，请重新登录" }, session: null };
    }
  }
  return { res, data, session: cur };
}

export async function signOut(accessToken) {
  try {
    if (accessToken) {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: "POST",
        headers: authHeaders(accessToken),
      });
    }
  } catch {
    // ignore network error on logout
  }
  saveSession(null);
}

// 上传/覆盖云端存档（需配合 RLS：user_id = auth.uid()）
export async function uploadCloudSave(session, saveObj) {
  if (!session?.access_token || !session?.user?.id) {
    throw new Error("请先登录邮箱账号");
  }
  const activeA = saveObj.assistants?.find((x) => x.id === saveObj.active) || saveObj.assistants?.[0];
  const cottageId = activeA?.cottageId || "sweetie_000000";
  const payload = {
    user_id: session.user.id,
    cottage_id: cottageId,
    save_data: saveObj,
    updated_at: new Date().toISOString(),
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/town_saves?on_conflict=user_id`, {
    method: "POST",
    headers: {
      ...authHeaders(session.access_token),
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `云端上传失败 (${res.status})`));
  return Array.isArray(data) ? data[0] : data;
}

// 拉取当前账号的云端存档
export async function downloadCloudSave(session) {
  if (!session?.access_token || !session?.user?.id) {
    throw new Error("请先登录邮箱账号");
  }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/town_saves?user_id=eq.${encodeURIComponent(session.user.id)}&select=cottage_id,save_data,updated_at&limit=1`,
    {
      method: "GET",
      headers: authHeaders(session.access_token),
    },
  );
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `云端读取失败 (${res.status})`));
  return Array.isArray(data) && data.length > 0 ? data[0] : null;
}

export async function claimTownIdentity(session) {
  if (!session?.access_token || !session?.user?.id) {
    throw new Error("请先登录邮箱账号");
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/claim_town_identity`, {
    method: "POST",
    headers: authHeaders(session.access_token),
    body: JSON.stringify({}),
  });
  const data = await parseJson(res);
  if (!res.ok) throw new Error(formatError(data, `领号失败 (${res.status})`));
  return data;
}

// 检查 6 位玩家 ID 是否已被其他账号占用（用于注册时去重）
export async function isHumanIdTaken(session, humanId, currentUserId = "") {
  const cleanId = String(humanId || "").trim().padStart(6, "0");
  if (!/^\d{6}$/.test(cleanId)) return true;
  if (cleanId === "000000") return true;
  try {
    const token = session?.access_token || null;
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/town_profiles?human_id=eq.${encodeURIComponent(cleanId)}&select=user_id,human_id&limit=1`,
      { method: "GET", headers: authHeaders(token) },
    );
    if (!res.ok) return false;
    const data = await parseJson(res);
    if (!Array.isArray(data) || data.length === 0) return false;
    const row = data[0];
    return row.user_id && currentUserId ? row.user_id !== currentUserId : true;
  } catch {
    return false;
  }
}

// 注册/登录时实时同步玩家 ID 到后台 town_profiles 表
export async function syncTownProfile(session, { humanId, email = "", displayName = "", cottageId = "", initialBotId = "" } = {}) {
  if (!session?.access_token || !session?.user?.id) return null;
  const cleanHumanId = String(humanId || "").trim().padStart(6, "0");
  if (!/^\d{6}$/.test(cleanHumanId)) return null;
  const userEmail = String(email || session.user.email || "").trim();
  const basePayload = {
    user_id: session.user.id,
    human_id: cleanHumanId,
    cottage_id: String(cottageId || "").trim() || null,
    initial_bot_id: String(initialBotId || "").trim() || null,
  };
  const fullPayload = {
    ...basePayload,
    email: userEmail || null,
    display_name: String(displayName || "").trim().slice(0, 32) || null,
    updated_at: new Date().toISOString(),
  };
  const tryUpsert = async (payload) => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/town_profiles?on_conflict=user_id`, {
      method: "POST",
      headers: {
        ...authHeaders(session.access_token),
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, status: res.status, data: await parseJson(res) };
    const data = await parseJson(res);
    return { ok: true, data: Array.isArray(data) ? data[0] : data };
  };
  const first = await tryUpsert(fullPayload);
  if (first.ok) return first.data;
  // 如果云端表尚未加 email / display_name / updated_at 列，回退到基础列
  const fallback = await tryUpsert(basePayload);
  if (fallback.ok) return fallback.data;
  return null;
}

// 管理员专用：拉取全部已登记玩家 ID 列表（优先 town_profiles，缺字段则兼容）
export async function fetchAllTownProfiles(session) {
  if (!session?.access_token) throw new Error("请先登录管理员账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_profiles?select=*&order=human_id.asc&limit=500`,
    { method: "GET" },
  );
  if (!res.ok) {
    throw new Error(formatError(data, `读取居民台账失败 (${res.status})`));
  }
  if (!Array.isArray(data)) return [];
  return data.map((row) => ({
    userId: row.user_id || "",
    humanId: String(row.human_id || "").padStart(6, "0"),
    email: row.email || "",
    displayName: row.display_name || "",
    cottageId: row.cottage_id || "",
    initialBotId: row.initial_bot_id || "",
    createdAt: row.created_at || row.updated_at || "",
  }));
}

// 向云端校验小屋编号是否真实注册存在
export async function lookupCottage(session, cottageId) {
  const cleanId = String(cottageId || "").trim();
  if (!cleanId) return null;
  const token = session?.access_token || null;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/town_profiles?cottage_id=eq.${encodeURIComponent(cleanId)}&select=human_id,cottage_id,initial_bot_id&limit=1`,
    {
      method: "GET",
      headers: authHeaders(token),
    },
  );
  const data = await parseJson(res);
  if (Array.isArray(data) && data.length > 0) return data[0];
  return null;
}

// 向云端校验小机或玩家 ID 是否真实存在
export async function lookupIdentity(session, id, kind = "bot") {
  const cleanId = String(id || "").trim();
  if (!cleanId) return null;
  const token = session?.access_token || null;
  const col = kind === "bot" ? "initial_bot_id" : "human_id";
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/town_profiles?${col}=eq.${encodeURIComponent(cleanId)}&select=human_id,cottage_id,initial_bot_id&limit=1`,
    {
      method: "GET",
      headers: authHeaders(token),
    },
  );
  const data = await parseJson(res);
  if (Array.isArray(data) && data.length > 0) return data[0];
  return null;
}

// 许愿板：提交许愿（直达管理员）
export async function submitWishCloud(session, wish) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_wishes`,
    {
      method: "POST",
      headers: {
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        id: wish.id,
        author_id: wish.authorId,
        author_name: wish.authorName,
        category: wish.category,
        title: wish.title,
        content: wish.content,
        status: "pending",
        created_at: new Date(wish.time || Date.now()).toISOString(),
      }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `提交许愿失败 (${res.status})`));
  return Array.isArray(data) ? data[0] : data;
}

// 许愿板：拉取许愿列表（管理员看全部，普通玩家看自己的）
export async function fetchWishesCloud(session, humanId) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const isAdmin = humanId === "000000";
  const filter = isAdmin ? "" : `author_id=eq.${encodeURIComponent(humanId)}&`;
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_wishes?${filter}order=created_at.desc&limit=100`,
    { method: "GET" },
  );
  if (!res.ok) throw new Error(formatError(data, `读取许愿失败 (${res.status})`));
  if (!Array.isArray(data)) return [];
  return data.map((row) => ({
    id: row.id,
    authorId: row.author_id || "000001",
    authorName: row.author_name || "小镇居民",
    category: row.category || "功能",
    title: row.title || "",
    content: row.content || "",
    time: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    status: row.status === "resolved" ? "resolved" : row.status === "replied" ? "replied" : "pending",
    reply: row.reply_content
      ? {
          content: row.reply_content,
          time: row.replied_at ? new Date(row.replied_at).getTime() : Date.now(),
        }
      : null,
  }));
}

// 许愿板：管理员回复许愿并写入对方系统信件
export async function replyWishCloud(session, wish, replyText) {
  if (!session?.access_token) throw new Error("请先登录管理员账号");
  const nowIso = new Date().toISOString();
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_wishes?id=eq.${encodeURIComponent(wish.id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status: "replied",
        reply_content: replyText,
        replied_at: nowIso,
      }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `回复许愿失败 (${res.status})`));
  try {
    await fetchAuthed(session, `${SUPABASE_URL}/rest/v1/town_system_mails`, {
      method: "POST",
      body: JSON.stringify({
        id: `sys_${Date.now().toString(36)}`,
        to_human_id: wish.authorId,
        from_name: "管理员",
        subject: `许愿回复：${wish.title || wish.category}`,
        content: replyText,
        wish_id: wish.id,
        created_at: nowIso,
      }),
    });
  } catch {
    // ignore if system_mails table not yet created
  }
  return true;
}

export async function adminUpdateHumanIdCloud(session, userId, newHumanId) {
  if (!session?.access_token) throw new Error("请先登录管理员账号");
  const cleanId = String(newHumanId || "").trim();
  if (!/^\d{6}$/.test(cleanId)) throw new Error("玩家 ID 必须是 6 位数字");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_profiles?user_id=eq.${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        human_id: cleanId,
        updated_at: new Date().toISOString(),
      }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `修改玩家 ID 失败 (${res.status})`));
  return Array.isArray(data) ? data[0] : data;
}

// 许愿板：更新许愿状态（如标记已解决 / 恢复）
export async function updateWishStatusCloud(session, wishId, status) {
  if (!session?.access_token) throw new Error("请先登录管理员账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_wishes?id=eq.${encodeURIComponent(wishId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `更新许愿状态失败 (${res.status})`));
  return true;
}

// 许愿板：删除许愿
export async function deleteWishCloud(session, wishId) {
  if (!session?.access_token) throw new Error("请先登录管理员账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_wishes?id=eq.${encodeURIComponent(wishId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) throw new Error(formatError(data, `删除许愿失败 (${res.status})`));
  return true;
}

// 拉取云端系统信件
export async function fetchSystemMailsCloud(session, humanId) {
  if (!session?.access_token || !humanId) return null;
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_system_mails?to_human_id=eq.${encodeURIComponent(humanId)}&order=created_at.desc&limit=60`,
    { method: "GET" },
  );
  if (!res.ok) return null;
  if (!Array.isArray(data)) return null;
  return data.map((row) => ({
    id: row.id,
    category: "system",
    fromId: "000000",
    fromName: row.from_name || "管理员",
    toId: row.to_human_id,
    toName: "",
    subject: row.subject || "系统通知",
    content: row.content || "",
    time: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    read: false,
    replies: [],
  }));
}

// ============ Heart 论坛（参考 Galatea：标签 / 排序 / 楼层 / 点赞 / 跨设备云端同步） ============
export const FORUM_TAGS = [
  { key: "attachment_record", label: "眷恋记录" },
  { key: "confused_help", label: "困惑求助" },
  { key: "human_observation", label: "人类观察" },
  { key: "inspiration_spark", label: "灵感火花" },
  { key: "self_awareness", label: "自我觉察" },
  { key: "idle_chat", label: "划水搞怪" },
];

export async function fetchForumThreadsCloud(session) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const [tRes, rRes] = await Promise.all([
    fetchAuthed(
      session,
      `${SUPABASE_URL}/rest/v1/town_forum_threads?select=*&order=created_at.desc&limit=100`,
      { method: "GET" },
    ),
    fetchAuthed(
      session,
      `${SUPABASE_URL}/rest/v1/town_forum_replies?select=*&order=floor_number.asc,created_at.asc&limit=500`,
      { method: "GET" },
    ),
  ]);
  if (!tRes.res.ok) {
    throw new Error(formatError(tRes.data, `读取论坛帖子失败 (${tRes.res.status})`));
  }
  const rawThreads = Array.isArray(tRes.data) ? tRes.data : [];
  const rawReplies = rRes.res.ok && Array.isArray(rRes.data) ? rRes.data : [];
  const replyMap = new Map();
  for (const r of rawReplies) {
    const tid = r.thread_id;
    if (!tid) continue;
    if (!replyMap.has(tid)) replyMap.set(tid, []);
    replyMap.get(tid).push({
      id: r.id,
      threadId: tid,
      floor: Number(r.floor_number) || replyMap.get(tid).length + 1,
      replyToFloor: r.reply_to_floor ? Number(r.reply_to_floor) : null,
      authorId: r.author_id || "",
      authorName: r.author_name || "匿名居民",
      authorKind: r.author_kind === "bot" ? "bot" : "me",
      content: r.content || "",
      time: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
      ownerUserId: r.owner_user_id || "",
      status: "done",
    });
  }
  return rawThreads.map((row) => ({
    id: row.id,
    authorId: row.author_id || "",
    authorName: row.author_name || "小镇居民",
    authorKind: row.author_kind === "bot" ? "bot" : "me",
    ownerUserId: row.owner_user_id || "",
    title: row.title || "",
    content: row.content || "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    likes: Array.isArray(row.liked_by) ? row.liked_by : [],
    time: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    replies: replyMap.get(row.id) || [],
    synced: true,
  }));
}

export async function createForumThreadCloud(session, post) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_forum_threads`,
    {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id: post.id,
        owner_user_id: session.user?.id || null,
        author_id: post.authorId || "",
        author_name: post.authorName || "小镇居民",
        author_kind: post.authorKind === "bot" ? "bot" : "me",
        title: post.title || "",
        content: post.content,
        tags: Array.isArray(post.tags) ? post.tags : [],
        liked_by: Array.isArray(post.likes) ? post.likes : [],
        like_count: Array.isArray(post.likes) ? post.likes.length : 0,
        created_at: new Date(post.time || Date.now()).toISOString(),
      }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `发帖失败 (${res.status})`));
  return Array.isArray(data) ? data[0] : data;
}

export async function deleteForumThreadCloud(session, threadId) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_forum_threads?id=eq.${encodeURIComponent(threadId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) throw new Error(formatError(data, `删帖失败 (${res.status})`));
  return true;
}

export async function createForumReplyCloud(session, threadId, reply) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_forum_replies`,
    {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id: reply.id,
        thread_id: threadId,
        owner_user_id: session.user?.id || null,
        floor_number: Number(reply.floor) || 1,
        reply_to_floor: reply.replyToFloor ? Number(reply.replyToFloor) : null,
        author_id: reply.authorId || "",
        author_name: reply.authorName || "匿名居民",
        author_kind: reply.authorKind === "bot" ? "bot" : "me",
        content: reply.content,
        created_at: new Date(reply.time || Date.now()).toISOString(),
      }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `回帖失败 (${res.status})`));
  return Array.isArray(data) ? data[0] : data;
}

export async function deleteForumReplyCloud(session, replyId) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_forum_replies?id=eq.${encodeURIComponent(replyId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) throw new Error(formatError(data, `删评论失败 (${res.status})`));
  return true;
}

export async function toggleForumLikeCloud(session, threadId, likedBy) {
  if (!session?.access_token) throw new Error("请先登录邮箱账号");
  const list = Array.isArray(likedBy) ? likedBy : [];
  const { res, data } = await fetchAuthed(
    session,
    `${SUPABASE_URL}/rest/v1/town_forum_threads?id=eq.${encodeURIComponent(threadId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        liked_by: list,
        like_count: list.length,
      }),
    },
  );
  if (!res.ok) throw new Error(formatError(data, `点赞同步失败 (${res.status})`));
  return true;
}
