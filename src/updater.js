// Hearthglow 应用内热更新检查模块
// 壳子只装一次，后续网页包构建后生成 version.json，启动时自动比对版本号

export const APP_VERSION = "1.0.21";

export const UPDATE_URL =
  "https://raw.githubusercontent.com/Dine-Ce/Hearthglow/main/version.json";

export function compareVersions(a = "0.0.0", b = "0.0.0") {
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da - db;
  }
  return 0;
}

export async function checkUpdate(url = UPDATE_URL) {
  try {
    const res = await fetch(`${url}?t=${Date.now()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    const data = await res.json();
    const remote = String(data.version || "").trim();
    if (!remote) return { ok: false, reason: "no_version" };
    return {
      ok: true,
      hasUpdate: compareVersions(remote, APP_VERSION) > 0,
      current: APP_VERSION,
      remote,
      apkUrl: data.apkUrl || "",
      bundleUrl: data.bundleUrl || "",
      notes: data.notes || "",
    };
  } catch (e) {
    return { ok: false, reason: e.message || "network_error" };
  }
}
