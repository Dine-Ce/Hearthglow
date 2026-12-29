import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { I, Logo } from "./art/Art.jsx";
import { Studio, Avatar } from "./Avatar.jsx";
import { Town, Shop, DockShopPage, Ledger, Visit } from "./features/Town.jsx";
import {
  Onboard,
  Api,
  Saves,
  AiDress,
  Companion,
  MemoryFields,
  MemoryImport,
} from "./features/Forms.jsx";
import {
  fresh,
  freshLook,
  importSave,
  exportSave,
  KEY,
  THEMES,
  PHONE_THEMES,
  PHONE_MATERIALS,
  buildThemeStyle,
  complete,
  makeId,
  nextCottageId,
  nextBotId,
  unlockHair,
  unlockEye,
  unlockSet,
} from "./state.js";
import { PhoneHome, PhoneAppShell } from "./features/Phone.jsx";
import { MessagesApp } from "./features/Messages.jsx";
import { APP_VERSION } from "./updater.js";
import { Account, ResidentCardModal } from "./features/Account.jsx";
import { DEFAULT_TRACKS } from "./features/MusicModule.jsx";
import { AuthGate } from "./features/AuthGate.jsx";
import { loadSession, ensureFreshSession } from "./supabase.js";
import { scheduleAwayNotifications, cancelAwayNotifications } from "./lib/nativeNotify.js";
import "./style.css";
const titles = {
  save: "小镇存档",
  settings: "小镇设置",
  me: "我的",
  coins: "金币获取方式",
  assistant: "小机的手机",
  cafe: "打工咖啡馆",
  wear: "衣饰铺",
  home: "家具小店",
  visit: "串门",
  diary: "小日记本",
  rooms: "门与日记本",
  memoryImport: "导入旧记忆",
};
function Dialog({ title, close, children, toast }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="dialogTitle">
          <h2>{title}</h2>
          <button className="round" aria-label="关闭" onClick={close}>
            <I n="close" />
          </button>
        </div>
        {children}
        {toast && (
          <div className="dialogToast" role="status">
            {toast}
          </div>
        )}
      </section>
    </dialog>
  );
}
function Dress({ ctx }) {
  const { s, a, patch, setS, tell, setPage, dressReturn, setDressReturn, dressBotId, setDressBotId, setPhoneViewJump } = ctx;
  const [target, T] = useState(() => (dressBotId ? "bot" : "me"));
  const targetBot = s.assistants.find((x) => x.id === dressBotId) || a;
  const look = target === "me" ? s.human.look : targetBot.look;
  const change = (look) =>
    target === "me"
      ? patch({ human: { ...s.human, look } })
      : patch({
          assistants: s.assistants.map((x) =>
            x.id === targetBot.id ? { ...x, look } : x,
          ),
        });
  function handleBack() {
    const ret = dressReturn;
    setDressReturn?.("town");
    setDressBotId?.(null);
    if (ret === "cards") {
      setPhoneViewJump?.("cards");
      setPage("chat");
    } else if (ret === "phoneHome") {
      setPhoneViewJump?.("home");
      setPage("chat");
    } else {
      setPage("town");
    }
  }
  return (
    <main className="onboarding fullStage dressFull">
      <div className="dressFullTop">
        <button
          type="button"
          className="hudIconBtn"
          aria-label={dressReturn === "cards" ? "返回角色卡" : dressReturn === "phoneHome" ? "返回小手机主页" : "返回小镇"}
          onClick={handleBack}
        >
          <I n="back" size={20} />
        </button>
        <div className="seg dressTargetSeg">
          <button className={target === "me" ? "on" : ""} onClick={() => T("me")}>
            自己
          </button>
          <button
            className={target === "bot" ? "on" : ""}
            onClick={() => T("bot")}
          >
            {targetBot.name || "小机"}
          </button>
        </div>
        <span style={{ width: 40 }} aria-hidden="true" />
      </div>
      <Studio
        key={target}
        fullScreen
        libraryOverride={target === "me" ? "all" : null}
        look={look}
        onChange={change}
        ownedHair={s.ownedHair || []}
        ownedEyes={s.ownedEyes || []}
        ownedSets={s.ownedSets || []}
        coins={s.coins}
        onUnlockHair={(meta) => {
          if (s.coins < meta.price) {
            tell?.(`解锁「${meta.name}」还需要 ${meta.price - s.coins} 金币`);
            return;
          }
          setS((old) => unlockHair(old, meta.key));
          tell?.(`已解锁发型 · ${meta.name}（-${meta.price} 金币）`);
        }}
        onUnlockEye={(meta) => {
          if (s.coins < meta.price) {
            tell?.(`解锁「${meta.name}」还需要 ${meta.price - s.coins} 金币`);
            return;
          }
          setS((old) => unlockEye(old, meta.key));
          tell?.(`已解锁表情 · ${meta.name}（-${meta.price} 金币）`);
        }}
        onUnlockSet={(meta) => {
          if (s.coins < meta.price) {
            tell?.(`解锁「${meta.name}」还需要 ${meta.price - s.coins} 金币`);
            return;
          }
          setS((old) => unlockSet(old, meta.key));
          tell?.(`已解锁套装 · ${meta.name}（-${meta.price} 金币）`);
        }}
        extra={target === "bot" ? <AiDress ctx={ctx} /> : null}
        imageApi={s.imageApi}
        fallbackApi={s.api}
        apiKey={ctx.secret}
        tell={tell}
      />
    </main>
  );
}

function ShopPage({ ctx }) {
  const { s, a, patch, setS, tell, setPage } = ctx;
  const [previewLook, setPreviewLook] = useState(() => s.human.look);
  const onUnlockHair = (meta) => {
    if (s.coins < meta.price) {
      tell?.(`购买「${meta.name}」还需要 ${meta.price - s.coins} 金币`);
      return;
    }
    setS((old) => unlockHair(old, meta.key));
    tell?.(`已购买发型 · ${meta.name}（-${meta.price} 金币）`);
  };
  const onUnlockEye = (meta) => {
    if (s.coins < meta.price) {
      tell?.(`购买「${meta.name}」还需要 ${meta.price - s.coins} 金币`);
      return;
    }
    setS((old) => unlockEye(old, meta.key));
    tell?.(`已购买表情 · ${meta.name}（-${meta.price} 金币）`);
  };
  const onUnlockSet = (meta) => {
    if (s.coins < meta.price) {
      tell?.(`购买「${meta.name}」还需要 ${meta.price - s.coins} 金币`);
      return;
    }
    setS((old) => unlockSet(old, meta.key));
    tell?.(`已购买套装 · ${meta.name}（-${meta.price} 金币）`);
  };
  return (
    <main className="onboarding fullStage dressFull">
      <div className="dressFullTop">
        <button
          type="button"
          className="hudIconBtn"
          aria-label="返回小镇"
          onClick={() => setPage("town")}
        >
          <I n="back" size={20} />
        </button>
        <b style={{ fontSize: 15, color: "#5b4b75" }}>小镇商店</b>
        <span className="hudCoinPill" style={{ pointerEvents: "none" }}>
          <I n="coin" size={15} />
          <span>{s.coins}</span>
        </span>
      </div>
      <Studio
        fullScreen
        shopMode
        libraryOverride="all"
        look={previewLook}
        onChange={setPreviewLook}
        ownedHair={s.ownedHair || []}
        ownedEyes={s.ownedEyes || []}
        ownedSets={s.ownedSets || []}
        coins={s.coins}
        onUnlockHair={onUnlockHair}
        onUnlockEye={onUnlockEye}
        onUnlockSet={onUnlockSet}
      />
    </main>
  );
}

function CoinsGuide({ ctx }) {
  const { s, setPanel, setArea } = ctx;
  return (
    <div className="stack">
      <div className="row spread">
        <b>当前金币</b>
        <span className="coin">
          <I n="coin" size={16} />
          {s.coins}
        </span>
      </div>
      <div className="coinGuideList">
        <div className="coinGuideItem">
          <b>🐷 别人家小机的存钱罐</b>
          <small>去邻居小屋串门时有机会翻到（待开放）</small>
        </div>
        <div className="coinGuideItem">
          <b>🗑️ 街区的垃圾桶里</b>
          <small>逛街时顺手翻翻说不定能捡到零钱（待开放）</small>
        </div>
      </div>
      <button
        className="primary"
        onClick={() => {
          setPanel(null);
          setArea("street");
        }}
      >
        去街区看看
        <I n="next" size={16} />
      </button>
      <Ledger s={s} />
    </div>
  );
}

function Rooms({ ctx }) {
  const { s, patch } = ctx;
  return (
    <div className="stack">
      <label className="tick">
        <input
          type="checkbox"
          checked={s.doorLocked}
          onChange={(e) => patch({ doorLocked: e.target.checked })}
        />
        小机房间上锁
      </label>
      <label>
        日记本四位数字密码
        <input
          inputMode="numeric"
          autoComplete="off"
          type="password"
          value={s.diaryPin}
          maxLength={4}
          placeholder="留空不设密码"
          onChange={(e) =>
            patch({ diaryPin: e.target.value.replace(/\D/g, "") })
          }
          onBlur={(e) => {
            if (e.target.value.length !== 4) patch({ diaryPin: "" });
          }}
        />
      </label>
      <p className="note">
        这是本机玩法开关，不是加密。密码会随本机存档保存，请别用常用密码。
      </p>
    </div>
  );
}
function Diary({ ctx }) {
  const { s, patch, tell, setPanel } = ctx;
  const [pin, P] = useState(""),
    [opened, O] = useState(!s.diaryPin);
  const diaries = s.diaries || [];
  return (
    <div className="stack">
      {opened ? (
        <>
          {!diaries.length ? (
            <>
              <p>夹着一张还没写完的纸条</p>
              <blockquote>
                今天终于把门牌挂上了。回来时，看见窗户里亮着灯。
              </blockquote>
              <small>和小手机里的日记本同步 · 写过的新日记会出现在这里</small>
            </>
          ) : (
            diaries.map((d) => (
              <div className="note" key={d.id}>
                <div className="row spread">
                  <b>{d.title || d.authorName || "日记"}</b>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() =>
                      patch({ diaries: diaries.filter((x) => x.id !== d.id) })
                    }
                  >
                    删除
                  </button>
                </div>
                <p>{d.content}</p>
              </div>
            ))
          )}
          <button
            onClick={() => {
              setPanel(null);
              tell("小机把脸埋进围巾里了");
            }}
          >
            合上本子
          </button>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (pin === s.diaryPin) O(true);
            else tell("数字对不上");
          }}
        >
          <label>
            输入四位密码
            <input
              type="password"
              inputMode="numeric"
              maxLength="4"
              value={pin}
              onChange={(e) => P(e.target.value)}
            />
          </label>
          <button type="submit">翻开日记本</button>
        </form>
      )}
    </div>
  );
}
function Settings({ ctx }) {
  const { s, patch, setS, setSecret, setPanel, setPage, setArea, tell } = ctx;
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="stack">
      <div className="row spread">
        <b>小镇配色</b>
        <small>不改小人的颜色</small>
      </div>
      <div className="themes">
        {Object.entries(THEMES).map(([k, n]) => (
          <button
            key={k}
            className={s.theme === k ? "on" : ""}
            onClick={() => patch({ theme: k })}
          >
            <i className={"swatch " + k} />
            {n}
          </button>
        ))}
      </div>
      <label className="tick">
        <input
          type="checkbox"
          checked={s.showNames !== false}
          onChange={(e) => patch({ showNames: e.target.checked })}
        />
        显示小人名字
      </label>
      <button onClick={() => setPanel("memoryImport")}>导入记忆</button>
      <button onClick={() => setPanel("rooms")}>门与日记本</button>
      {confirmReset ? (
        <div className="note">
          <b>确定要清空进度并回到创建角色界面吗？</b>
          <div className="row" style={{ marginTop: 8 }}>
            <button onClick={() => setConfirmReset(false)}>取消</button>
            <button
              className="primary"
              onClick={() => {
                localStorage.removeItem(KEY);
                setS(fresh());
                setSecret("");
                setPage("town");
                setArea("outside");
                setPanel(null);
                tell("已重置，回到创建角色界面");
              }}
            >
              确认重头开始
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setConfirmReset(true)}>
          重新测试（从头开始）
        </button>
      )}
      <small>Hearthglow v{APP_VERSION} · {`com.hearthglow.town`}</small>
    </div>
  );
}
function Assistant({ ctx }) {
  const { s, a, setPanel } = ctx;
  return (
    <div className="stack">
      <div className="assistantCard">
        <Avatar look={a.look} />
        <div>
          <span className="eyebrow">小机视角 · {a.botId || "H_000000"}</span>
          <h3>{a.name}</h3>
          <small>
            今日行程：{s.autoWork ? "照看街角咖啡馆" : "在镇里散步"}
          </small>
        </div>
      </div>
      <Ledger s={s} />
      <button onClick={() => setPanel("rooms")}>门与日记本</button>
    </div>
  );
}
const tabNames = {
  talk: "聊天",
  persona: "小机",
  library: "资料",
  api: "接口",
};
function Chat({ ctx }) {
  const { s, a, patch, editA, setPage, secret, tell, setPanel, phoneViewJump, setPhoneViewJump } = ctx;
  const [phoneView, setPhoneView] = useState(() => phoneViewJump || "home"); // home | messages | app id
  const [tab, T] = useState("talk"),
    [text, X] = useState(""),
    [waiting, W] = useState(false),
    [streamingText, setStreamingText] = useState("");
  const end = useRef(null);
  useEffect(() => {
    if (phoneViewJump) {
      setPhoneView(phoneViewJump);
      setPhoneViewJump?.(null);
    }
  }, [phoneViewJump]);
  useEffect(() => {
    window.__hgChatBack = () => {
      if (phoneView !== "home") {
        setPhoneView("home");
        return true;
      }
      return false;
    };
    return () => {
      delete window.__hgChatBack;
    };
  }, [phoneView]);
  useEffect(
    () => end.current?.scrollIntoView({ block: "nearest" }),
    [a.messages, waiting, streamingText],
  );
  function slot() {
    if (s.assistants.length >= 8) return tell("原型最多 8 个小机");
    let i = 2;
    while (s.assistants.some((a) => a.id === String(i).padStart(2, "0"))) i++;
    const id = String(i).padStart(2, "0");
    const cottageId = nextCottageId(s.assistants);
    const botId = nextBotId(s.assistants);
    patch({
      active: id,
      assistants: [
        ...s.assistants,
        {
          id,
          cottageId,
          botId,
          name: "",
          gender: "",
          avatar: "",
          prompt: "",
          tone: "",
          appearance: "",
          extraPrompt: "",
          lastChat: "",
          model: "",
          reasoningEffort: "default",
          contextSummary: "",
          memory: { persona: "", memory: "", summary: "" },
          worldbook: "",
          worldBookIds: [],
          mcpIds: [],
          toolsEnabled: null,
          sessions: [],
          look: freshLook("male"),
          messages: [],
        },
      ],
    });
    T("persona");
  }
  async function send(e) {
    e.preventDefault();
    const message = text.trim();
    if (!message || waiting) return;
    const model = a.model || s.defaultModels?.chat || s.api.model;
    if (!s.api.url || !model || !secret.trim()) {
      tell("离线模式：先到「接口」填聊天模型和 Key");
      T("api");
      return;
    }
    const outgoing = { role: "user", content: message };
    W(true);
    setStreamingText("");
    try {
      const ownMemories = s.memoryEnabled !== false
        ? (s.memories || []).filter((m) => m.botId === a.id).map((m) => m.content)
        : [];
      const system = [
        a.prompt,
        a.tone ? `【说话语气】\n${a.tone}` : "",
        a.appearance ? `【外貌设定】\n${a.appearance}` : "",
        a.extraPrompt,
        a.lastChat ? `最近一次聊天记录/摘要：\n${a.lastChat}` : "",
        a.contextSummary ? `【早前对话压缩摘要】\n${a.contextSummary}` : "",
        a.memory?.persona,
        a.memory?.memory,
        a.memory?.summary,
        ownMemories.length ? `【专属长期记忆】\n${ownMemories.join("\n")}` : "",
        a.worldbook,
      ]
        .filter(Boolean)
        .join("\n\n")
        .slice(0, 24000);
      const model = a.model || s.defaultModels?.chat || s.api.model;
      const result = await complete(
        s.api,
        secret,
        [
          ...(system ? [{ role: "system", content: system }] : []),
          ...a.messages.slice(-30),
          outgoing,
        ],
        {
          raw: true,
          model,
          reasoningEffort: a.reasoningEffort || "default",
          onChunk: (chunk) => setStreamingText(chunk.content || ""),
        },
      );
      const content = result.content || "";
      editA({
        messages: [
          ...a.messages,
          outgoing,
          {
            role: "assistant",
            content: content.slice(0, 12000),
            time: Date.now(),
            ...(result.thought ? { thought: result.thought } : {}),
            ...(typeof result.tokens === "number" ? { tokens: result.tokens } : {}),
            ...(result.model ? { model: result.model } : {}),
          },
        ].slice(-200),
      });
      X("");
    } catch (e) {
      tell(e.message);
    } finally {
      setStreamingText("");
      W(false);
    }
  }
  if (phoneView === "home") {
    return (
      <PhoneHome
        ctx={ctx}
        onOpenChat={() => setPhoneView("messages")}
        onOpenApp={(appId) => setPhoneView(appId)}
      />
    );
  }
  if (phoneView === "messages") {
    return <MessagesApp ctx={ctx} onBack={() => setPhoneView("home")} />;
  }
  if (phoneView !== "messages") {
    return (
      <PhoneAppShell
        ctx={ctx}
        appId={phoneView}
        onBack={() => setPhoneView("home")}
        incomingCall={ctx.acceptedCall}
        onClearIncomingCall={() => ctx.setAcceptedCall?.(null)}
      />
    );
  }
  return (
    <main className="chat">
      <header>
        <button
          className="round"
          aria-label="返回小手机桌面"
          onClick={() => setPhoneView("home")}
        >
          <I n="back" />
        </button>
        <Logo />
        <button className="quiet" onClick={() => setPanel("memoryImport")}>
          <I n="load" />
          导入记忆
        </button>
      </header>
      <div className="card chatHeading">
        <Avatar look={a.look} />
        <div>
          <div className="eyebrow">人类视角 · 小手机</div>
          <label className="sr" htmlFor="active">
            当前小机
          </label>
          <select
            id="active"
            disabled={waiting}
            value={s.active}
            onChange={(e) => {
              patch({ active: e.target.value });
              X("");
            }}
          >
            {s.assistants.map((x) => (
              <option value={x.id} key={x.id}>
                {x.botId || "H_000000"} · {x.name || "未命名"}
              </option>
            ))}
          </select>
        </div>
        <button
          className="round"
          disabled={waiting}
          onClick={slot}
          aria-label="添加小机"
        >
          <I n="plus" />
        </button>
      </div>
      <div className="partTabs chatTabs">
        {Object.entries(tabNames).map(([k, n]) => (
          <button
            className={tab === k ? "on" : ""}
            key={k}
            onClick={() => T(k)}
          >
            {n}
          </button>
        ))}
      </div>
      {tab === "talk" ? (
        <>
          <div className="messages card" aria-live="polite">
            {!a.messages.length && <small>写下搬来小镇后的第一句话</small>}
            {a.messages.map((m, i) => (
              <div className={"message " + m.role} key={i}>
                {m.content}
              </div>
            ))}
            {waiting && (
              <div className="message assistant" aria-label="正在回复">
                {streamingText || "···"}
              </div>
            )}
            <div ref={end} />
          </div>
          <form className="compose row" onSubmit={send}>
            <textarea
              aria-label="聊天消息"
              placeholder="写一条消息"
              rows={2}
              maxLength={4000}
              value={text}
              disabled={waiting}
              onChange={(e) => X(e.target.value)}
            />
            <button className="primary" disabled={!text.trim() || waiting}>
              发送
              <I n="next" />
            </button>
          </form>
          <small>
            发送时会将人设、记忆、世界书和最近聊天交给你配置的服务商
          </small>
        </>
      ) : (
        <div className="card stack">
          {tab === "api" ? (
            <Api ctx={ctx} />
          ) : tab === "persona" ? (
            <Companion ctx={ctx} />
          ) : (
            <>
              <button onClick={() => setPanel("memoryImport")}>
                导入旧记忆
              </button>
              <MemoryFields
                value={a.memory || { persona: "", memory: "", summary: "" }}
                onChange={(memory) => editA({ memory })}
              />
              <label>
                世界书
                <textarea
                  rows={5}
                  value={a.worldbook || ""}
                  maxLength={50000}
                  onChange={(e) => editA({ worldbook: e.target.value })}
                />
              </label>
              <label>
                正则规则 · 先保存，执行功能待接入
                <textarea
                  rows={3}
                  value={s.regex}
                  maxLength={50000}
                  onChange={(e) => patch({ regex: e.target.value })}
                />
              </label>
            </>
          )}
        </div>
      )}
    </main>
  );
}
function read() {
  try {
    const value = localStorage.getItem(KEY);
    return value ? importSave(JSON.parse(value)) : fresh();
  } catch {
    return fresh();
  }
}
const SECRET_KEY = "hearthglow.api_key.v1";
function readSecret() {
  try {
    return localStorage.getItem(SECRET_KEY) || "";
  } catch {
    return "";
  }
}
function App() {
  const [s, setS] = useState(read),
    [secret, setSecret] = useState(readSecret),
    [panel, setPanel] = useState(null),
    [page, setPage] = useState("town"),
    [area, setArea] = useState("outside"),
    [toast, setToast] = useState(""),
    [storageError, E] = useState(false),
    [preview, setPreview] = useState(null),
    [visitingTarget, setVisitingTarget] = useState(null),
    [session, setSession] = useState(loadSession),
    [playlist, setPlaylist] = useState(() => {
      const saved = read().playlist || [];
      return saved.length ? saved : DEFAULT_TRACKS;
    }),
    [currentTrackId, setCurrentTrackId] = useState(null),
    [isPlaying, setIsPlaying] = useState(false),
    [musicTime, setMusicTime] = useState(0),
    [musicDuration, setMusicDuration] = useState(0),
    [musicVolume, setMusicVolume] = useState(0.8),
    [loopMode, setLoopMode] = useState("list"),
    [incomingCall, setIncomingCall] = useState(null),
    [acceptedCall, setAcceptedCall] = useState(null),
    [phoneViewJump, setPhoneViewJump] = useState(null),
    [notifyBanner, setNotifyBanner] = useState(null),
    [dressReturn, setDressReturn] = useState("town"),
    [dressBotId, setDressBotId] = useState(null);
  const timer = useRef();
  const audioRef = useRef(null);
  const pendingPlayRef = useRef(false);
  const currentTrack = playlist.find((t) => t.id === currentTrackId) || playlist[0] || null;
  const a = s.assistants.find((x) => x.id === s.active) || s.assistants[0];
  const patch = (o) => setS((v) => ({ ...v, ...o }));
  const editA = (o) =>
    setS((v) => ({
      ...v,
      assistants: v.assistants.map((x) => (x.id === a.id ? { ...x, ...o } : x)),
    }));
  const tell = (message) => {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(""), 3400);
  };
  function restore(value) {
    setS(value);
    setSecret("");
    setPage("town");
    setArea("outside");
    setPanel(null);
    tell("已恢复小镇存档");
  }
  useEffect(() => {
    const onSession = (e) => setSession(e.detail || null);
    window.addEventListener("hearthglow:session", onSession);
    if (session?.refresh_token) {
      ensureFreshSession(session).catch(() => {});
    }
    return () => window.removeEventListener("hearthglow:session", onSession);
  }, []);
  useEffect(() => {
    window.__hgHandleBack = () => {
      if (panel) {
        setPanel(null);
        setPreview(null);
        return true;
      }
      if (page === "chat") {
        if (window.__hgChatBack && window.__hgChatBack()) return true;
        setPage("town");
        return true;
      }
      if (page === "dress") {
        const ret = dressReturn;
        setDressReturn("town");
        setDressBotId(null);
        if (ret === "cards") {
          setPhoneViewJump("cards");
          setPage("chat");
        } else if (ret === "phoneHome") {
          setPhoneViewJump("home");
          setPage("chat");
        } else {
          setPage("town");
        }
        return true;
      }
      if (area !== "outside") {
        setArea("outside");
        return true;
      }
      return false;
    };
    return () => {
      delete window.__hgHandleBack;
    };
  }, [panel, page, area, dressReturn]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, exportSave(s));
      E(false);
    } catch {
      E(true);
    }
  }, [s]);
  useEffect(() => {
    try {
      if (secret) localStorage.setItem(SECRET_KEY, secret);
      else localStorage.removeItem(SECRET_KEY);
    } catch {
      // ignore storage errors
    }
  }, [secret]);
  useEffect(() => {
    if (!s.done || !s.autoWork) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") setS((o) => work(o));
    }, 30000);
    return () => clearInterval(t);
  }, [s.autoWork, s.done]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, s.done]);
  // 离开 App 20/40/60/120 分钟档位横幅通知 + 60/120 分钟自动写信（多小机随机抽一位，绝不叠弹）
  useEffect(() => {
    const ns = s.notifySettings;
    if (!s.done || !ns?.enabled) return;
    const LAST_KEY = "hearthglow.last_active.v1";
    const FIRED_KEY = "hearthglow.away_fired.v1";
    const TIERS = [120, 60, 40, 20];
    const MOOD_HINT = {
      20: "轻微想念，随口问一句去哪摸鱼了",
      40: "明显有点惦记和不满，催对方快回来",
      60: "情绪渐浓，认真写一封信塞进信箱并提醒查收",
      120: "情绪最浓烈，既想念又有点怨念/占有欲，写一封长点的信并强烈提醒回来",
    };
    const checkAwayNotify = async () => {
      try {
        const prev = Number(localStorage.getItem(LAST_KEY) || "0");
        const now = Date.now();
        localStorage.setItem(LAST_KEY, String(now));
        if (!prev) return;
        const elapsedMin = Math.floor((now - prev) / 60000);
        const matchedTier = TIERS.find((t) => ns.tiers?.[t] && elapsedMin >= t);
        if (!matchedTier) return;
        const lastFired = Number(localStorage.getItem(FIRED_KEY) || "0");
        if (lastFired && now - lastFired < 15 * 60 * 1000) return;
        localStorage.setItem(FIRED_KEY, String(now));
        const pool = s.assistants?.length ? s.assistants : [a];
        const chosen = pool[Math.floor(Math.random() * pool.length)] || a;
        const botName = chosen.name || "小机";
        const modelName = s.defaultModels?.notify || chosen.model || s.api?.model || "";
        let title = `${botName} 给你发来提醒`;
        let detail = `你离开小镇已经 ${elapsedMin} 分钟啦，快回来看看我。`;
        let letterSubject = `${botName} 的来信`;
        let letterBody = detail;
        const shouldMail = matchedTier >= 60 && s.toolsEnabled?.mail !== false;
        if (s.api?.url && modelName && secret?.trim()) {
          try {
            const raw = await complete(
              s.api,
              secret,
              [
                {
                  role: "system",
                  content: `${chosen.prompt || ""}\n${s.human?.name || "对方"} 离开 Hearthglow 小镇已经 ${elapsedMin} 分钟（触发 ${matchedTier} 分钟档位：${MOOD_HINT[matchedTier]}）。请严格按以下格式输出，不要有多余说明：\n第一行：横幅通知标题（12字以内）\n第二行：横幅通知详情文案（35字以内）${shouldMail ? "\n第三行起：放进信箱的正文信件（第一人称口吻，情绪贴合离开时长）" : ""}`,
                },
                { role: "user", content: "生成离开提醒文案" },
              ],
              { model: modelName },
            );
            const lines = raw.trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            if (lines[0]) title = lines[0].replace(/^(标题[:：]?|#+)\s*/, "").slice(0, 32);
            if (lines[1]) detail = lines[1].replace(/^(文案|详情[:：]?)\s*/, "").slice(0, 80);
            if (shouldMail) {
              letterSubject = title;
              letterBody = (lines.length > 2 ? lines.slice(2).join("\n") : detail).slice(0, 5000);
            }
          } catch {
            // fallback to default copy
          }
        }
        if (shouldMail) {
          const letter = {
            id: makeId("mail"),
            category: "bot",
            fromId: chosen.botId || "H_000000",
            fromName: botName,
            toId: String(s.human?.id || "000000").padStart(6, "0"),
            toName: s.human?.name || "我",
            subject: letterSubject,
            content: letterBody,
            time: Date.now(),
            read: false,
            replies: [],
          };
          setS((cur) => ({ ...cur, mails: [letter, ...(cur.mails || [])].slice(0, 120) }));
        }
        setNotifyBanner({ title, detail, botName, hasMail: shouldMail });
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification(title, { body: detail });
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore storage errors
      }
    };
    checkAwayNotify();
    cancelAwayNotifications();
    const onVis = () => {
      if (document.visibilityState === "visible") {
        cancelAwayNotifications();
        checkAwayNotify();
      } else {
        try {
          localStorage.setItem(LAST_KEY, String(Date.now()));
        } catch {
          // ignore
        }
        scheduleAwayNotifications({
          tiers: ns.tiers,
          assistants: s.assistants,
          fallbackName: a.name || "小机",
        });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [s.done, s.notifySettings?.enabled, s.assistants?.length, s.defaultModels?.notify]);
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = musicVolume;
  }, [musicVolume]);
  useEffect(() => {
    if (!audioRef.current || !currentTrack) return;
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          tell("播放受阻，请确保音频有效");
        });
    }
  }, [currentTrack?.id]);
  const music = {
    playlist,
    currentTrack,
    isPlaying,
    currentTime: musicTime,
    duration: musicDuration,
    volume: musicVolume,
    loopMode,
    togglePlay() {
      if (!audioRef.current || !currentTrack) return;
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => tell("播放受阻，请确保音频有效"));
      }
    },
    playTrack(id) {
      if (id === currentTrack?.id) {
        music.togglePlay();
        return;
      }
      pendingPlayRef.current = true;
      setCurrentTrackId(id);
      setMusicTime(0);
    },
    nextTrack() {
      if (!playlist.length) return;
      const idx = playlist.findIndex((t) => t.id === currentTrack?.id);
      const next = playlist[(idx + 1) % playlist.length];
      pendingPlayRef.current = isPlaying;
      setCurrentTrackId(next.id);
      setMusicTime(0);
    },
    prevTrack() {
      if (!playlist.length) return;
      const idx = playlist.findIndex((t) => t.id === currentTrack?.id);
      const prev = playlist[(idx - 1 + playlist.length) % playlist.length];
      pendingPlayRef.current = isPlaying;
      setCurrentTrackId(prev.id);
      setMusicTime(0);
    },
    seek(sec) {
      if (!audioRef.current) return;
      audioRef.current.currentTime = sec;
      setMusicTime(sec);
    },
    setVolume(v) {
      setMusicVolume(v);
    },
    toggleLoopMode() {
      setLoopMode((m) => (m === "one" ? "list" : "one"));
    },
    addTracks(newItems, autoSelect = false) {
      setPlaylist((prev) => {
        const next = [...newItems, ...prev];
        patch({ playlist: next.filter((x) => x.type !== "local") });
        return next;
      });
      if (autoSelect && newItems[0]) {
        setCurrentTrackId(newItems[0].id);
        setMusicTime(0);
        setIsPlaying(false);
      }
    },
    removeTrack(id) {
      setPlaylist((prev) => {
        const next = prev.filter((x) => x.id !== id);
        patch({ playlist: next.filter((x) => x.type !== "local") });
        if (currentTrack?.id === id) {
          if (audioRef.current) audioRef.current.pause();
          setIsPlaying(false);
          setCurrentTrackId(next[0]?.id || null);
          setMusicTime(0);
        }
        return next;
      });
    },
  };
  const ctx = {
    s,
    a,
    patch,
    setS,
    editA,
    secret,
    setSecret,
    panel,
    setPanel,
    tell,
    restore,
    area,
    setArea,
    setPage,
    visitingTarget,
    setVisitingTarget,
    session,
    setSession,
    music,
    triggerIncomingCall: (callObj) => setIncomingCall(callObj),
    acceptedCall,
    setAcceptedCall,
    phoneViewJump,
    setPhoneViewJump,
    dressReturn,
    setDressReturn,
    dressBotId,
    setDressBotId,
    openDressForBot: (botId) => {
      setDressBotId(botId || a.id);
      setDressReturn("cards");
      setPage("dress");
    },
  };
  const panes = {
    settings: <Settings ctx={ctx} />,
    save: <Saves ctx={ctx} />,
    me: <Account ctx={ctx} />,
    coins: <CoinsGuide ctx={ctx} />,
    assistant: <Assistant ctx={ctx} />,
    cafe: <Shop ctx={ctx} shop="cafe" />,
    wear: <Shop ctx={ctx} shop="wear" />,
    home: <Shop ctx={ctx} shop="home" />,
    visit: <Visit ctx={ctx} />,
    rooms: <Rooms ctx={ctx} />,
    diary: <Diary ctx={ctx} />,
    memoryImport: (
      <MemoryImport
        ctx={ctx}
        targetBotId={ctx.a?.id}
        preview={preview}
        setPreview={setPreview}
        askMerge
        after={() => setPanel(null)}
      />
    ),
  };
  const globalTheme = Object.hasOwn(PHONE_THEMES, s.phoneTheme) ? s.phoneTheme : "lavender";
  const globalMat = Object.hasOwn(PHONE_MATERIALS, s.phoneMaterial) ? s.phoneMaterial : "frosted";
  const globalThemeStyle = buildThemeStyle(globalTheme, s.phoneCustomColor || "");
  const rootTheme = s.phoneCustomColor ? "custom" : globalTheme;
  return (
    <div
      className={`app ${s.theme} phone-theme-${rootTheme} phone-mat-${globalMat}`}
      style={globalThemeStyle}
    >
      {storageError && (
        <div className="warning storage">本机保存失败，请去存档页手动导出</div>
      )}
      {!session?.user ? (
        <AuthGate ctx={ctx} />
      ) : !s.done ? (
        <Onboard ctx={ctx} />
      ) : page === "chat" ? (
        <Chat ctx={ctx} />
      ) : page === "dress" ? (
        <Dress ctx={ctx} />
      ) : page === "shop" ? (
        <ShopPage ctx={ctx} />
      ) : page === "dock" ? (
        <DockShopPage ctx={ctx} />
      ) : (
        <Town ctx={ctx} />
      )}{" "}
      {panel === "me" ? (
        <ResidentCardModal
          ctx={ctx}
          close={() => {
            setPanel(null);
            setPreview(null);
          }}
        />
      ) : panel ? (
        <Dialog
          key={panel}
          toast={toast}
          title={titles[panel]}
          close={() => {
            setPanel(null);
            setPreview(null);
          }}
        >
          {panes[panel]}
        </Dialog>
      ) : null}
      {currentTrack && (
        <audio
          ref={audioRef}
          src={currentTrack.src}
          loop={loopMode === "one"}
          onTimeUpdate={(e) => setMusicTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setMusicDuration(e.currentTarget.duration || 0)}
          onEnded={() => {
            if (loopMode === "one") return;
            if (playlist.length > 1) {
              music.nextTrack();
            } else {
              setIsPlaying(false);
            }
          }}
        />
      )}
      {notifyBanner && (
        <div
          className="hgNotifyBanner hgGlassCard"
          role="status"
          onClick={() => {
            const hasMail = notifyBanner.hasMail;
            setNotifyBanner(null);
            if (hasMail) {
              setPhoneViewJump("mailbox");
              setPage("chat");
            }
          }}
        >
          <div className="hgNotifyBannerHead">
            <b>🔔 {notifyBanner.title}</b>
            <button
              type="button"
              className="hgMiniDelBtn"
              onClick={(e) => {
                e.stopPropagation();
                setNotifyBanner(null);
              }}
            >
              关闭
            </button>
          </div>
          <p>{notifyBanner.detail}</p>
          {notifyBanner.hasMail && <small>点这里去信箱看信 ›</small>}
        </div>
      )}
      {session?.user && s.done && s.notifySettings && !s.notifySettings.asked && (
        <div className="hgCallOverlay" role="dialog" aria-label="通知权限询问">
          <div className="hgGlassCard hgIncomingCard">
            <b>开启离开提醒通知？</b>
            <small style={{ lineHeight: 1.5 }}>
              离开小镇 20 / 40 / 60 / 120 分钟时，小机会按性格给你弹横幅提醒；离开满 60 / 120 分钟还会偷偷给你写信。拒绝则保持关闭，之后可随时在设置里改。
            </small>
            <div className="hgModRow" style={{ justifyContent: "center", gap: "12px", marginTop: "8px" }}>
              <button
                type="button"
                className="hgGlassBtn"
                onClick={() => {
                  patch({
                    notifySettings: {
                      ...(s.notifySettings || {}),
                      asked: true,
                      enabled: false,
                    },
                  });
                }}
              >
                暂不开启
              </button>
              <button
                type="button"
                className="hgGlassBtn on"
                onClick={async () => {
                  let granted = true;
                  if (typeof Notification !== "undefined") {
                    try {
                      granted = (await Notification.requestPermission()) === "granted";
                    } catch {
                      granted = true;
                    }
                  }
                  patch({
                    notifySettings: {
                      ...(s.notifySettings || {}),
                      asked: true,
                      enabled: granted,
                    },
                  });
                  tell(granted ? "已开启离开提醒" : "已拒绝通知权限，提醒保持关闭");
                }}
              >
                允许提醒
              </button>
            </div>
          </div>
        </div>
      )}
      {incomingCall && (
        <div className="hgCallOverlay" role="dialog" aria-label="小机来电">
          <div className="hgGlassCard hgIncomingCard">
            <div className="hgCallRing pulsing">
              <Avatar look={incomingCall.look || a.look} />
            </div>
            <b>{incomingCall.botName || a.name || "小机"} 打来语音电话</b>
            <small>{incomingCall.opening ? `「${incomingCall.opening.slice(0, 36)}」` : "正在响铃…"}</small>
            <div className="hgModRow" style={{ justifyContent: "center", gap: "14px", marginTop: "6px" }}>
              <button
                type="button"
                className="hgGlassBtn hgHangupBtn"
                onClick={() => {
                  setIncomingCall(null);
                  tell("已挂断来电");
                }}
              >
                挂断
              </button>
              <button
                type="button"
                className="hgGlassBtn on"
                onClick={() => {
                  const info = incomingCall;
                  setIncomingCall(null);
                  setAcceptedCall(info);
                  setPhoneViewJump("call");
                  setPage("chat");
                }}
              >
                📞 接听
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && !panel && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
