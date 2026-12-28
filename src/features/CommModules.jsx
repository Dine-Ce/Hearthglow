import React, { useEffect, useRef, useState } from "react";
import { I } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
import { complete, synthesizeSpeech, makeId } from "../state.js";
import {
  submitWishCloud,
  fetchWishesCloud,
  replyWishCloud,
  updateWishStatusCloud,
  deleteWishCloud,
  fetchSystemMailsCloud,
} from "../supabase.js";

function formatDateTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatDuration(sec) {
  const n = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// ============ 信箱（系统信件 / 小机来信 / 邻居来信） ============
export function MailboxModule({ ctx }) {
  const { s, a, patch, secret, session, tell } = ctx;
  const [tab, setTab] = useState("system"); // system | bot | neighbor
  const [actorId, setActorId] = useState("random"); // random | bot.id
  const [activeMailId, setActiveMailId] = useState(null);
  const [composing, setComposing] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const pickBot = () => {
    const list = s.assistants || [a];
    if (actorId === "random") return list[Math.floor(Math.random() * list.length)] || a;
    return list.find((b) => b.id === actorId) || a;
  };

  const mails = s.mails || [];
  const filtered = mails.filter((m) => m.category === tab);
  const activeMail = mails.find((m) => m.id === activeMailId) || null;
  const humanId = String(s.human?.id || "000000").padStart(6, "0");
  const isAdmin = humanId === "000000";
  const mailToolOn = s.toolsEnabled?.mail !== false;

  useEffect(() => {
    let alive = true;
    async function syncSystemMails() {
      if (!session?.access_token) return;
      try {
        const remote = await fetchSystemMailsCloud(session, humanId);
        if (!alive || !remote?.length) return;
        const existingIds = new Set((s.mails || []).map((m) => m.id));
        const incoming = remote.filter((m) => !existingIds.has(m.id));
        if (incoming.length) {
          patch({ mails: [...incoming, ...(s.mails || [])].slice(0, 120) });
        }
      } catch {
        // offline ignore
      }
    }
    syncSystemMails();
    return () => {
      alive = false;
    };
  }, [session?.access_token, humanId]);

  function openMail(m) {
    setActiveMailId(m.id);
    setReplyText("");
    if (!m.read) {
      patch({
        mails: mails.map((x) => (x.id === m.id ? { ...x, read: true } : x)),
      });
    }
  }

  function deleteMail(id) {
    patch({ mails: mails.filter((x) => x.id !== id) });
    if (activeMailId === id) setActiveMailId(null);
    tell?.("已删除信件");
  }

  async function triggerBotLetter(reason = "随手想给你写封信") {
    if (busy) return;
    const actor = pickBot();
    const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      return tell?.("先配置聊天模型和 API Key 才能让小机写信");
    }
    setBusy(true);
    try {
      const raw = await complete(
        s.api,
        secret,
        [
          {
            role: "system",
            content: `${actor.prompt || ""}\n你要给 ${s.human?.name || "对方"} 写一封放在小镇信箱里的信。第一行写简短主题，空一行写正文，用你平时说话的口吻，不要端着。`,
          },
          { role: "user", content: reason },
        ],
        { model: modelName },
      );
      const lines = raw.trim().split(/\r?\n/).filter(Boolean);
      const mailSubject = lines.length > 1 ? lines[0].replace(/^(主题[:：]?|#+)/, "").trim().slice(0, 60) : `${actor.name || "小机"}的来信`;
      const mailBody = (lines.length > 1 ? lines.slice(1).join("\n") : raw).trim().slice(0, 5000);
      const item = {
        id: makeId("mail"),
        category: "bot",
        fromId: actor.botId || "H_000000",
        fromName: actor.name || "小机",
        toId: humanId,
        toName: s.human?.name || "我",
        subject: mailSubject,
        content: mailBody,
        time: Date.now(),
        read: false,
        replies: [],
      };
      patch({ mails: [item, ...mails].slice(0, 120) });
      setTab("bot");
      tell?.(`收到 ${actor.name || "小机"} 的一封新信`);
    } catch (err) {
      tell?.(err.message || "写信失败");
    } finally {
      setBusy(false);
    }
  }

  async function handleComposeSubmit(e) {
    e.preventDefault();
    const cleanBody = body.trim();
    if (!cleanBody || busy) return;
    const actor = pickBot();
    const cleanSubject = subject.trim() || `写给 ${actor.name || "小机"} 的信`;
    const targetName = actor.name || "小机";
    const newMail = {
      id: makeId("mail"),
      category: "bot",
      fromId: humanId,
      fromName: s.human?.name || "我",
      toId: actor.botId || "H_000000",
      toName: targetName,
      subject: cleanSubject.slice(0, 80),
      content: cleanBody.slice(0, 6000),
      time: Date.now(),
      read: true,
      replies: [],
    };
    const nextMails = [newMail, ...mails].slice(0, 120);
    patch({ mails: nextMails });
    setComposing(false);
    setSubject("");
    setBody("");
    setTab("bot");
    setActiveMailId(newMail.id);
    tell?.(`信件已寄给 ${targetName}`);

    // 写给小机且配置了 API 时，自动生成小机回信
    const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
    if (s.api?.url && modelName && secret?.trim()) {
      setBusy(true);
      try {
        const reply = await complete(
          s.api,
          secret,
          [
            {
              role: "system",
              content: `${actor.prompt || ""}\n你刚在信箱里收到 ${s.human?.name || "对方"} 寄来的信，用你平时说话的口吻写一封回信。`,
            },
            {
              role: "user",
              content: `主题：${newMail.subject}\n正文：${newMail.content}`,
            },
          ],
          { model: modelName },
        );
        const botReply = {
          id: makeId("mr"),
          fromKind: "bot",
          fromName: targetName,
          content: reply.trim().slice(0, 3000),
          time: Date.now(),
        };
        patch({
          mails: nextMails.map((m) =>
            m.id === newMail.id ? { ...m, replies: [...m.replies, botReply] } : m,
          ),
        });
        tell?.(`${targetName} 给你回信了`);
      } catch {
        // ignore auto-reply error
      } finally {
        setBusy(false);
      }
    }
  }

  async function handleSendReply(e) {
    e.preventDefault();
    if (!activeMail || busy) return;
    const text = replyText.trim();
    if (!text) return;
    const myReply = {
      id: makeId("mr"),
      fromKind: isAdmin && activeMail.category === "system" ? "admin" : "me",
      fromName: isAdmin && activeMail.category === "system" ? "管理员" : (s.human?.name || "我"),
      content: text.slice(0, 3000),
      time: Date.now(),
    };
    const updatedList = mails.map((m) =>
      m.id === activeMail.id
        ? { ...m, replies: [...(m.replies || []), myReply].slice(0, 40) }
        : m,
    );
    patch({ mails: updatedList });
    setReplyText("");
    tell?.("已回信");

    if (activeMail.category === "bot") {
      const list = s.assistants || [a];
      const actor = list.find((b) => (b.botId && (b.botId === activeMail.fromId || b.botId === activeMail.toId)) || b.name === activeMail.fromName || b.name === activeMail.toName) || pickBot();
      const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
      if (s.api?.url && modelName && secret?.trim()) {
        setBusy(true);
        try {
          const threadCtx = [
            `主题：${activeMail.subject}`,
            `原信（${activeMail.fromName}）：${activeMail.content}`,
            ...[...(activeMail.replies || []), myReply].map((r) => `${r.fromName}：${r.content}`),
          ].join("\n");
          const reply = await complete(
            s.api,
            secret,
            [
              {
                role: "system",
                content: `${actor.prompt || ""}\n你在信箱里看到对方的回信，自然地接着回一封短信。`,
              },
              { role: "user", content: threadCtx },
            ],
            { model: modelName },
          );
          const botReply = {
            id: makeId("mr"),
            fromKind: "bot",
            fromName: actor.name || "小机",
            content: reply.trim().slice(0, 3000),
            time: Date.now(),
          };
          patch({
            mails: updatedList.map((m) =>
              m.id === activeMail.id
                ? { ...m, replies: [...(m.replies || []), botReply].slice(0, 40) }
                : m,
            ),
          });
          tell?.(`${actor.name || "小机"} 又回了一封信`);
        } catch {
          // ignore
        } finally {
          setBusy(false);
        }
      }
    }
  }

  const unreadCount = (cat) => mails.filter((m) => m.category === cat && !m.read).length;

  return (
    <div className="hgModStack">
      <div className="hgShellTabs">
        {[
          ["system", "系统信件"],
          ["bot", "小机来信"],
          ["neighbor", "邻居来信"],
        ].map(([k, label]) => {
          const n = unreadCount(k);
          return (
            <button
              key={k}
              type="button"
              className={"hgGlassBtn" + (tab === k ? " on" : "")}
              onClick={() => {
                setTab(k);
                setActiveMailId(null);
                setComposing(false);
              }}
            >
              {label}{n > 0 ? ` (${n})` : ""}
            </button>
          );
        })}
      </div>

      {tab === "bot" && (
        <>
          <label className="hgPrefRow">
            <input
              type="checkbox"
              checked={mailToolOn}
              onChange={(e) =>
                patch({ toolsEnabled: { ...(s.toolsEnabled || {}), mail: e.target.checked } })
              }
            />
            <span>允许聊天中或离开太久时概率触发小机写信</span>
          </label>
          {s.assistants.length > 1 && (
            <div className="hgModRow" style={{ flexWrap: "wrap" }}>
              <button type="button" className={"hgGlassBtn" + (actorId === "random" ? " on" : "")} onClick={() => setActorId("random")}>随机小机</button>
              {s.assistants.map((b) => (
                <button key={b.id} type="button" className={"hgGlassBtn" + (actorId === b.id ? " on" : "")} onClick={() => setActorId(b.id)}>{b.name || "未命名小机"}</button>
              ))}
            </div>
          )}
        </>
      )}

      <div className="hgModRow">
        <button
          type="button"
          className={"hgGlassBtn" + (composing ? " on" : "")}
          onClick={() => {
            setComposing(!composing);
            setActiveMailId(null);
          }}
        >
          {composing ? "取消写信" : "✎ 写一封信"}
        </button>
        {tab === "bot" && (
          <button
            type="button"
            className="hgGlassBtn"
            disabled={busy}
            onClick={() => triggerBotLetter("想起你了，随手写封信塞进信箱")}
          >
            {busy ? "写信中…" : actorId === "random" && s.assistants.length > 1 ? "随机小机写封信" : `让 ${pickBot().name || "小机"} 写封信`}
          </button>
        )}
      </div>

      {composing && (
        <form className="hgModCard" onSubmit={handleComposeSubmit}>
          <small style={{ opacity: 0.78 }}>收件人：{actorId === "random" && s.assistants.length > 1 ? "随机小机（或上方先选一位）" : (pickBot().name || "小机")}</small>
          <input
            className="hgSettingInput"
            placeholder="信件主题（可选）"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <textarea
            className="hgSettingInput"
            rows={4}
            placeholder="写点想说的话…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button type="submit" className="hgGlassBtn on full" disabled={busy || !body.trim()}>
            {busy ? "寄送中…" : "投递信件"}
          </button>
        </form>
      )}

      {activeMail ? (
        <article className="hgModCard">
          <div className="hgModHead">
            <button
              type="button"
              className="hgMiniDelBtn"
              onClick={() => setActiveMailId(null)}
            >
              ← 返回列表
            </button>
            <button
              type="button"
              className="hgMiniDelBtn"
              style={{ color: "#d94b4b", borderColor: "#e58282" }}
              onClick={() => deleteMail(activeMail.id)}
            >
              删除信件
            </button>
          </div>
          <h3 className="hgModTitle">{activeMail.subject}</h3>
          <small style={{ opacity: 0.75 }}>
            来自：{activeMail.fromName}
            {activeMail.toName ? ` → ${activeMail.toName}` : ""}
            {" · "}
            {formatDateTime(activeMail.time)}
          </small>
          <p className="hgModBody">{activeMail.content}</p>

          {(activeMail.replies || []).length > 0 && (
            <div className="hgReplyList">
              {activeMail.replies.map((r) => (
                <div key={r.id} className="hgReplyItem">
                  <b>{r.fromName}</b>
                  <small style={{ opacity: 0.65, marginLeft: 6 }}>{formatDateTime(r.time)}</small>
                  <div style={{ marginTop: 2, whiteSpace: "pre-wrap" }}>{r.content}</div>
                </div>
              ))}
            </div>
          )}

          <form className="hgModRow" onSubmit={handleSendReply}>
            <input
              className="hgSettingInput"
              placeholder="写一封回信…"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <button type="submit" className="hgGlassBtn on" disabled={busy || !replyText.trim()}>
              {busy ? "…" : "回信"}
            </button>
          </form>
        </article>
      ) : (
        <>
          {!filtered.length && (
            <div className="hgShellNote">
              {tab === "system"
                ? "暂时没有系统信件，管理员的许愿回复会投递到这里"
                : tab === "bot"
                  ? "还没有小机来信，聊聊或过会儿再来看看"
                  : "还没有邻居来信"}
            </div>
          )}
          {filtered.map((m) => (
            <article
              key={m.id}
              className="hgModCard"
              style={{ cursor: "pointer" }}
              onClick={() => openMail(m)}
            >
              <div className="hgModHead">
                <div className="hgBotNameRow">
                  <b>
                    {!m.read && <span className="hgUnreadDot" />}
                    {m.subject}
                  </b>
                </div>
                <button
                  type="button"
                  className="hgMiniDelBtn"
                  style={{ color: "#d94b4b", borderColor: "#e58282" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMail(m.id);
                  }}
                >
                  删除
                </button>
              </div>
              <small style={{ opacity: 0.75 }}>
                {m.fromName} · {formatDateTime(m.time)}
                {m.replies?.length ? ` · ${m.replies.length} 封往来` : ""}
              </small>
              <p className="hgModBody hgClamp2">{m.content}</p>
            </article>
          ))}
        </>
      )}
    </div>
  );
}

// ============ 许愿板（01及之后提交，管理员 000000 卡片收件箱并回复至系统信件） ============
export function WishModule({ ctx }) {
  const { s, patch, session, tell } = ctx;
  const humanId = String(s.human?.id || "000000").padStart(6, "0");
  const isAdmin = humanId === "000000";
  const [category, setCategory] = useState("功能");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [activeWishId, setActiveWishId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [showResolved, setShowResolved] = useState(false);

  const wishes = s.wishes || [];
  const activeWish = wishes.find((w) => w.id === activeWishId) || null;
  const pendingWishes = wishes.filter((w) => w.status !== "resolved");
  const resolvedWishes = wishes.filter((w) => w.status === "resolved");

  async function handleToggleResolved(wish) {
    const nextStatus = wish.status === "resolved" ? "pending" : "resolved";
    setBusy(true);
    setSyncError("");
    try {
      await updateWishStatusCloud(session, wish.id, nextStatus);
    } catch (err) {
      setSyncError(err?.message || "更新状态失败");
    }
    patch({
      wishes: wishes.map((w) => (w.id === wish.id ? { ...w, status: nextStatus } : w)),
    });
    if (nextStatus === "resolved" && activeWishId === wish.id) {
      setActiveWishId(null);
      setReplyDraft("");
    }
    setBusy(false);
    tell?.(nextStatus === "resolved" ? "已标记为已解决并折叠" : "已恢复到待处理");
  }

  async function handleDeleteWish(wishId) {
    setBusy(true);
    setSyncError("");
    try {
      await deleteWishCloud(session, wishId);
    } catch (err) {
      setSyncError(err?.message || "删除许愿失败");
    }
    patch({ wishes: wishes.filter((w) => w.id !== wishId) });
    if (activeWishId === wishId) {
      setActiveWishId(null);
      setReplyDraft("");
    }
    setBusy(false);
    tell?.("已删除该条许愿");
  }

  async function syncWishes() {
    if (!session?.access_token) {
      setSyncError("未登录云端账号");
      return;
    }
    setSyncError("");
    try {
      const remote = await fetchWishesCloud(session, humanId);
      if (!remote) return;
      const map = new Map((s.wishes || []).map((w) => [w.id, w]));
      for (const r of remote) map.set(r.id, r);
      const merged = [...map.values()].sort((x, y) => (y.time || 0) - (x.time || 0)).slice(0, 120);
      patch({ wishes: merged });
    } catch (err) {
      setSyncError(err?.message || "同步许愿失败");
    }
  }

  useEffect(() => {
    syncWishes();
  }, [session?.access_token, humanId]);

  async function handleSubmitWish(e) {
    e.preventDefault();
    const cleanContent = content.trim();
    if (!cleanContent || busy) return;
    setBusy(true);
    setSyncError("");
    const wish = {
      id: makeId("wish"),
      authorId: humanId,
      authorName: s.human?.name || "小镇居民",
      category,
      title: title.trim().slice(0, 80) || `${category}许愿`,
      content: cleanContent.slice(0, 4000),
      time: Date.now(),
      status: "pending",
      reply: null,
    };
    try {
      await submitWishCloud(session, wish);
      tell?.("许愿已投递给管理员，回复会进入你的系统信件");
    } catch (err) {
      const msg = err?.message || "云端投递失败";
      setSyncError(msg);
      tell?.(`仅保存在本机：${msg}`);
    }
    patch({ wishes: [wish, ...wishes].slice(0, 120) });
    setTitle("");
    setContent("");
    setBusy(false);
  }

  async function handleAdminReply(e) {
    e.preventDefault();
    if (!activeWish || busy) return;
    const text = replyDraft.trim();
    if (!text) return;
    setBusy(true);
    setSyncError("");
    const now = Date.now();
    try {
      await replyWishCloud(session, activeWish, text);
      tell?.("已回复并投递到对方的系统信件");
    } catch (err) {
      const msg = err?.message || "云端回复失败";
      setSyncError(msg);
      tell?.(`云端同步失败：${msg}`);
    }
    const nextWishes = wishes.map((w) =>
      w.id === activeWish.id
        ? { ...w, status: "replied", reply: { content: text.slice(0, 3000), time: now } }
        : w,
    );
    // 同步生成一条系统信件记录（若同设备演示/测试也立即可见）
    const sysMail = {
      id: makeId("sys"),
      category: "system",
      fromId: "000000",
      fromName: "管理员",
      toId: activeWish.authorId,
      toName: activeWish.authorName,
      subject: `许愿回复：${activeWish.title || activeWish.category}`,
      content: text.slice(0, 3000),
      time: now,
      read: false,
      replies: [],
    };
    const nextMails = 
      activeWish.authorId === humanId
        ? [sysMail, ...(s.mails || [])].slice(0, 120)
        : s.mails || [];
    patch({ wishes: nextWishes, mails: nextMails });
    setReplyDraft("");
    setBusy(false);
  }

  if (isAdmin) {
    return (
      <div className="hgModStack">
        <div className="hgShellNote">
          管理员（ID000000）许愿收件箱 · 共 {wishes.length} 条来信，点开卡片即可查看并回信至对方「系统信件」
          <button type="button" className="hgMiniDelBtn" style={{ marginLeft: 8 }} onClick={syncWishes}>刷新</button>
        </div>
        {syncError && (
          <div className="hgModCard" style={{ color: "#c94040" }}>
            <b>同步失败</b>
            <small>{syncError}</small>
          </div>
        )}

        {activeWish ? (
          <article className="hgModCard">
            <div className="hgModHead">
              <button
                type="button"
                className="hgMiniDelBtn"
                onClick={() => {
                  setActiveWishId(null);
                  setReplyDraft("");
                }}
              >
                ← 返回卡片列表
              </button>
              <div className="hgModMiniBtns">
                <button
                  type="button"
                  className={"hgMiniDelBtn" + (activeWish.status === "resolved" ? " fav" : "")}
                  disabled={busy}
                  onClick={() => handleToggleResolved(activeWish)}
                >
                  {activeWish.status === "resolved" ? "恢复待处理" : "已解决"}
                </button>
                <button
                  type="button"
                  className="hgMiniDelBtn"
                  disabled={busy}
                  onClick={() => handleDeleteWish(activeWish.id)}
                >
                  删除
                </button>
              </div>
            </div>
            <h3 className="hgModTitle">
              [{activeWish.category}] {activeWish.title || "小镇许愿"}
            </h3>
            <small style={{ opacity: 0.75 }}>
              来自：{activeWish.authorName}（ID {activeWish.authorId}） · {formatDateTime(activeWish.time)}
            </small>
            <p className="hgModBody">{activeWish.content}</p>

            {activeWish.reply && (
              <div className="hgReplyList">
                <div className="hgReplyItem">
                  <b>管理员回复</b>
                  <small style={{ opacity: 0.65, marginLeft: 6 }}>
                    {formatDateTime(activeWish.reply.time)}
                  </small>
                  <div style={{ marginTop: 2, whiteSpace: "pre-wrap" }}>
                    {activeWish.reply.content}
                  </div>
                </div>
              </div>
            )}

            <form className="hgStack" onSubmit={handleAdminReply}>
              <textarea
                className="hgSettingInput"
                rows={3}
                placeholder="写下回复，发送后将进入对方的系统信件…"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
              />
              <button type="submit" className="hgGlassBtn on full" disabled={busy || !replyDraft.trim()}>
                {busy ? "发送中…" : activeWish.reply ? "更新回复并发送" : "回复到对方系统信件"}
              </button>
            </form>
          </article>
        ) : !wishes.length ? (
          <div className="hgShellNote">管理员收件箱暂时还是空的，有居民提交许愿后会以小卡片出现在这里</div>
        ) : (
          <>
            {pendingWishes.length > 0 ? (
              <div className="hgWishGrid">
                {pendingWishes.map((w) => (
                  <div key={w.id} className="hgWishCard">
                    <button
                      type="button"
                      style={{ all: "unset", display: "flex", flexDirection: "column", gap: 6, width: "100%", cursor: "pointer", textAlign: "left" }}
                      onClick={() => {
                        setActiveWishId(w.id);
                        setReplyDraft(w.reply?.content || "");
                      }}
                    >
                      <div className="hgModHead">
                        <span className="hgWishTag">{w.category}</span>
                        <span className={"hgWishBadge " + w.status}>
                          {w.status === "replied" ? "已回" : "新"}
                        </span>
                      </div>
                      <strong className="hgWishTitle">{w.title || "小镇许愿"}</strong>
                      <p className="hgWishPreview">{w.content}</p>
                      <small className="hgWishMeta">
                        {w.authorName} · {formatDateTime(w.time)}
                      </small>
                    </button>
                    <div className="hgModMiniBtns" style={{ marginTop: 6 }}>
                      <button
                        type="button"
                        className="hgMiniDelBtn"
                        disabled={busy}
                        onClick={() => handleToggleResolved(w)}
                      >
                        已解决
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="hgShellNote">当前没有待处理许愿啦</div>
            )}

            {resolvedWishes.length > 0 && (
              <div className="hgModCard">
                <div className="hgModHead">
                  <button
                    type="button"
                    className="hgMiniDelBtn"
                    onClick={() => setShowResolved((v) => !v)}
                  >
                    {showResolved ? "收起" : "展开"} 已解决 ({resolvedWishes.length})
                  </button>
                </div>
                {showResolved && (
                  <div className="hgReplyList" style={{ marginTop: 6 }}>
                    {resolvedWishes.map((w) => (
                      <div key={w.id} className="hgReplyItem">
                        <div className="hgModHead">
                          <b
                            style={{ cursor: "pointer" }}
                            onClick={() => {
                              setActiveWishId(w.id);
                              setReplyDraft(w.reply?.content || "");
                            }}
                          >
                            [{w.category}] {w.title || "小镇许愿"}
                          </b>
                          <div className="hgModMiniBtns">
                            <button
                              type="button"
                              className="hgMiniDelBtn"
                              disabled={busy}
                              onClick={() => handleToggleResolved(w)}
                            >
                              恢复
                            </button>
                            <button
                              type="button"
                              className="hgMiniDelBtn"
                              disabled={busy}
                              onClick={() => handleDeleteWish(w.id)}
                            >
                              删除
                            </button>
                          </div>
                        </div>
                        <small style={{ opacity: 0.72 }}>
                          {w.authorName} · {w.content.slice(0, 60)}
                        </small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  const myWishes = wishes.filter((w) => w.authorId === humanId);

  return (
    <div className="hgModStack">
      <div className="hgShellNote">
        把想要的功能、外观或遇到的 Bug 写在这里，会直接送达管理员（ID000000），管理员回复会发到你的「系统信件」
      </div>
      {syncError && (
        <div className="hgModCard" style={{ color: "#c94040" }}>
          <b>同步失败</b>
          <small>{syncError}</small>
        </div>
      )}
      <form className="hgModCard" onSubmit={handleSubmitWish}>
        <div className="hgModRow" style={{ flexWrap: "wrap" }}>
          {["功能", "外观", "Bug", "其他"].map((cat) => (
            <button
              key={cat}
              type="button"
              className={"hgGlassBtn" + (category === cat ? " on" : "")}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          className="hgSettingInput"
          placeholder="一句话标题（可选）"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="hgSettingInput"
          rows={4}
          placeholder="详细说说你想要的新功能、外观想法或遇到的 Bug…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button type="submit" className="hgGlassBtn on full" disabled={busy || !content.trim()}>
          {busy ? "投递中…" : "✦ 提交许愿给管理员"}
        </button>
      </form>

      {myWishes.length > 0 && (
        <div className="hgConvList">
          <small style={{ opacity: 0.75, padding: "0 4px" }}>我提交的许愿 ({myWishes.length})</small>
          {myWishes.map((w) => (
            <article key={w.id} className="hgModCard">
              <div className="hgModHead">
                <b>[{w.category}] {w.title || "小镇许愿"}</b>
                <span className={"hgWishBadge " + w.status}>
                  {w.status === "replied" ? "管理员已回" : "等待查看"}
                </span>
              </div>
              <p className="hgModBody">{w.content}</p>
              {w.reply && (
                <div className="hgReplyList">
                  <div className="hgReplyItem">
                    <b>管理员回复</b>：{w.reply.content}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// ============ 电话（主动呼出 / 小机来电 / 语音打通 / 删除通话记录） ============
export function CallModule({ ctx, initialIncoming = null, onClearIncoming }) {
  const { s, a, patch, secret, tell } = ctx;
  const [targetBotId, setTargetBotId] = useState(() => initialIncoming?.botId || "random");
  const [inCall, setInCall] = useState(Boolean(initialIncoming));
  const [activeCallBotId, setActiveCallBotId] = useState(() => initialIncoming?.botId || a.id);
  const list = s.assistants || [a];
  const activeCallBot = list.find((b) => b.id === activeCallBotId) || a;
  const previewBot = targetBotId === "random" ? a : (list.find((b) => b.id === targetBotId) || a);
  const pickCallBot = () => {
    if (targetBotId === "random") return list[Math.floor(Math.random() * list.length)] || a;
    return list.find((b) => b.id === targetBotId) || a;
  };
  const [direction, setDirection] = useState(initialIncoming ? "incoming" : "outgoing");
  const [callSeconds, setCallSeconds] = useState(0);
  const [transcript, setTranscript] = useState(() =>
    initialIncoming?.opening
      ? [{ role: "assistant", text: initialIncoming.opening, time: Date.now() }]
      : [],
  );
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState(null);
  const audioRef = useRef(null);
  const recogRef = useRef(null);
  const callLogs = s.callLogs || [];
  const callToolOn = s.toolsEnabled?.call !== false;

  useEffect(() => {
    if (!inCall) return;
    const t = setInterval(() => setCallSeconds((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [inCall]);

  useEffect(() => {
    if (initialIncoming?.opening && voiceOn) {
      speakLine(initialIncoming.opening);
    }
    return () => {
      try {
        recogRef.current?.stop();
      } catch {
        // ignore
      }
      if (audioRef.current) audioRef.current.pause();
      window.speechSynthesis?.cancel?.();
    };
  }, []);

  async function speakLine(text) {
    if (!voiceOn || !text) return;
    setSpeaking(true);
    try {
      const url = await synthesizeSpeech(s.voiceApi, s.api, secret, text);
      if (audioRef.current) {
        audioRef.current.src = url;
        await audioRef.current.play();
        return;
      }
    } catch {
      // fallback to browser SpeechSynthesis if TTS API not configured
      try {
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = "zh-CN";
          u.onend = () => setSpeaking(false);
          u.onerror = () => setSpeaking(false);
          window.speechSynthesis.speak(u);
          return;
        }
      } catch {
        // ignore
      }
    }
    setSpeaking(false);
  }

  async function startOutgoingCall() {
    const callee = pickCallBot();
    setActiveCallBotId(callee.id);
    setInCall(true);
    setDirection("outgoing");
    setCallSeconds(0);
    setTranscript([]);
    const modelName = callee.model || s.defaultModels?.chat || s.api?.model || "";
    if (s.api?.url && modelName && secret?.trim()) {
      setBusy(true);
      try {
        const opening = await complete(
          s.api,
          secret,
          [
            {
              role: "system",
              content: `${callee.prompt || ""}\n${s.human?.name || "对方"} 刚给你打来语音电话，你接通后自然开口说一两句（口语化、像真打电话，不带动作括号）。`,
            },
            { role: "user", content: "（电话刚接通）" },
          ],
          { model: modelName },
        );
        const clean = opening.trim().slice(0, 600);
        setTranscript([{ role: "assistant", text: clean, time: Date.now() }]);
        speakLine(clean);
      } catch (err) {
        tell?.(err.message || "接通语音失败");
      } finally {
        setBusy(false);
      }
    } else {
      const fallback = `喂？${s.human?.name || ""}，我在听呢`;
      setTranscript([{ role: "assistant", text: fallback, time: Date.now() }]);
      speakLine(fallback);
    }
  }

  async function sendVoiceTurn(textOverride = null) {
    const msg = String(textOverride ?? input).trim();
    if (!msg || busy) return;
    const userEntry = { role: "user", text: msg, time: Date.now() };
    const nextList = [...transcript, userEntry];
    setTranscript(nextList);
    setInput("");
    const modelName = activeCallBot.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      tell?.("未配置聊天模型，暂无法通话回复");
      return;
    }
    setBusy(true);
    try {
      const apiMsgs = nextList.slice(-16).map((x) => ({
        role: x.role,
        content: x.text,
      }));
      const reply = await complete(
        s.api,
        secret,
        [
          {
            role: "system",
            content: `${activeCallBot.prompt || ""}\n你正在和 ${s.human?.name || "对方"} 打语音电话。回复简短口语化（1～3句），适合直接念出来，不要带括号动作描述。`,
          },
          ...apiMsgs,
        ],
        { model: modelName },
      );
      const clean = reply.trim().slice(0, 800);
      setTranscript((prev) => [...prev, { role: "assistant", text: clean, time: Date.now() }]);
      speakLine(clean);
    } catch (err) {
      tell?.(err.message || "通话回复失败");
    } finally {
      setBusy(false);
    }
  }

  function toggleMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      tell?.("当前设备浏览器不支持原生语音识别，可以直接打字说话");
      return;
    }
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    try {
      const recog = new SR();
      recog.lang = "zh-CN";
      recog.interimResults = false;
      recog.onstart = () => setListening(true);
      recog.onend = () => setListening(false);
      recog.onerror = () => {
        setListening(false);
        tell?.("麦克风识别中断，可以直接打字发送");
      };
      recog.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript || "";
        if (spoken.trim()) sendVoiceTurn(spoken.trim());
      };
      recogRef.current = recog;
      recog.start();
    } catch {
      tell?.("无法启动麦克风");
    }
  }

  function hangUp() {
    try {
      recogRef.current?.stop();
    } catch {
      // ignore
    }
    if (audioRef.current) audioRef.current.pause();
    window.speechSynthesis?.cancel?.();
    setListening(false);
    setSpeaking(false);
    const log = {
      id: makeId("call"),
      botId: activeCallBot.botId || "H_000000",
      botName: activeCallBot.name || "小机",
      direction,
      durationSec: callSeconds,
      time: Date.now(),
      transcript: transcript.slice(-60),
    };
    patch({ callLogs: [log, ...callLogs].slice(0, 60) });
    setInCall(false);
    setCallSeconds(0);
    setTranscript([]);
    onClearIncoming?.();
    tell?.("通话已结束并保存记录");
  }

  function deleteLog(id) {
    patch({ callLogs: callLogs.filter((x) => x.id !== id) });
    if (expandedLogId === id) setExpandedLogId(null);
    tell?.("已删除通话记录");
  }

  return (
    <div className="hgModStack">
      <audio
        ref={audioRef}
        onEnded={() => setSpeaking(false)}
        onError={() => setSpeaking(false)}
      />

      {inCall ? (
        <div className="hgModCard hgCallActive">
          <div className="hgCallAvatarWrap">
            <div className={"hgCallRing" + (speaking ? " pulsing" : "")}>
              <Avatar look={activeCallBot.look} />
            </div>
            <b>{activeCallBot.name || "小机"}</b>
            <small>
              {direction === "incoming" ? "小机来电" : "语音通话中"} · {formatDuration(callSeconds)}
              {speaking ? " · 正在说话" : busy ? " · 思考中…" : ""}
            </small>
          </div>

          <div className="hgCallTranscript">
            {transcript.map((item, idx) => (
              <div key={idx} className={"hgCallLine " + item.role}>
                <b>{item.role === "user" ? (s.human?.name || "我") : (activeCallBot.name || "小机")}：</b>
                <span>{item.text}</span>
              </div>
            ))}
          </div>

          <form
            className="hgModRow"
            onSubmit={(e) => {
              e.preventDefault();
              sendVoiceTurn();
            }}
          >
            <button
              type="button"
              className={"hgGlassBtn" + (listening ? " on" : "")}
              onClick={toggleMic}
              title="语音说话"
            >
              {listening ? "⏹ 停止" : "🎙 说话"}
            </button>
            <input
              className="hgSettingInput"
              placeholder="或者直接打字说话…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="hgGlassBtn on" disabled={busy || !input.trim()}>
              发送
            </button>
          </form>

          <div className="hgModRow" style={{ justifyContent: "center", gap: "12px" }}>
            <button
              type="button"
              className={"hgGlassBtn" + (voiceOn ? " on" : "")}
              onClick={() => setVoiceOn(!voiceOn)}
            >
              {voiceOn ? "🔊 语音播报：开" : "🔇 语音播报：关"}
            </button>
            <button
              type="button"
              className="hgGlassBtn hgHangupBtn"
              onClick={hangUp}
            >
              挂断电话
            </button>
          </div>
        </div>
      ) : (
        <>
          {list.length > 1 && (
            <div className="hgModRow" style={{ flexWrap: "wrap" }}>
              <button
                type="button"
                className={"hgGlassBtn" + (targetBotId === "random" ? " on" : "")}
                onClick={() => setTargetBotId("random")}
              >
                随机小机
              </button>
              {list.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={"hgGlassBtn" + (targetBotId === b.id ? " on" : "")}
                  onClick={() => setTargetBotId(b.id)}
                >
                  {b.name || "未命名小机"}
                </button>
              ))}
            </div>
          )}
          <div className="hgModCard" style={{ alignItems: "center", textAlign: "center" }}>
            <div className="hgCallRing">
              <Avatar look={previewBot.look} />
            </div>
            <b>{targetBotId === "random" && list.length > 1 ? "随机拨给一位小机" : (previewBot.name || "小机")}</b>
            <small style={{ opacity: 0.78 }}>接入语音接口后可实时朗读，未配置时自动用系统语音兜底</small>
            <button
              type="button"
              className="hgGlassBtn on full"
              onClick={startOutgoingCall}
            >
              📞 {targetBotId === "random" && list.length > 1 ? "随机拨打语音电话" : `拨打给 ${previewBot.name || "小机"}`}
            </button>
          </div>

          <label className="hgPrefRow">
            <input
              type="checkbox"
              checked={callToolOn}
              onChange={(e) =>
                patch({ toolsEnabled: { ...(s.toolsEnabled || {}), call: e.target.checked } })
              }
            />
            <span>允许聊天时触发小机主动来电</span>
          </label>

          <div className="hgConvList">
            <small style={{ opacity: 0.75, padding: "0 4px" }}>通话记录 ({callLogs.length})</small>
            {!callLogs.length && <div className="hgShellNote">还没有通话记录</div>}
            {callLogs.map((log) => {
              const open = expandedLogId === log.id;
              return (
                <article key={log.id} className="hgModCard">
                  <div className="hgModHead">
                    <div
                      className="hgBotNameRow"
                      style={{ cursor: "pointer" }}
                      onClick={() => setExpandedLogId(open ? null : log.id)}
                    >
                      <b>
                        {log.direction === "incoming" ? "📲 来电" : "📞 去电"} · {log.botName}
                      </b>
                      <small>
                        {formatDuration(log.durationSec)} · {formatDateTime(log.time)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="hgMiniDelBtn"
                      style={{ color: "#d94b4b", borderColor: "#e58282" }}
                      onClick={() => deleteLog(log.id)}
                    >
                      删除
                    </button>
                  </div>
                  {open && (
                    <div className="hgReplyList">
                      {!(log.transcript || []).length ? (
                        <small>本次通话没有文字记录</small>
                      ) : (
                        log.transcript.map((t, i) => (
                          <div key={i} className="hgReplyItem">
                            <b>{t.role === "user" ? (s.human?.name || "我") : log.botName}：</b>
                            {t.text}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
