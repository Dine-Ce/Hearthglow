// 本地工具实际执行链路：联网搜索 / 剪贴板读写 / 一起听歌词解析与拉取

export async function webSearch(query) {
  const q = String(query || "").trim();
  if (!q) return { ok: false, error: "搜索关键词为空", items: [] };
  const items = [];
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const data = await res.json();
      if (data?.AbstractText) {
        items.push({
          title: data.Heading || q,
          snippet: String(data.AbstractText).slice(0, 300),
          url: data.AbstractURL || "",
        });
      }
      for (const topic of (data?.RelatedTopics || []).slice(0, 4)) {
        if (topic?.Text) {
          items.push({
            title: String(topic.Text).split(" - ")[0].slice(0, 60),
            snippet: String(topic.Text).slice(0, 220),
            url: topic.FirstURL || "",
          });
        }
      }
    }
  } catch {
    // ignore and try wikipedia fallback
  }
  if (!items.length) {
    try {
      const wpUrl = `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`;
      const res = await fetch(wpUrl, { signal: AbortSignal.timeout(8000) });
      if (res.ok) {
        const data = await res.json();
        if (data?.extract) {
          items.push({
            title: data.title || q,
            snippet: String(data.extract).slice(0, 320),
            url: data?.content_urls?.desktop?.page || "",
          });
        }
      }
    } catch {
      // offline or blocked
    }
  }
  if (!items.length) {
    return { ok: false, error: "暂未搜到可用结果（可能受网络/跨域限制）", items: [] };
  }
  return { ok: true, items };
}

export async function writeClipboardText(text) {
  const clean = String(text || "");
  if (!clean) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(clean);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement("textarea");
    el.value = clean;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export async function readClipboardText() {
  try {
    if (navigator?.clipboard?.readText) {
      return await navigator.clipboard.readText();
    }
  } catch {
    // permission denied or unsupported
  }
  return "";
}

export function parseLrc(lrcText) {
  const raw = String(lrcText || "");
  if (!raw.trim()) return [];
  const lines = [];
  const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  for (const row of raw.split(/\r?\n/)) {
    const matches = [...row.matchAll(re)];
    if (!matches.length) continue;
    const text = row.replace(re, "").trim();
    if (!text) continue;
    for (const m of matches) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const ms = m[3] ? parseInt(m[3].padEnd(3, "0"), 10) : 0;
      lines.push({ time: min * 60 + sec + ms / 1000, text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

export function getActiveLyricLine(lrcLines, currentTime) {
  if (!Array.isArray(lrcLines) || !lrcLines.length) return "";
  let cur = "";
  for (const line of lrcLines) {
    if (line.time <= (currentTime || 0) + 0.15) cur = line.text;
    else break;
  }
  return cur;
} 

export async function fetchLyricsOnline(title, artist = "") {
  const q = String(title || "").trim();
  if (!q) return "";
  try {
    const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(q)}${artist ? `&artist_name=${encodeURIComponent(artist)}` : ""}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return "";
    const data = await res.json();
    if (Array.isArray(data) && data.length) {
      const best = data.find((x) => x?.syncedLyrics) || data[0];
      return best?.syncedLyrics || best?.plainLyrics || "";
    }
  } catch {
    // ignore offline errors
  }
  return "";
}
