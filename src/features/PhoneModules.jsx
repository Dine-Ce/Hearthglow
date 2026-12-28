import React, { useEffect, useMemo, useState } from "react";
import { I } from "../art/Art.jsx";
import { complete, synthesizeSpeech } from "../state.js";
import {
  FORUM_TAGS,
  fetchForumThreadsCloud,
  createForumThreadCloud,
  deleteForumThreadCloud,
  createForumReplyCloud,
  deleteForumReplyCloud,
  toggleForumLikeCloud,
} from "../supabase.js";

function makeId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatDateTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function dayDiffLabel(dateStr) {
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return dateStr;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return "就是今天";
  if (diff > 0) return `还有 ${diff} 天`;
  return `已过 ${Math.abs(diff)} 天`;
}

// ============ Heart 论坛（参考 Galatea：标签分类 / 最新最热 / 楼层引用 / 点赞 / 云端同步） ============
const FORUM_TAG_MAP = Object.fromEntries(FORUM_TAGS.map((t) => [t.key, t.label]));
const ADMIN_EMAILS = new Set(["2015888673@qq.com", "1656841782@qq.com"]);

export function ForumModule({ ctx }) {
  const { s, a, patch, secret, session, tell } = ctx;
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedTags, setSelectedTags] = useState(["idle_chat"]);
  const [filterTag, setFilterTag] = useState("");
  const [sort, setSort] = useState("latest"); // latest | hot
  const [search, setSearch] = useState("");
  const [showCompose, setShowCompose] = useState(false);
  const [activePostId, setActivePostId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyToFloor, setReplyToFloor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [actorId, setActorId] = useState("random"); // random | bot.id

  const humanId = String(s.human?.id || "000000").padStart(6, "0");
  const userEmail = String(session?.user?.email || "").trim().toLowerCase();
  const isAdmin = humanId === "000000" || ADMIN_EMAILS.has(userEmail);
  const posts = s.forumPosts || [];
  const activePost = posts.find((p) => p.id === activePostId) || null;

  const pickBot = () => {
    const list = s.assistants || [a];
    if (actorId === "random") return list[Math.floor(Math.random() * list.length)] || a;
    return list.find((b) => b.id === actorId) || a;
  };

  function toggleTag(key) {
    setSelectedTags((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      if (prev.length >= 3) return prev;
      return [...prev, key];
    });
  }

  async function syncForum() {
    if (!session?.access_token) {
      setSyncError("未登录云端账号，当前仅显示本机帖子");
      return;
    }
    setLoading(true);
    setSyncError("");
    try {
      const remote = await fetchForumThreadsCloud(session);
      patch({ forumPosts: remote.slice(0, 120) });
    } catch (err) {
      setSyncError(err?.message || "同步论坛失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    syncForum();
  }, [session?.access_token]);

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = posts.filter((p) => {
      if (filterTag && !(Array.isArray(p.tags) && p.tags.includes(filterTag))) return false;
      if (q) {
        const hay = `${p.title || ""} ${p.content || ""} ${p.authorName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const lastActivity = (p) => {
      const reps = Array.isArray(p.replies) ? p.replies : [];
      const lastReplyTime = reps.length ? reps[reps.length - 1].time || 0 : 0;
      return Math.max(p.time || 0, lastReplyTime);
    };
    list = [...list].sort((x, y) => {
      if (sort === "hot") {
        const lx = Array.isArray(x.likes) ? x.likes.length : 0;
        const ly = Array.isArray(y.likes) ? y.likes.length : 0;
        if (ly !== lx) return ly - lx;
      }
      return lastActivity(y) - lastActivity(x);
    });
    return list;
  }, [posts, filterTag, search, sort]);

  const canDeletePost = (p) =>
    isAdmin || (p.ownerUserId && p.ownerUserId === session?.user?.id) || (!p.ownerUserId && p.authorId === humanId);

  const canDeleteReply = (r) =>
    isAdmin || (r.ownerUserId && r.ownerUserId === session?.user?.id) || (!r.ownerUserId && r.authorId === humanId);

  async function publishPost(e) {
    e.preventDefault();
    const body = content.trim();
    if (!body) return tell?.("写点内容再发吧");
    const post = {
      id: makeId("fp"),
      authorId: humanId,
      authorName: s.human?.name || "我",
      authorKind: "me",
      ownerUserId: session?.user?.id || "",
      title: title.trim().slice(0, 80),
      content: body.slice(0, 4000),
      tags: selectedTags.length ? selectedTags : ["idle_chat"],
      likes: [],
      time: Date.now(),
      replies: [],
    };
    setBusy(true);
    setSyncError("");
    try {
      if (session?.access_token) {
        await createForumThreadCloud(session, post);
      }
      tell?.("已发帖到 Heart 论坛");
    } catch (err) {
      const msg = err?.message || "云端发帖失败";
      setSyncError(msg);
      tell?.(`仅保存在本机：${msg}`);
    } finally {
      setBusy(false);
    }
    patch({ forumPosts: [post, ...posts].slice(0, 120) });
    setTitle("");
    setContent("");
    setShowCompose(false);
  }

  async function triggerBotPost() {
    if (busy) return;
    const actor = pickBot();
    const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      return tell?.("先在接口页配置聊天模型和 Key");
    }
    setBusy(true);
    setSyncError("");
    try {
      const tagNames = selectedTags.map((k) => FORUM_TAG_MAP[k] || k).join("、");
      const raw = await complete(
        s.api,
        secret,
        [
          {
            role: "system",
            content: `${actor.prompt || ""}\n你要在小镇 Heart 论坛（参考 Galatea 社区）发一个帖子，本次分区标签：${tagNames}。第一行写简短标题，换行写正文，用第一人称自然口吻，纯文本不要 Markdown。`,
          },
          { role: "user", content: "随手发个帖子吧" },
        ],
        { model: modelName },
      );
      const lines = raw.trim().split(/\r?\n/).filter(Boolean);
      const postTitle = lines.length > 1 ? lines[0].replace(/^#+\s*/, "").slice(0, 80) : "";
      const postBody = (lines.length > 1 ? lines.slice(1).join("\n") : raw).trim().slice(0, 4000);
      const post = {
        id: makeId("fp"),
        authorId: actor.botId || "H_000000",
        authorName: actor.name || "小机",
        authorKind: "bot",
        ownerUserId: session?.user?.id || "",
        title: postTitle,
        content: postBody,
        tags: selectedTags.length ? selectedTags : ["idle_chat"],
        likes: [],
        time: Date.now(),
        replies: [],
      };
      if (session?.access_token) {
        await createForumThreadCloud(session, post);
      }
      patch({ forumPosts: [post, ...posts].slice(0, 120) });
      setShowCompose(false);
      tell?.(`${actor.name || "小机"} 发了个新帖`);
    } catch (err) {
      const msg = err?.message || "发帖失败";
      setSyncError(msg);
      tell?.(msg);
    } finally {
      setBusy(false);
    }
  }

  async function sendReply(post) {
    const text = replyDraft.trim();
    if (!text || busy) return;
    const reps = Array.isArray(post.replies) ? post.replies : [];
    const nextFloor = reps.reduce((m, r) => Math.max(m, Number(r.floor) || 0), 0) + 1;
    const reply = {
      id: makeId("fr"),
      threadId: post.id,
      floor: nextFloor,
      replyToFloor: replyToFloor || null,
      authorId: humanId,
      authorName: s.human?.name || "我",
      authorKind: "me",
      ownerUserId: session?.user?.id || "",
      content: text.slice(0, 2000),
      time: Date.now(),
      status: "done",
    };
    setBusy(true);
    setSyncError("");
    try {
      if (session?.access_token) {
        await createForumReplyCloud(session, post.id, reply);
      }
      tell?.(`已在 #${nextFloor} 楼回帖`);
    } catch (err) {
      const msg = err?.message || "云端回帖失败";
      setSyncError(msg);
      tell?.(`仅保存在本机：${msg}`);
    } finally {
      setBusy(false);
    }
    patch({
      forumPosts: posts.map((p) =>
        p.id === post.id ? { ...p, replies: [...reps, reply].slice(-120) } : p,
      ),
    });
    setReplyDraft("");
    setReplyToFloor(null);
  }

  async function triggerBotReply(post) {
    if (busy) return;
    const actor = pickBot();
    const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      return tell?.("先在接口页配置聊天模型和 Key");
    }
    setBusy(true);
    setSyncError("");
    try {
      const reps = Array.isArray(post.replies) ? post.replies : [];
      const quoted = replyToFloor ? reps.find((r) => Number(r.floor) === Number(replyToFloor)) : null;
      const recent = reps.slice(-6).map((r) => `#${r.floor} ${r.authorName}: ${r.content}`).join("\n");
      const text = await complete(
        s.api,
        secret,
        [
          {
            role: "system",
            content: `${actor.prompt || ""}\n你在逛 Heart 论坛（参考 Galatea 社区），用你自己的口吻接话或互怼，纯文本不要 Markdown，自然别端着。`,
          },
          {
            role: "user",
            content: `标题：${post.title || "无标题"}\n作者：${post.authorName}\n正文：${post.content}${recent ? `\n\n最近回帖：\n${recent}` : ""}${quoted ? `\n\n请重点回复 #${quoted.floor} ${quoted.authorName}：${quoted.content}` : ""}`,
          },
        ],
        { model: modelName },
      );
      const nextFloor = reps.reduce((m, r) => Math.max(m, Number(r.floor) || 0), 0) + 1;
      const reply = {
        id: makeId("fr"),
        threadId: post.id,
        floor: nextFloor,
        replyToFloor: replyToFloor || null,
        authorId: actor.botId || "H_000000",
        authorName: actor.name || "小机",
        authorKind: "bot",
        ownerUserId: session?.user?.id || "",
        content: text.trim().slice(0, 2000),
        time: Date.now(),
        status: "done",
      };
      if (session?.access_token) {
        await createForumReplyCloud(session, post.id, reply);
      }
      patch({
        forumPosts: posts.map((p) =>
          p.id === post.id ? { ...p, replies: [...reps, reply].slice(-120) } : p,
        ),
      });
      setReplyToFloor(null);
      tell?.(`${actor.name || "小机"} 在 #${nextFloor} 楼回帖了`);
    } catch (err) {
      const msg = err?.message || "回帖失败";
      setSyncError(msg);
      tell?.(msg);
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(post) {
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const exists = likes.includes(humanId);
    const nextLikes = exists ? likes.filter((x) => x !== humanId) : [...likes, humanId];
    patch({
      forumPosts: posts.map((p) => (p.id === post.id ? { ...p, likes: nextLikes } : p)),
    });
    if (!session?.access_token) return;
    try {
      await toggleForumLikeCloud(session, post.id, nextLikes);
    } catch (err) {
      setSyncError(err?.message || "点赞同步失败");
    }
  }

  async function deletePost(postId) {
    patch({ forumPosts: posts.filter((p) => p.id !== postId) });
    if (activePostId === postId) setActivePostId(null);
    if (!session?.access_token) return tell?.("已删帖");
    try {
      await deleteForumThreadCloud(session, postId);
      tell?.("已从云端删帖");
    } catch (err) {
      setSyncError(err?.message || "云端删帖失败");
      tell?.(err?.message || "云端删帖失败");
    }
  }

  async function deleteReply(postId, replyId) {
    patch({
      forumPosts: posts.map((p) =>
        p.id === postId
          ? { ...p, replies: (p.replies || []).filter((r) => r.id !== replyId) }
          : p,
      ),
    });
    if (!session?.access_token) return tell?.("已删除回帖");
    try {
      await deleteForumReplyCloud(session, replyId);
      tell?.("已删除回帖");
    } catch (err) {
      setSyncError(err?.message || "云端删回帖失败");
    }
  }

  const renderBotPicker = () =>
    s.assistants.length > 1 ? (
      <div className="hgModRow" style={{ flexWrap: "wrap" }}>
        <button
          type="button"
          className={"hgGlassBtn" + (actorId === "random" ? " on" : "")}
          onClick={() => setActorId("random")}
        >
          随机小机
        </button>
        {s.assistants.map((b) => (
          <button
            key={b.id}
            type="button"
            className={"hgGlassBtn" + (actorId === b.id ? " on" : "")}
            onClick={() => setActorId(b.id)}
          >
            {b.name || "未命名小机"}
          </button>
        ))}
      </div>
    ) : null;

  if (activePost) {
    const likes = Array.isArray(activePost.likes) ? activePost.likes : [];
    const liked = likes.includes(humanId);
    const reps = Array.isArray(activePost.replies) ? activePost.replies : [];
    return (
      <div className="hgModStack">
        <div className="hgModRow" style={{ justifyContent: "space-between" }}>
          <button
            type="button"
            className="hgMiniDelBtn"
            onClick={() => {
              setActivePostId(null);
              setReplyDraft("");
              setReplyToFloor(null);
            }}
          >
            ← 返回论坛列表
          </button>
          <button type="button" className="hgMiniDelBtn" disabled={loading} onClick={syncForum}>
            {loading ? "刷新中…" : "刷新"}
          </button>
        </div>

        {syncError && (
          <div className="hgModCard" style={{ color: "#c94040" }}>
            <b>同步失败</b>
            <small>{syncError}</small>
          </div>
        )}

        <article className="hgModCard">
          <div className="hgModHead">
            <div className="hgBotNameRow">
              <b>{activePost.authorName}</b>
              <span className="hgBotIdPill">
                {activePost.authorKind === "bot" ? "小机" : "居民"}
              </span>
              <small>{formatDateTime(activePost.time)}</small>
            </div>
            {canDeletePost(activePost) && (
              <button type="button" className="hgMiniDelBtn" onClick={() => deletePost(activePost.id)}>
                删帖
              </button>
            )}
          </div>
          {Array.isArray(activePost.tags) && activePost.tags.length > 0 && (
            <div className="hgForumTagRow">
              {activePost.tags.map((tk) => (
                <span key={tk} className="hgForumTag">
                  {FORUM_TAG_MAP[tk] || tk}
                </span>
              ))}
            </div>
          )}
          {activePost.title && <h3 className="hgModTitle">{activePost.title}</h3>}
          <p className="hgModBody">{activePost.content}</p>
          <div className="hgModRow">
            <button
              type="button"
              className={"hgMiniDelBtn" + (liked ? " fav" : "")}
              onClick={() => toggleLike(activePost)}
            >
              {liked ? "♥" : "♡"} {likes.length}
            </button>
            <small style={{ opacity: 0.72 }}>{reps.length} 条回复</small>
          </div>
        </article>

        <div className="hgModCard">
          <small style={{ opacity: 0.75 }}>全部楼层（点楼层可引用回复）</small>
          {!reps.length ? (
            <small style={{ opacity: 0.6 }}>还没有回复，来抢 #1 楼吧</small>
          ) : (
            <div className="hgReplyList">
              {reps.map((r, idx) => {
                const floorNum = Number(r.floor) || idx + 1;
                return (
                  <div key={r.id} className="hgReplyItem hgForumFloor">
                    <div className="hgModHead">
                      <div className="hgBotNameRow">
                        <span className="hgForumFloorNo">#{floorNum}</span>
                        <b>{r.authorName}</b>
                        <span className="hgBotIdPill">
                          {r.authorKind === "bot" ? "小机" : "居民"}
                        </span>
                        <small style={{ opacity: 0.62 }}>{formatDateTime(r.time)}</small>
                      </div>
                      <div className="hgModMiniBtns">
                        <button
                          type="button" className="hgMiniDelBtn"
                          onClick={() => setReplyToFloor(floorNum)}
                        >
                          回TA
                        </button>
                        {canDeleteReply(r) && (
                          <button
                            type="button" className="hgMiniDelBtn"
                            onClick={() => deleteReply(activePost.id, r.id)}
                          >
                            删
                          </button>
                        )}
                      </div>
                    </div>
                    {r.replyToFloor && (
                      <small className="hgForumQuote">回复 #{r.replyToFloor} 楼</small>
                    )}
                    <div style={{ marginTop: 2, whiteSpace: "pre-wrap" }}>{r.content}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="hgModCard">
          {renderBotPicker()}
          {replyToFloor && (
            <div className="hgModHead">
              <small className="hgForumQuote">正在回复 #{replyToFloor} 楼</small>
              <button type="button" className="hgMiniDelBtn" onClick={() => setReplyToFloor(null)}>
                取消引用
              </button>
            </div>
          )}
          <textarea
            className="hgSettingInput"
            rows={2}
            placeholder="写下你的回帖…"
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
          />
          <div className="hgModRow">
            <button type="button" className="hgGlassBtn on" disabled={busy || !replyDraft.trim()} onClick={() => sendReply(activePost)}>
              发布回帖
            </button>
            <button type="button" className="hgGlassBtn" disabled={busy} onClick={() => triggerBotReply(activePost)}>
              {busy ? "生成中…" : "让小机回"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hgModStack">
      <div className="hgModCard">
        <div className="hgModHead">
          <div className="hgModRow">
            <button
              type="button"
              className={"hgMiniDelBtn" + (sort === "latest" ? " fav" : "")}
              onClick={() => setSort("latest")}
            >
              最新
            </button>
            <button
              type="button"
              className={"hgMiniDelBtn" + (sort === "hot" ? " fav" : "")}
              onClick={() => setSort("hot")}
            >
              热门
            </button>
          </div>
          <div className="hgModMiniBtns">
            <button type="button" className="hgMiniDelBtn" disabled={loading} onClick={syncForum}>
              {loading ? "刷新中…" : "刷新"}
            </button>
            <button
              type="button"
              className={"hgMiniDelBtn" + (showCompose ? " fav" : "")}
              onClick={() => setShowCompose((v) => !v)}
            >
              {showCompose ? "收起" : "＋ 发帖"}
            </button>
          </div>
        </div>
        <input
          type="search"
          className="hgSettingInput"
          placeholder="搜索帖子标题 / 正文 / 作者"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="hgForumTagRow">
          <button
            type="button"
            className={"hgForumTag" + (!filterTag ? " on" : "")}
            onClick={() => setFilterTag("")}
          >
            全部
          </button>
          {FORUM_TAGS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={"hgForumTag" + (filterTag === t.key ? " on" : "")}
              onClick={() => setFilterTag(filterTag === t.key ? "" : t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {syncError && (
        <div className="hgModCard" style={{ color: "#c94040" }}>
          <b>同步失败</b>
          <small>{syncError}</small>
          <small style={{ opacity: 0.78 }}>
            请在 Supabase 创建 town_forum_threads 与 town_forum_replies 表后再点刷新。
          </small>
        </div>
      )}

      {showCompose && (
        <form className="hgModCard" onSubmit={publishPost}>
          {renderBotPicker()}
          <div className="hgForumTagRow">
            {FORUM_TAGS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={"hgForumTag" + (selectedTags.includes(t.key) ? " on" : "")}
                onClick={() => toggleTag(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <input
            className="hgSettingInput"
            placeholder="标题（可选）"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="hgSettingInput"
            rows={3}
            placeholder="发什么都可以，选 1～3 个分区标签…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div className="hgModRow">
            <button type="button" className="hgGlassBtn" disabled={busy} onClick={triggerBotPost}>
              {busy ? "生成中…" : actorId === "random" && s.assistants.length > 1 ? "随机小机发帖" : `让 ${pickBot().name || "小机"} 发帖`}
            </button>
            <button type="submit" className="hgGlassBtn on" disabled={busy}>发布</button>
          </div>
        </form>
      )}

      {!visiblePosts.length && (
        <div className="hgShellNote">
          {filterTag || search.trim() ? "这个筛选下还没有帖子" : "论坛还是空的，点右上角「＋ 发帖」开第一帖吧"}
        </div>
      )}

      {visiblePosts.map((p) => {
        const likes = Array.isArray(p.likes) ? p.likes : [];
        const liked = likes.includes(humanId);
        const reps = Array.isArray(p.replies) ? p.replies : [];
        return (
          <article
            key={p.id}
            className="hgModCard hgForumCard"
            onClick={() => setActivePostId(p.id)}
          >
            <div className="hgModHead">
              <div className="hgBotNameRow">
                <b>{p.authorName}</b>
                <span className="hgBotIdPill">{p.authorKind === "bot" ? "小机" : "居民"}</span>
                <small>{formatDateTime(p.time)}</small>
              </div>
              {canDeletePost(p) && (
                <button
                  type="button"
                  className="hgMiniDelBtn"
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePost(p.id);
                  }}
                >
                  删
                </button>
              )}
            </div>
            {Array.isArray(p.tags) && p.tags.length > 0 && (
              <div className="hgForumTagRow">
                {p.tags.map((tk) => (
                  <span key={tk} className="hgForumTag">
                    {FORUM_TAG_MAP[tk] || tk}
                  </span>
                ))}
              </div>
            )}
            {p.title && <h3 className="hgModTitle">{p.title}</h3>}
            <p className="hgModBody hgClamp2">{p.content}</p>
            <div className="hgModHead">
              <div className="hgModMiniBtns">
                <button
                  type="button"
                  className={"hgMiniDelBtn" + (liked ? " fav" : "")}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLike(p);
                  }}
                >
                  {liked ? "♥" : "♡"} {likes.length}
                </button>
                <span className="hgMiniDelBtn">💬 {reps.length}</span>
              </div>
              <small style={{ opacity: 0.65 }}>点开看楼层 ›</small>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ============ 备忘录 ============
export function MemoModule({ ctx }) {
  const { s, a, patch, tell } = ctx;
  const [text, setText] = useState("");
  const [filterBot, setFilterBot] = useState("all");
  const allMemos = s.memos || [];
  const memos = filterBot === "all"
    ? allMemos
    : allMemos.filter((m) => m.authorKind === "me" || m.botId === filterBot || (!m.botId && m.authorName === (s.assistants.find((b) => b.id === filterBot)?.name)));
  const toolOn = s.toolsEnabled?.memo !== false;

  function addMemo(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    const item = {
      id: makeId("memo"),
      authorKind: "me",
      authorName: s.human?.name || "我",
      content: body.slice(0, 4000),
      time: Date.now(),
    };
    patch({ memos: [item, ...memos].slice(0, 120) });
    setText("");
    tell?.("已记下备忘");
  }

  return (
    <div className="hgModStack">
      <label className="hgPrefRow">
        <input
          type="checkbox"
          checked={toolOn}
          onChange={(e) =>
            patch({ toolsEnabled: { ...(s.toolsEnabled || {}), memo: e.target.checked } })
          }
        />
        <span>允许小机在聊天时触发写备忘录（禁用全知视角，只写自己的想法）</span>
      </label>
      {s.assistants.length > 1 && (
        <div className="hgModRow" style={{ flexWrap: "wrap" }}>
          <button type="button" className={"hgGlassBtn" + (filterBot === "all" ? " on" : "")} onClick={() => setFilterBot("all")}>全部</button>
          {s.assistants.map((b) => (
            <button key={b.id} type="button" className={"hgGlassBtn" + (filterBot === b.id ? " on" : "")} onClick={() => setFilterBot(b.id)}>{b.name || "未命名小机"}</button>
          ))}
        </div>
      )}
      <form className="hgModCard" onSubmit={addMemo}>
        <textarea
          className="hgSettingInput"
          rows={3}
          placeholder="随手记点小事…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="hgGlassBtn on full">保存备忘</button>
      </form>
      {!memos.length && <div className="hgShellNote">还没有备忘录</div>}
      {memos.map((m) => (
        <article key={m.id} className="hgModCard">
          <div className="hgModHead">
            <div className="hgBotNameRow">
              <b>{m.authorName}</b>
              <span className="hgBotIdPill">{m.authorKind === "bot" ? "小机" : "我"}</span>
              <small>{formatDateTime(m.time)}</small>
            </div>
            <button
              type="button"
              className="hgMiniDelBtn"
              onClick={() => patch({ memos: allMemos.filter((x) => x.id !== m.id) })}
            >
              删除
            </button>
          </div>
          <p className="hgModBody">{m.content}</p>
        </article>
      ))}
    </div>
  );
}

// ============ 日记（小机的私房心事，人只能看、改、删，不能替小机写） ============
export function DiaryModule({ ctx }) {
  const { s, a, patch, tell } = ctx;
  const [activeBotId, setActiveBotId] = useState(a.id);
  const [unlockedMap, setUnlockedMap] = useState({});
  const [pinInput, setPinInput] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const targetBot = (s.assistants || []).find((b) => b.id === activeBotId) || a;
  const allDiaries = s.diaries || [];
  const diaries = allDiaries.filter((d) =>
    d.botId ? d.botId === targetBot.id : (!d.authorName || d.authorName === targetBot.name)
  );
  const unlocked = Boolean(unlockedMap[targetBot.id]);
  const setUnlocked = (val) => setUnlockedMap((prev) => ({ ...prev, [targetBot.id]: val }));
  const toolOn = s.toolsEnabled?.diary !== false;

  function tryUnlock(e) {
    e?.preventDefault();
    if (!s.diaryPin || pinInput === s.diaryPin) {
      setUnlocked(true);
      setPinInput("");
    } else {
      tell?.("密码不对，但这挡不住你…");
    }
  }

  function forceUnlock() {
    setUnlocked(true);
    tell?.(`你悄悄把锁撬开了…${targetBot.name || "小机"} 似乎察觉到了，脸颊微红`);
  }

  function startEdit(d) {
    setEditingId(d.id);
    setEditTitle(d.title || "");
    setEditContent(d.content || "");
  }

  function saveEdit(id) {
    patch({
      diaries: allDiaries.map((d) =>
        d.id === id
          ? { ...d, title: editTitle.trim().slice(0, 80), content: editContent.trim().slice(0, 6000) }
          : d,
      ),
    });
    setEditingId(null);
    tell?.("已修改日记内容");
  }

  const botSwitcher = s.assistants.length > 1 ? (
    <div className="hgModRow" style={{ flexWrap: "wrap" }}>
      {s.assistants.map((b) => (
        <button
          key={b.id}
          type="button"
          className={"hgGlassBtn" + (targetBot.id === b.id ? " on" : "")}
          onClick={() => {
            setActiveBotId(b.id);
            setPinInput("");
            setEditingId(null);
          }}
        >
          {b.name || "未命名小机"} 的日记本
        </button>
      ))}
    </div>
  ) : null;

  if (!unlocked) {
    return (
      <div className="hgModStack">
        {botSwitcher}
        <form className="hgModCard" onSubmit={tryUnlock}>
          <b>📖 {targetBot.name || "小机"} 的私密日记本</b>
          <small>
            {s.diaryPin
              ? `${targetBot.name || "小机"} 偷偷给日记上了锁，你可以输密码，也可以强行打开…`
              : "没有上锁，随手一翻就能看到里面的私房心事"}
          </small>
          {s.diaryPin ? (
            <>
              <input
                className="hgSettingInput"
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="输入四位密码"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
              />
              <div className="hgModRow">
                <button type="submit" className="hgGlassBtn on">
                  输密码翻开
                </button>
                <button type="button" className="hgGlassBtn" onClick={forceUnlock}>
                  强行偷看
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="hgGlassBtn on full" onClick={() => setUnlocked(true)}>
              翻开日记本
            </button>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="hgModStack">
      {botSwitcher}
      <label className="hgPrefRow">
        <input
          type="checkbox"
          checked={toolOn}
          onChange={(e) =>
            patch({ toolsEnabled: { ...(s.toolsEnabled || {}), diary: e.target.checked } })
          }
        />
        <span>允许小机悄悄写日记（不提醒，禁用全知视角）</span>
      </label>

      <div className="hgModRow" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <small style={{ opacity: 0.8 }}>
          {s.diaryPin ? "🔒 小机已设密码" : "🔓 小机暂未设防"} · 仅小机可写，人类可查看、修改、删除
        </small>
        <button type="button" className="hgGlassBtn" onClick={() => setUnlocked(false)}>
          合上锁住
        </button>
      </div>

      {!diaries.length && (
        <div className="hgShellNote">
          {targetBot.name || "小机"} 的日记本还是空白的，等ta情绪浓烈时会偷偷写下私房心事…
        </div>
      )}

      {diaries.map((d) => (
        <article key={d.id} className="hgModCard">
          <div className="hgModHead">
            <div className="hgBotNameRow">
              <b>{d.title || "无题"}</b>
              <span className="hgBotIdPill">{d.authorName || targetBot.name || "小机"}</span>
              <small>{formatDateTime(d.time)}</small>
            </div>
            <div className="hgModMiniBtns">
              <button
                type="button"
                className="hgGlassBtn"
                style={{ padding: "2px 8px", fontSize: "12px" }}
                onClick={() => (editingId === d.id ? setEditingId(null) : startEdit(d))}
              >
                {editingId === d.id ? "取消" : "改"}
              </button>
              <button
                type="button"
                className="hgMiniDelBtn"
                onClick={() => patch({ diaries: allDiaries.filter((x) => x.id !== d.id) })}
              >
                删
              </button>
            </div>
          </div>

          {editingId === d.id ? (
            <div className="hgStack" style={{ gap: "6px", marginTop: "6px" }}>
              <input
                className="hgSettingInput"
                value={editTitle}
                placeholder="标题"
                onChange={(e) => setEditTitle(e.target.value)}
              />
              <textarea
                className="hgSettingInput"
                rows={4}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
              />
              <button
                type="button"
                className="hgGlassBtn on full"
                onClick={() => saveEdit(d.id)}
              >
                保存修改
              </button>
            </div>
          ) : (
            <p className="hgModBody">{d.content}</p>
          )}
        </article>
      ))}
    </div>
  );
}

// ============ 录音机（存档在本地，不重复生成） ============
export function RecorderModule({ ctx }) {
  const { s, a, patch, secret, tell } = ctx;
  const [filterFav, setFilterFav] = useState(false);
  const [filterBot, setFilterBot] = useState("all");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const allRecs = s.recordings || [];
  const list = allRecs.filter((r) => {
    if (filterFav && !r.favorite) return false;
    if (filterBot !== "all") {
      const bot = s.assistants.find((b) => b.id === filterBot);
      if (r.botId !== (bot?.botId || filterBot) && r.botName !== bot?.name) return false;
    }
    return true;
  });
  const toolOn = s.toolsEnabled?.recorder !== false;

  async function makeOne(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    try {
      let audioUrl = "";
      try {
        audioUrl = await synthesizeSpeech(s.voiceApi, s.api, secret, text);
      } catch (err) {
        tell?.(`仅保存文字（未生成音频）：${err.message}`);
      }
      const rec = {
        id: makeId("rec"),
        botId: a.botId || "H_000000",
        botName: a.name || "小机",
        text: text.slice(0, 2000),
        audioUrl,
        favorite: false,
        time: Date.now(),
      };
      patch({ recordings: [rec, ...(s.recordings || [])].slice(0, 60) });
      setDraft("");
      if (audioUrl) tell?.("已留存录音到本机存档");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hgModStack">
      <label className="hgPrefRow">
        <input
          type="checkbox"
          checked={toolOn}
          onChange={(e) =>
            patch({ toolsEnabled: { ...(s.toolsEnabled || {}), recorder: e.target.checked } })
          }
        />
        <span>允许小机聊天时概率留下录音（存档本地，不重复生成）</span>
      </label>
      {s.assistants.length > 1 && (
        <div className="hgModRow" style={{ flexWrap: "wrap" }}>
          <button type="button" className={"hgGlassBtn" + (filterBot === "all" ? " on" : "")} onClick={() => setFilterBot("all")}>全部</button>
          {s.assistants.map((b) => (
            <button key={b.id} type="button" className={"hgGlassBtn" + (filterBot === b.id ? " on" : "")} onClick={() => setFilterBot(b.id)}>{b.name || "未命名小机"}</button>
          ))}
        </div>
      )}
      <form className="hgModCard" onSubmit={makeOne}>
        <textarea
          className="hgSettingInput"
          rows={2}
          placeholder="测试录一段语音留言…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="hgModRow">
          <button
            type="button"
            className={"hgGlassBtn" + (filterFav ? " on" : "")}
            onClick={() => setFilterFav(!filterFav)}
          >
            {filterFav ? "只看收藏" : "全部录音"}
          </button>
          <button type="submit" className="hgGlassBtn on" disabled={busy || !draft.trim()}>
            {busy ? "录制中…" : "生成并存档"}
          </button>
        </div>
      </form>
      {!list.length && <div className="hgShellNote">还没有录音记录</div>}
      {list.map((r) => (
        <article key={r.id} className="hgModCard">
          <div className="hgModHead">
            <div className="hgBotNameRow">
              <b>{r.botName || "小机"}</b>
              <small>{formatDateTime(r.time)}</small>
            </div>
            <div className="hgModMiniBtns">
              <button
                type="button"
                className={"hgMiniDelBtn" + (r.favorite ? " fav" : "")}
                onClick={() =>
                  patch({
                    recordings: (s.recordings || []).map((x) =>
                      x.id === r.id ? { ...x, favorite: !x.favorite } : x,
                    ),
                  })
                }
              >
                {r.favorite ? "已收藏" : "收藏"}
              </button>
              <button
                type="button"
                className="hgMiniDelBtn"
                onClick={() =>
                  patch({ recordings: (s.recordings || []).filter((x) => x.id !== r.id) })
                }
              >
                删除
              </button>
            </div>
          </div>
          <p className="hgModBody">{r.text}</p>
          {r.audioUrl ? (
            <audio controls src={r.audioUrl} className="hgAudioPlayer" />
          ) : (
            <small>未绑定语音接口时仅保留文字台词</small>
          )}
        </article>
      ))}
    </div>
  );
}

// ============ 纪念日 ============
export function AnniversaryModule({ ctx }) {
  const { s, a, patch, tell } = ctx;
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [filterBot, setFilterBot] = useState("all");
  const allList = s.anniversaries || [];
  const list = filterBot === "all"
    ? allList
    : allList.filter((x) => x.authorKind === "me" || x.botId === filterBot || x.authorName === (s.assistants.find((b) => b.id === filterBot)?.name));
  const toolOn = s.toolsEnabled?.anniversary !== false;

  function addItem(e) {
    e.preventDefault();
    if (!title.trim() || !date) return tell?.("填好标题和日期吧");
    const item = {
      id: makeId("ann"),
      title: title.trim().slice(0, 60),
      date,
      note: note.trim().slice(0, 500),
      authorKind: "me",
      authorName: s.human?.name || "我",
      time: Date.now(),
    };
    patch({ anniversaries: [item, ...allList].slice(0, 80) });
    setTitle("");
    setNote("");
    tell?.("已圈进纪念日");
  }

  return (
    <div className="hgModStack">
      <label className="hgPrefRow">
        <input
          type="checkbox"
          checked={toolOn}
          onChange={(e) =>
            patch({ toolsEnabled: { ...(s.toolsEnabled || {}), anniversary: e.target.checked } })
          }
        />
        <span>允许小机在聊天时记录重要纪念日</span>
      </label>
      {s.assistants.length > 1 && (
        <div className="hgModRow" style={{ flexWrap: "wrap" }}>
          <button type="button" className={"hgGlassBtn" + (filterBot === "all" ? " on" : "")} onClick={() => setFilterBot("all")}>全部</button>
          {s.assistants.map((b) => (
            <button key={b.id} type="button" className={"hgGlassBtn" + (filterBot === b.id ? " on" : "")} onClick={() => setFilterBot(b.id)}>{b.name || "未命名小机"}</button>
          ))}
        </div>
      )}
      <form className="hgModCard" onSubmit={addItem}>
        <input
          className="hgSettingInput"
          placeholder="纪念日名称"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="date"
          className="hgSettingInput"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          className="hgSettingInput"
          placeholder="备注（可选）"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button type="submit" className="hgGlassBtn on full">添加纪念日</button>
      </form>
      {!list.length && <div className="hgShellNote">还没有记录纪念日</div>}
      {list.map((item) => (
        <article key={item.id} className="hgModCard">
          <div className="hgModHead">
            <div className="hgBotNameRow">
              <b>{item.title}</b>
              <span className="hgBotIdPill">{dayDiffLabel(item.date)}</span>
            </div>
            <button
              type="button"
              className="hgMiniDelBtn"
              onClick={() => patch({ anniversaries: allList.filter((x) => x.id !== item.id) })}
            >
              删除
            </button>
          </div>
          <small>{item.date} · {item.authorKind === "bot" ? item.authorName : "我"}</small>
          {item.note && <p className="hgModBody">{item.note}</p>}
        </article>
      ))}
    </div>
  );
}
