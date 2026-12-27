import React, { useEffect, useState } from "react";
import { I } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
import {
  PHONE_APPS,
  PHONE_THEMES,
  PHONE_MATERIALS,
  isHex,
  buildThemeStyle,
} from "../state.js";
import {
  ForumModule,
  MemoModule,
  DiaryModule,
  RecorderModule,
  AnniversaryModule,
} from "./PhoneModules.jsx";
import { MemoryWorldbookModule } from "./MemoryWorldbook.jsx";
import { MusicModule } from "./MusicModule.jsx";

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const TEMP_CACHE_KEY = "hearthglow.weather.temp.v1";

function formatClock(now) {
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const date = `${now.getMonth() + 1}月${now.getDate()}日`;
  const week = WEEKDAYS[now.getDay()];
  return { time: `${hh}:${mm}`, date, week };
}

function readCachedTemp() {
  try {
    const raw = localStorage.getItem(TEMP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.temp === "number" && Date.now() - (parsed.ts || 0) < 30 * 60 * 1000) {
      return parsed.temp;
    }
  } catch {
    // ignore
  }
  return null;
}

function saveCachedTemp(temp) {
  try {
    localStorage.setItem(TEMP_CACHE_KEY, JSON.stringify({ temp, ts: Date.now() }));
  } catch {
    // ignore
  }
}

// 仅读取真实温度（不展示现实地点，地点名称固定为 Hearthglow）
function useLocalTemperature() {
  const [temp, setTemp] = useState(readCachedTemp);
  useEffect(() => {
    let alive = true;
    async function fetchByCoords(lat, lon) {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`,
          { signal: AbortSignal.timeout(8000) },
        );
        if (!res.ok) return;
        const data = await res.json();
        const t = data?.current?.temperature_2m;
        if (alive && typeof t === "number" && Number.isFinite(t)) {
          const rounded = Math.round(t);
          setTemp(rounded);
          saveCachedTemp(rounded);
        }
      } catch {
        // offline fallback
      }
    }
    if (navigator?.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
        () => {
          // 拒绝定位授权时保持兜底显示，不弹打扰
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 600000 },
      );
    }
    return () => {
      alive = false;
    };
  }, []);
  return temp;
}

function AppGlyph({ id }) {
  const paths = {
    messages: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    call: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
    forum: "M12 20.5c-4.5-3.2-8-6.4-8-10.3a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 3.9-3.5 7.1-8 10.3z",
    memo: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 5h6m-6 4h6m-6 4h4",
    diary: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4zm3 4h7m-7 4h5",
    dress: "M12 3l2.2 4.5L19 8.2l-3.5 3.4.8 4.8L12 14.1 7.7 16.4l.8-4.8L5 8.2l4.8-.7L12 3zM6 20h12",
    memory: "M12 3a6 6 0 0 0-4 10.5V16h8v-2.5A6 6 0 0 0 12 3zm-3 16h6m-5 2h4",
    album: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm4.5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5-4 4-2-2-6 6",
    music: "M9 18V5l10-2v13M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
    recorder: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm-6 9a6 6 0 0 0 12 0m-6 6v3m-3 0h6",
    anniversary: "M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm3-3v4m8-4v4m-4 4.5c1.1-1.3 3.2-1.1 3.4.9.2 1.7-1.6 3.1-3.4 4.4-1.8-1.3-3.6-2.7-3.4-4.4.2-2 2.3-2.2 3.4-.9z",
    mailbox: "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm0 1l8 6 8-6",
    settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1l2-1.6-2-3.4-2.4.9a7.6 7.6 0 0 0-1.7-1L14.8 3h-5.6l-.4 2.9a7.6 7.6 0 0 0-1.7 1L4.7 6 2.7 9.4l2 1.6a7.4 7.4 0 0 0 0 2l-2 1.6 2 3.4 2.4-.9a7.6 7.6 0 0 0 1.7 1l.4 2.9h5.6l.4-2.9a7.6 7.6 0 0 0 1.7-1l2.4.9 2-3.4-2-1.6c.1-.3.1-.7.1-1z",
    wish: "M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7L12 3zm6 12l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[id] || paths.wish} />
    </svg>
  );
}

function readAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      return reject(new Error("请选择图片文件"));
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx2d = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx2d.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("头像读取失败"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsDataURL(file);
  });
}

export function PhoneHome({ ctx, onOpenChat, onOpenApp }) {
  const { s, a, patch, setPage, setPanel } = ctx;
  const [now, setNow] = useState(() => new Date());
  const [editingMood, setEditingMood] = useState(false);
  const [moodTitle, setMoodTitle] = useState(s.mood?.title || "");
  const [moodDetail, setMoodDetail] = useState(s.mood?.detail || "");
  const temp = useLocalTemperature();
  const phoneTheme = Object.hasOwn(PHONE_THEMES, s.phoneTheme) ? s.phoneTheme : "lavender";
  const phoneMaterial = Object.hasOwn(PHONE_MATERIALS, s.phoneMaterial) ? s.phoneMaterial : "frosted";
  const customStyle = buildThemeStyle(phoneTheme, s.phoneCustomColor || "");
  const botId = /^H_\d{6}$/.test(a.botId || "") ? a.botId : "H_000000";

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const { time, date, week } = formatClock(now);
  const gridApps = PHONE_APPS.filter((app) =>
    ["forum", "memo", "diary", "dress", "memory", "album", "music", "recorder", "anniversary", "wish"].includes(app.id),
  );
  const dockApps = PHONE_APPS.filter((app) =>
    ["messages", "call", "mailbox", "settings"].includes(app.id),
  );

  function launch(appId) {
    if (appId === "messages") return onOpenChat();
    onOpenApp(appId);
  }

  function saveMood(e) {
    e.preventDefault();
    const cleanTitle = moodTitle.trim().slice(0, 8);
    const cleanDetail = moodDetail.trim().slice(0, 200);
    patch({
      mood: {
        title: cleanTitle,
        detail: cleanDetail,
        version: (s.mood?.version || 0) + 1,
        seenByBotIds: [],
      },
    });
    setEditingMood(false);
  }

  return (
    <main
      className={`hgPhone phone-theme-${phoneTheme} phone-mat-${phoneMaterial}`}
      style={customStyle}
    >
      <div className="hgPhoneAmbient" aria-hidden="true">
        <span className="hgOrb orb1" />
        <span className="hgOrb orb2" />
        <span className="hgOrb orb3" />
      </div>

      {/* 顶部返回与主题快切 */}
      <div className="hgPhoneTopBar">
        <button
          type="button"
          className="hgGlassBtn hgIconOnly"
          aria-label="返回小镇"
          onClick={() => setPage("town")}
        >
          <I n="back" size={18} />
        </button>
        <div className="hgThemeDots" role="group" aria-label="切换小手机色系">
          {Object.entries(PHONE_THEMES).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              className={"hgThemeDot" + (phoneTheme === key ? " on" : "")}
              style={{ background: meta.tint }}
              title={meta.name}
              aria-label={meta.name}
              onClick={() => patch({ phoneTheme: key, phoneCustomColor: "" })}
            />
          ))}
        </div>
      </div>

      {/* 时间与天气主卡片 */}
      <section className="hgGlassCard hgClockCard" aria-label="时间与温度">
        <div className="hgClockTime">{time}</div>
        <div className="hgClockMeta">
          <span>{date}</span>
          <span>{week}</span>
        </div>
        <div className="hgClockPlace">
          <span>Hearthglow</span>
          <span>{temp !== null ? `${temp}℃` : "--℃"}</span>
        </div>
        <button
          type="button"
          className="hgGlassBtn hgMoodPill"
          onClick={() => {
            setMoodTitle(s.mood?.title || "");
            setMoodDetail(s.mood?.detail || "");
            setEditingMood(!editingMood);
          }}
        >
          {s.mood?.title ? `状态 · ${s.mood.title}` : "＋ 写个此刻状态"}
        </button>
      </section>

      {editingMood && (
        <form className="hgGlassCard hgMoodEditor" onSubmit={saveMood}>
          <input
            maxLength={8}
            placeholder="状态标题（2～5字）"
            value={moodTitle}
            onChange={(e) => setMoodTitle(e.target.value)}
          />
          <textarea
            rows={2}
            maxLength={200}
            placeholder="此刻在干嘛或心情详情（小机只触发一次）"
            value={moodDetail}
            onChange={(e) => setMoodDetail(e.target.value)}
          />
          <div className="hgMoodActions">
            <button
              type="button"
              className="hgGlassBtn"
              onClick={() => setEditingMood(false)}
            >
              取消
            </button>
            <button type="submit" className="hgGlassBtn on">
              保存状态
            </button>
          </div>
        </form>
      )}

      {/* 小机状态卡（展示 H_000000 编号） */}
      <section className="hgGlassCard hgBotMiniCard">
        <div className="hgBotAvatarGlass">
          <Avatar look={a.look} />
        </div>
        <div className="hgBotMiniText">
          <div className="hgBotNameRow">
            <b>{a.name || "未命名小机"}</b>
          </div>
          <small>{s.human.name || "小镇居民"} · 在线陪伴</small>
        </div>
        <button
          type="button"
          className="hgGlassBtn hgMiniChatBtn"
          onClick={onOpenChat}
        >
          聊天
        </button>
      </section>

      {/* 桌面 App 图标网格 */}
      <section className="hgAppGrid" aria-label="小手机应用">
        {gridApps.map((app) => (
          <button
            key={app.id}
            type="button"
            className="hgAppItem"
            onClick={() => launch(app.id)}
          >
            <div className="hgAppIcon">
              <AppGlyph id={app.id} />
            </div>
            <span className="hgAppLabel">{app.name}</span>
          </button>
        ))}
      </section>

      {/* 底部 Dock 栏（信息 / 电话 / 信箱 / 设置） */}
      <footer className="hgGlassCard hgDockBar" aria-label="常用应用">
        {dockApps.map((app) => (
          <button
            key={app.id}
            type="button"
            className="hgDockItem"
            onClick={() => launch(app.id)}
          >
            <span className="hgDockIcon">
              <AppGlyph id={app.id} />
            </span>
            <span className="hgDockLabel">{app.name}</span>
          </button>
        ))}
      </footer>
    </main>
  );
}

export function PhoneAppShell({ ctx, appId, onBack }) {
  const { s, patch, setPage, setPanel, tell } = ctx;
  const app = PHONE_APPS.find((x) => x.id === appId) || PHONE_APPS[0];
  const phoneTheme = Object.hasOwn(PHONE_THEMES, s.phoneTheme) ? s.phoneTheme : "lavender";
  const phoneMaterial = Object.hasOwn(PHONE_MATERIALS, s.phoneMaterial) ? s.phoneMaterial : "frosted";
  const customStyle = buildThemeStyle(phoneTheme, s.phoneCustomColor || "");
  const prefs = s.phonePrefs || {
    multiBubble: true,
    showThought: false,
    showTokens: false,
    showTimestamp: false,
  };
  const isAdmin = s.human?.id === "000000";
  const [mailTab, setMailTab] = useState("system");
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [customHex, setCustomHex] = useState(s.phoneCustomColor || "#c9b8e8");

  const togglePref = (key) =>
    patch({ phonePrefs: { ...prefs, [key]: !prefs[key] } });

  async function handleAvatarPick(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const avatar = await readAvatarFile(f);
      patch({ human: { ...s.human, avatar } });
      tell?.("头像已更新");
    } catch (err) {
      tell?.(err.message || "头像更新失败");
    }
  }

  const removePhoto = (photoId) => {
    patch({ album: (s.album || []).filter((p) => p.id !== photoId) });
    setPreviewPhoto(null);
    tell?.("已从相册移除");
  };

  return (
    <main
      className={`hgPhone phone-theme-${phoneTheme} phone-mat-${phoneMaterial}`}
      style={customStyle}
    >
      <div className="hgPhoneAmbient" aria-hidden="true">
        <span className="hgOrb orb1" />
        <span className="hgOrb orb2" />
        <span className="hgOrb orb3" />
      </div>

      <div className="hgPhoneTopBar">
        <button
          type="button"
          className="hgGlassBtn hgIconOnly"
          aria-label="返回小手机桌面"
          onClick={onBack}
        >
          <I n="back" size={18} />
        </button>
        <b className="hgAppShellTitle">{app.name}</b>
        <span style={{ width: 42 }} aria-hidden="true" />
      </div>

      <section className="hgGlassCard hgShellBody">
        <div className="hgShellIcon">
          <AppGlyph id={app.id} />
        </div>
        <h2>{app.name}</h2>
        <p>{app.desc}</p>

        {appId === "dress" && (
          <div className="hgShellSettings">
            <small>我的头像</small>
            <div className="hgDressAvatarCard">
              <div className="hgDressAvatarPreview">
                {s.human?.avatar ? (
                  <img src={s.human.avatar} alt="我的头像" />
                ) : (
                  <Avatar look={s.human.look} src={s.human.avatar || ""} />
                )}
              </div>
              <div className="hgDressAvatarBtns">
                <label className="hgGlassBtn hgImgPickBtn">
                  上传头像
                  <input type="file" accept="image/*" onChange={handleAvatarPick} />
                </label>
                {s.human?.avatar && (
                  <button
                    type="button"
                    className="hgGlassBtn"
                    onClick={() => {
                      patch({ human: { ...s.human, avatar: "" } });
                      tell?.("已恢复默认头像");
                    }}
                  >
                    清除
                  </button>
                )}
              </div>
            </div>

            <small>主题颜色（影响全局，默认淡紫色）</small>
            <div className="hgThemeGridFive">
              {Object.entries(PHONE_THEMES).map(([key, meta]) => {
                const active = !s.phoneCustomColor && phoneTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={"hgGlassBtn hgThemePresetBtn" + (active ? " on" : "")}
                    onClick={() => patch({ phoneTheme: key, phoneCustomColor: "" })}
                  >
                    <i className="hgSwatch" style={{ background: meta.tint }} />
                    <span>{meta.name}</span>
                  </button>
                );
              })}
            </div>

            <small>自定义色卡</small>
            <div className="hgCustomColorRow">
              <input
                type="color"
                className="hgColorNative"
                aria-label="选择自定义主题颜色"
                value={isHex(customHex) ? customHex : "#c9b8e8"}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomHex(val);
                  patch({ phoneCustomColor: val });
                }}
              />
              <input
                type="text"
                className="hgSettingInput hgHexInput"
                maxLength={7}
                placeholder="#c9b8e8"
                value={customHex}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setCustomHex(val);
                  if (isHex(val)) patch({ phoneCustomColor: val });
                }}
              />
              {s.phoneCustomColor && (
                <button
                  type="button"
                  className="hgGlassBtn hgMiniChatBtn"
                  onClick={() => {
                    setCustomHex("#c9b8e8");
                    patch({ phoneTheme: "lavender", phoneCustomColor: "" });
                  }}
                >
                  恢复淡紫
                </button>
              )}
            </div>

            <small>主题质感（默认毛玻璃）</small>
            <div className="hgThemeGrid">
              {Object.entries(PHONE_MATERIALS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={"hgGlassBtn" + (phoneMaterial === key ? " on" : "")}
                  onClick={() => patch({ phoneMaterial: key })}
                >
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <small>聊天显示偏好</small>
            <div className="hgPrefList">
              {[
                ["multiBubble", "多气泡回复（1～5句，无末尾句号）"],
                ["showThought", "显示思考过程（第一人称中文）"],
                ["showTokens", "显示消耗 Token"],
                ["showTimestamp", "显示消息时间戳"],
              ].map(([key, label]) => (
                <label key={key} className="hgPrefRow">
                  <input
                    type="checkbox"
                    checked={!!prefs[key]}
                    onChange={() => togglePref(key)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {appId === "mailbox" && (
          <div className="hgShellTabs">
            {[
              ["system", "系统信件"],
              ["bot", "小机来信"],
              ["neighbor", "邻居来信"],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={"hgGlassBtn" + (mailTab === k ? " on" : "")}
                onClick={() => setMailTab(k)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {appId === "album" && (
          <div className="hgAlbumWrap">
            {!(s.album || []).length ? (
              <div className="hgShellNote">
                相册还是空的。小机在聊天或朋友圈生成的图片会自动收进这里
              </div>
            ) : (
              <div className="hgAlbumGrid">
                {(s.album || []).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="hgAlbumItem"
                    onClick={() => setPreviewPhoto(p)}
                  >
                    <img src={p.url} alt={p.prompt || "生成图片"} />
                    <span className="hgAlbumTag">
                      {p.source === "moment" ? "朋友圈" : "聊天"}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {previewPhoto && (
              <div className="hgModalMask" onClick={() => setPreviewPhoto(null)}>
                <div className="hgGlassCard hgModalBox" onClick={(e) => e.stopPropagation()}>
                  <div className="hgPhoneTopBar">
                    <b>{previewPhoto.botName || "小机"} · {previewPhoto.source === "moment" ? "朋友圈" : "聊天"}</b>
                    <button type="button" className="hgGlassBtn hgIconOnly" onClick={() => setPreviewPhoto(null)}>
                      <I n="close" size={16} />
                    </button>
                  </div>
                  <img src={previewPhoto.url} alt={previewPhoto.prompt || "预览"} className="hgAlbumPreviewImg" />
                  {previewPhoto.prompt && (
                    <p className="hgAlbumPrompt">{previewPhoto.prompt}</p>
                  )}
                  <button
                    type="button"
                    className="hgGlassBtn full"
                    onClick={() => removePhoto(previewPhoto.id)}
                  >
                    从相册删除
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {appId === "forum" && <ForumModule ctx={ctx} />}
        {appId === "memo" && <MemoModule ctx={ctx} />}
        {appId === "diary" && <DiaryModule ctx={ctx} />}
        {appId === "memory" && <MemoryWorldbookModule ctx={ctx} />}
        {appId === "music" && <MusicModule ctx={ctx} />}
        {appId === "recorder" && <RecorderModule ctx={ctx} />}
        {appId === "anniversary" && <AnniversaryModule ctx={ctx} />}

        {appId === "settings" && (
          <div className="hgShellSettings">
            <small>生图接口（留空默认复用聊天 API 地址）</small>
            <input
              className="hgSettingInput"
              placeholder={s.api?.url || "https://example.com/v1"}
              value={s.imageApi?.url || ""}
              onChange={(e) => patch({ imageApi: { ...(s.imageApi || {}), url: e.target.value.trim() } })}
            />
            <input
              className="hgSettingInput"
              placeholder="生图模型名（默认 gpt-image-1）"
              value={s.imageApi?.model || ""}
              onChange={(e) => patch({ imageApi: { ...(s.imageApi || {}), model: e.target.value.trim() } })}
            />
            <small>
              小机朋友圈带图概率：{Math.round((s.momentImageChance ?? 0.35) * 100)}%
            </small>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={Math.round((s.momentImageChance ?? 0.35) * 100)}
              onChange={(e) => patch({ momentImageChance: Number(e.target.value) / 100 })}
            />
            <small>语音接口（留空默认复用聊天 API 地址）</small>
            <input
              className="hgSettingInput"
              placeholder={s.api?.url || "https://example.com/v1"}
              value={s.voiceApi?.url || ""}
              onChange={(e) => patch({ voiceApi: { ...(s.voiceApi || {}), url: e.target.value.trim() } })}
            />
            <input
              className="hgSettingInput"
              placeholder="语音模型（默认 tts-1）"
              value={s.voiceApi?.model || ""}
              onChange={(e) => patch({ voiceApi: { ...(s.voiceApi || {}), model: e.target.value.trim() } })}
            />
            <small>聊天时小机留录音概率：{Math.round((s.recordChance ?? 0.2) * 100)}%</small>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={Math.round((s.recordChance ?? 0.2) * 100)}
              onChange={(e) => patch({ recordChance: Number(e.target.value) / 100 })}
            />
            <small>后续在这里挂载：其余本地工具开关、默认模型、离开提醒（20/40/60/120 分钟）</small>
            <button
              type="button"
              className="hgGlassBtn full"
              onClick={() => setPanel("settings")}
            >
              打开小镇总设置
            </button>
          </div>
        )}

        {appId === "wish" && (
          <div className="hgShellNote">
            {isAdmin
              ? "当前为 ID000000 许愿收件箱视图：后续只展示收到的反馈卡片，回复会进入对方「系统信件」"
              : "提交后将统一汇总至 ID000000 许愿板，官方回复会进入「系统信件」"}
          </div>
        )}

        {!["album", "forum", "memo", "diary", "recorder", "anniversary"].includes(appId) && (
          <div className="hgShellNote">
            框架已就位，内部功能我们按板块慢慢接进来
          </div>
        )}
      </section>
    </main>
  );
}
