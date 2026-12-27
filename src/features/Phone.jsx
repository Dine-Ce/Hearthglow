import React, { useEffect, useState } from "react";
import { I } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
import { PHONE_APPS, PHONE_THEMES } from "../state.js";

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
          // 拒绝对定位授权时保持兜底显示，不弹打扰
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
    forum: "M12 20.5c-4.5-3.2-8-6.4-8-10.3a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 3.9-3.5 7.1-8 10.3z",
    memo: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 5h6m-6 4h6m-6 4h4",
    diary: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4zm3 4h7m-7 4h5",
    dress: "M9 4l3 2 3-2 4 4-3 3-2-2v11H10V9L8 11 5 8l4-4z",
    memory: "M12 3a6 6 0 0 0-4 10.5V16h8v-2.5A6 6 0 0 0 12 3zm-3 16h6m-5 2h4",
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

export function PhoneHome({ ctx, onOpenChat, onOpenApp }) {
  const { s, a, patch, setPage, setPanel } = ctx;
  const [now, setNow] = useState(() => new Date());
  const temp = useLocalTemperature();
  const phoneTheme = Object.hasOwn(PHONE_THEMES, s.phoneTheme) ? s.phoneTheme : "lavender";
  const botId = /^H_\d{6}$/.test(a.botId || "") ? a.botId : "H_000000";

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const { time, date, week } = formatClock(now);
  const gridApps = PHONE_APPS.filter((app) =>
    ["messages", "forum", "memo", "diary", "dress", "memory", "music", "recorder", "anniversary", "wish"].includes(app.id),
  );
  const dockApps = PHONE_APPS.filter((app) =>
    ["messages", "mailbox", "settings"].includes(app.id),
  );

  function launch(appId) {
    if (appId === "messages") return onOpenChat();
    if (appId === "dress") return setPage("dress");
    if (appId === "memory") return setPanel("memoryImport");
    onOpenApp(appId);
  }

  return (
    <main className={`hgPhone phone-theme-${phoneTheme}`}>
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
        <div className="hgThemeDots" role="group" aria-label="切换液态玻璃色系">
          {Object.entries(PHONE_THEMES).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              className={"hgThemeDot" + (phoneTheme === key ? " on" : "")}
              style={{ background: meta.tint }}
              title={meta.name}
              aria-label={meta.name}
              onClick={() => patch({ phoneTheme: key })}
            />
          ))}
        </div>
      </div>

      {/* 时间与天气液态玻璃主卡片 */}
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
      </section>

      {/* 小机状态卡（展示 H_000000 编号） */}
      <section className="hgGlassCard hgBotMiniCard">
        <div className="hgBotAvatarGlass">
          <Avatar look={a.look} />
        </div>
        <div className="hgBotMiniText">
          <div className="hgBotNameRow">
            <b>{a.name || "未命名小机"}</b>
            <span className="hgBotIdPill">{botId}</span>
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

      {/* 桌面 App 液态玻璃图标网格 */}
      <section className="hgAppGrid" aria-label="小手机应用">
        {gridApps.map((app) => (
          <button
            key={app.id}
            type="button"
            className="hgAppItem"
            onClick={() => launch(app.id)}
          >
            <span className="hgAppIcon">
              <AppGlyph id={app.id} />
            </span>
            <span className="hgAppLabel">{app.name}</span>
          </button>
        ))}
      </section>

      {/* 底部液态玻璃 Dock 栏 */}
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
  const { s, patch, setPanel } = ctx;
  const app = PHONE_APPS.find((x) => x.id === appId) || PHONE_APPS[0];
  const phoneTheme = Object.hasOwn(PHONE_THEMES, s.phoneTheme) ? s.phoneTheme : "lavender";
  const [mailTab, setMailTab] = useState("system");

  return (
    <main className={`hgPhone phone-theme-${phoneTheme}`}>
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

        {appId === "settings" && (
          <div className="hgShellSettings">
            <small>液态玻璃色系</small>
            <div className="hgThemeGrid">
              {Object.entries(PHONE_THEMES).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  className={"hgGlassBtn" + (phoneTheme === key ? " on" : "")}
                  onClick={() => patch({ phoneTheme: key })}
                >
                  <i className="hgSwatch" style={{ background: meta.tint }} />
                  <span>{meta.name}</span>
                </button>
              ))}
            </div>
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
            提交后将统一汇总至 ID000000 许愿板，官方回复会进入「系统信件」
          </div>
        )}

        <div className="hgShellNote">
          框架已就位，内部功能马上逐步接进来
        </div>
      </section>
    </main>
  );
}
