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

// 刷新 token
export async function refreshSession(refreshToken) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    saveSession(null);
    throw new Error(formatError(data, "登录状态已过期，请重新登录"));
  }
  saveSession(data);
  return data;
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
