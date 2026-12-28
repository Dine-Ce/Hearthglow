import React, { useEffect, useMemo, useState } from "react";
import {
  fetchAllTownProfiles,
  syncTownProfile,
  adminUpdateHumanIdCloud,
} from "../supabase.js";

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}‑${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function AdminRegistryModule({ ctx }) {
  const { s, session, tell } = ctx;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [lastSync, setLastSync] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editIdValue, setEditIdValue] = useState("");
  const [savingId, setSavingId] = useState(false);

  async function load() {
    if (!session?.access_token) {
      setError("请先登录管理员账号");
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (session?.user?.id) {
        await syncTownProfile(session, {
          humanId: String(s?.human?.id || "000000").padStart(6, "0"),
          email: session.user.email || "",
          displayName: s?.human?.name || "",
        }).catch(() => {});
      }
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
      `${r.humanId} ${r.email} ${r.displayName}`
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query]);

  const isSearching = Boolean(query.trim());
  const visibleRows = useMemo(() => {
    if (isSearching || expanded) return filtered;
    return filtered.slice(0, 10);
  }, [filtered, isSearching, expanded]);
  const hiddenCount = Math.max(0, filtered.length - 10);

  async function saveEditedId(row) {
    const nextId = editIdValue.trim();
    if (!/^\d{6}$/.test(nextId)) {
      tell?.("请输入 6 位数字 ID");
      return;
    }
    const conflict = rows.find((x) => x.humanId === nextId && x.userId !== row.userId);
    if (conflict) {
      tell?.(`ID ${nextId} 已被其他居民占用，请换一个`);
      return;
    }
    setSavingId(true);
    try {
      await adminUpdateHumanIdCloud(session, row.userId, nextId);
      setRows((prev) =>
        prev.map((x) => (x.userId === row.userId ? { ...x, humanId: nextId } : x)),
      );
      setEditingUserId(null);
      setEditIdValue("");
      tell?.(`已将 ID 修改为 ${nextId}`);
    } catch (err) {
      tell?.(err?.message || "修改 ID 失败");
    } finally {
      setSavingId(false);
    }
  }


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

      {duplicateIds.size > 0 && (
        <div
          className="hgModCard"
          style={{ borderColor: "#e58282", background: "rgba(255, 235, 235, 0.78)", color: "#b33636" }}
        >
          <b>发现重复玩家 ID（{[...duplicateIds].join("、")}）</b>
          <small>请点对应居民卡片右上角的「改 ID」手动错开编号。</small>
        </div>
      )}

      {!error && !loading && !filtered.length && (
        <div className="hgShellNote">
          {query.trim() ? "没有匹配的居民记录" : "后台暂时还没有登记记录"}
        </div>
      )}

      {visibleRows.map((r) => {
        const isDup = duplicateIds.has(r.humanId);
        const isEditing = editingUserId === r.userId;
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
              <div className="hgModMiniBtns">
                {r.userId && (
                  <button
                    type="button"
                    className="hgMiniDelBtn"
                    onClick={() => {
                      if (isEditing) {
                        setEditingUserId(null);
                        setEditIdValue("");
                      } else {
                        setEditingUserId(r.userId);
                        setEditIdValue(r.humanId);
                      }
                    }}
                  >
                    {isEditing ? "取消" : "改 ID"}
                  </button>
                )}
                <button
                  type="button"
                  className="hgMiniDelBtn"
                  onClick={() => copyText(r.humanId, " ID")}
                >
                  复制 ID
                </button>
              </div>
            </div>
            {isEditing && (
              <div className="hgModRow">
                <input
                  className="hgSettingInput"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="输入 6 位新 ID"
                  value={editIdValue}
                  onChange={(e) => setEditIdValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
                <button
                  type="button"
                  className="hgGlassBtn on"
                  disabled={savingId || editIdValue.length !== 6}
                  onClick={() => saveEditedId(r)}
                >
                  {savingId ? "保存中…" : "保存"}
                </button>
              </div>
            )}
            <small style={{ opacity: 0.85 }}>
              昵称：{r.displayName || "未填"} · 邮箱：{r.email || "未同步"}
            </small>
            {r.createdAt && (
              <small style={{ opacity: 0.6 }}>
                登记时间：{formatTime(r.createdAt)}
              </small>
            )}
          </article>
        );
      })}

      {!isSearching && hiddenCount > 0 && (
        <button
          type="button"
          className="hgGlassBtn full"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "收起后面居民" : `展开其余 ${hiddenCount} 位居民`}
        </button>
      )}
    </div>
  );
}
