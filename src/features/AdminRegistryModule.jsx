import React, { useEffect, useMemo, useState } from "react";
import { fetchAllTownProfiles } from "../supabase.js";

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}‑${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AdminRegistryModule({ ctx }) {
  const { session, tell } = ctx;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [lastSync, setLastSync] = useState(0);

  async function load() {
    if (!session?.access_token) {
      setError("请先登录管理员账号");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const list = await fetchAllTownProfiles(session);
      setRows(list);
      setLastSync(Date.now());
    } catch (err) {
      setError(err?.message || "读取居民台账失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [session?.access_token]);

  const duplicateIds = useMemo(() => {
    const counts = new Map();
    for (const r of rows) {
      counts.set(r.humanId, (counts.get(r.humanId) || 0) + 1);
    }
    const dups = new Set();
    for (const [id, c] of counts.entries()) {
      if (c > 1) dups.add(id);
    }
    return dups;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.humanId} ${r.email} ${r.displayName} ${r.cottageId} ${r.initialBotId}`
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query]);

  async function copyText(val, label) {
    try {
      await navigator.clipboard.writeText(val);
      tell?.(`已复制${label}：${val}`);
    } catch {
      tell?.("复制失败");
    }
  }

  return (
    <div className="hgModStack">
      <div className="hgShellNote">
        仅管理员可见（ID 000000）· 实时读取后台已登记玩家 ID，注册时自动查重同步。
      </div>

      <div className="hgModCard">
        <div className="hgModHead">
          <b>
            已登记 {rows.length} 位
            {duplicateIds.size > 0 && (
              <span style={{ color: "#d94b4b", marginLeft: 8 }}>
                重复 ID：{duplicateIds.size} 组
              </span>
            )}
          </b>
          <button
            type="button"
            className="hgMiniDelBtn"
            disabled={loading}
            onClick={load}
          >
            {loading ? "刷新中…" : "刷新"}
          </button>
        </div>
        {lastSync > 0 && (
          <small style={{ opacity: 0.68 }}>
            上次同步：{formatTime(new Date(lastSync).toISOString())}
          </small>
        )}
        <input
          type="search"
          className="hgSettingInput"
          placeholder="搜玩家 ID / 邮箱 / 昵称"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {error && (
        <div className="hgModCard" style={{ color: "#c94040" }}>
          <b>读取失败</b>
          <small>{error}</small>
          <small style={{ opacity: 0.78 }}>
            请确认 Supabase 的 town_profiles 表已开启管理员读取权限（RLS）并包含 user_id、human_id 列。
          </small>
        </div>
      )}

      {!error && !loading && !filtered.length && (
        <div className="hgShellNote">
          {query.trim() ? "没有匹配的居民记录" : "后台暂时还没有登记记录"}
        </div>
      )}

      {filtered.map((r) => {
        const isDup = duplicateIds.has(r.humanId);
        return (
          <article
            key={`${r.userId || r.humanId}_${r.email}`}
            className="hgModCard"
            style={isDup ? { borderColor: "#e58282" } : undefined}
          >
            <div className="hgModHead">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <b style={{ fontSize: 15, letterSpacing: "0.04em" }}>
                  ID {r.humanId}
                </b>
                {r.humanId === "000000" && (
                  <span className="hgWishBadge replied">管理员</span>
                )}
                {isDup && (
                  <span
                    className="hgWishBadge"
                    style={{ background: "#ffe3e3", color: "#c93b3b" }}
                  >
                    重复
                  </span>
                )}
              </div>
              <button
                type="button"
                className="hgMiniDelBtn"
                onClick={() => copyText(r.humanId, " ID")}
              >
                复制 ID
              </button>
            </div>
            <small style={{ opacity: 0.85 }}>
              昵称：{r.displayName || "未填"} · 邮箱：{r.email || "未同步"}
            </small>
            {(r.cottageId || r.initialBotId) && (
              <small style={{ opacity: 0.68 }}>
                {r.cottageId ? `小屋：${r.cottageId}` : ""}
                {r.cottageId && r.initialBotId ? " · " : ""}
                {r.initialBotId ? `小机：${r.initialBotId}` : ""}
              </small>
            )}
            {r.createdAt && (
              <small style={{ opacity: 0.6 }}>
                登记时间：{formatTime(r.createdAt)}
              </small>
            )}
          </article>
        );
      })}
    </div>
  );
}
