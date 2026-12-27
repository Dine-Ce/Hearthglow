import React, { useState } from "react";
import { I } from "../art/Art.jsx";
import { complete, synthesizeSpeech } from "../state.js";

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

// ============ Heart 论坛 ============
export function ForumModule({ ctx }) {
  const { s, a, patch, secret, tell } = ctx;
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [busy, setBusy] = useState(false);
  const [actorId, setActorId] = useState("random"); // random | bot.id
  const posts = s.forumPosts || [];
  const pickBot = () => {
    const list = s.assistants || [a];
    if (actorId === "random") return list[Math.floor(Math.random() * list.length)] || a;
    return list.find((b) => b.id === actorId) || a;
  };

  function publishPost(e) {
    e.preventDefault();
    const body = content.trim();
    if (!body) return tell?.("写点内容再发吧");
    const post = {
      id: makeId("fp"),
      authorId: s.human?.id || "000000",
      authorName: s.human?.name || "我",
      authorKind: "me",
      title: title.trim().slice(0, 80),
      content: body.slice(0, 4000),
      time: Date.now(),
      replies: [],
    };
    patch({ forumPosts: [post, ...posts].slice(0, 120) });
    setTitle("");
    setContent("");
    tell?.("已发帖");
  }

  async function triggerBotPost() {
    if (busy) return;
    const actor = pickBot();
    const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      return tell?.("先在接口页配置聊天模型和 Key");
    }
    setBusy(true);
    try {
      const raw = await complete(
        s.api,
        secret,
        [
          {
            role: "system",
            content: `${actor.prompt || ""}\n你要在小镇 Heart 论坛发一个帖子，写什么都行。第一行写简短标题，换行写正文，用第一人称自然口吻。`,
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
        title: postTitle,
        content: postBody,
        time: Date.now(),
        replies: [],
      };
      patch({ forumPosts: [post, ...posts].slice(0, 120) });
      tell?.(`${actor.name || "小机"} 发了个新帖`);
    } catch (err) {
      tell?.(err.message || "发帖失败");
    } finally {
      setBusy(false);
    }
  }

  function sendReply(postId) {
    const text = (replyDrafts[postId] || "").trim();
    if (!text) return;
    const reply = {
      id: makeId("fr"),
      authorId: s.human?.id || "000000",
      authorName: s.human?.name || "我",
      authorKind: "me",
      content: text.slice(0, 2000),
      time: Date.now(),
      status: "queued",
    };
    patch({
      forumPosts: posts.map((p) =>
        p.id === postId ? { ...p, replies: [...(p.replies || []), reply].slice(0, 60) } : p,
      ),
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    tell?.("已异步回帖");
  }

  async function triggerBotReply(post) {
    if (busy) return;
    const actor = pickBot();
    const modelName = actor.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      return tell?.("先在接口页配置聊天模型和 Key");
    }
    setBusy(true);
    try {
      const text = await complete(
        s.api,
        secret,
        [
          {
            role: "system",
            content: `${actor.prompt || ""}\n你在看 Heart 论坛的帖子，用你自己的口吻回一句或几句，不要端着。`,
          },
          {
            role: "user",
            content: `标题：${post.title || "无标题"}\n作者：${post.authorName}\n正文：${post.content}`,
          },
        ],
        { model: modelName },
      );
      const reply = {
        id: makeId("fr"),
        authorId: actor.botId || "H_000000",
        authorName: actor.name || "小机",
        authorKind: "bot",
        content: text.trim().slice(0, 2000),
        time: Date.now(),
        status: "done",
      };
      patch({
        forumPosts: posts.map((p) =>
          p.id === post.id ? { ...p, replies: [...(p.replies || []), reply].slice(0, 60) } : p,
        ),
      });
      tell?.(`${actor.name || "小机"} 回帖了`);
    } catch (err) {
      tell?.(err.message || "回帖失败");
    } finally {
      setBusy(false);
    }
  }

  function deletePost(postId) {
    patch({ forumPosts: posts.filter((p) => p.id !== postId) });
    tell?.("已删帖");
  }

  return (
    <div className="hgModStack">
      {s.assistants.length > 1 && (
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
      )}
      <form className="hgModCard" onSubmit={publishPost}>
        <input
          className="hgSettingInput"
          placeholder="标题（可选）"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="hgSettingInput"
          rows={3}
          placeholder="发什么都可以，不限制…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="hgModRow">
          <button type="button" className="hgGlassBtn" disabled={busy} onClick={triggerBotPost}>
            {busy ? "生成中…" : actorId === "random" && s.assistants.length > 1 ? "随机小机发帖" : `让 ${pickBot().name || "小机"} 发帖`}
          </button>
          <button type="submit" className="hgGlassBtn on">发布</button>
        </div>
      </form>

      {!posts.length && <div className="hgShellNote">论坛还是空的，发第一条帖子吧</div>}

      {posts.map((p) => (
        <article key={p.id} className="hgModCard">
          <div className="hgModHead">
            <div className="hgBotNameRow">
              <b>{p.authorName}</b>
              <span className="hgBotIdPill">{p.authorKind === "bot" ? "小机" : "居民"}</span>
              <small>{formatDateTime(p.time)}</small>
            </div>
            <button type="button" className="hgMiniDelBtn" onClick={() => deletePost(p.id)}>
              删除
            </button>
          </div>
          {p.title && <h3 className="hgModTitle">{p.title}</h3>}
          <p className="hgModBody">{p.content}</p>
          {(p.replies || []).length > 0 && (
            <div className="hgReplyList">
              {p.replies.map((r) => (
                <div key={r.id} className="hgReplyItem">
                  <b>{r.authorName}：</b>
                  <span>{r.content}</span>
                </div>
              ))}
            </div>
          )}
          <div className="hgModRow">
            <input
              className="hgSettingInput"
              placeholder="异步回帖…"
              value={replyDrafts[p.id] || ""}
              onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
            />
            <button type="button" className="hgGlassBtn on" onClick={() => sendReply(p.id)}>
              回
            </button>
            <button type="button" className="hgGlassBtn" disabled={busy} onClick={() => triggerBotReply(p)}>
              小机回
            </button>
          </div>
        </article>
      ))}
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
