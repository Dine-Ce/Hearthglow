import React, { useState } from "react";
import { fetchModels, makeId } from "../state.js";
import { Account } from "./Account.jsx";
import { requestNativeNotifyPermission, cancelAwayNotifications } from "../lib/nativeNotify.js";

const PROVIDER_KEYS_STORAGE = "hearthglow.provider_keys.v1";

function loadProviderKeys() {
  try {
    return JSON.parse(localStorage.getItem(PROVIDER_KEYS_STORAGE) || "{}");
  } catch {
    return {};
  }
}

function saveProviderKeys(map) {
  try {
    localStorage.setItem(PROVIDER_KEYS_STORAGE, JSON.stringify(map));
  } catch {
    // ignore
  }
}

const LOCAL_TOOLS = [
  { key: "imageGen", name: "图像生成", desc: "接入画图 AI，在聊天/朋友圈生成图片", perm: null },
  { key: "browser", name: "浏览器联网", desc: "允许小机联网搜索实时信息", perm: null },
  { key: "timeTemp", name: "时间与温度", desc: "读取设备当前时间、日期与本地温度", perm: "location" },
  { key: "call", name: "主动来电", desc: "聊天情绪到位时小机可主动发起语音来电", perm: "microphone" },
  { key: "clipboard", name: "剪贴板读写", desc: "允许读取或往剪贴板写入小纸条", perm: "clipboard" },
  { key: "tts", name: "文字转语音", desc: "用于录音机留声与语音通话朗读", perm: null },
  { key: "calculator", name: "计算器", desc: "日常算账与数值计算", perm: null },
  { key: "screenTime", name: "屏幕使用时长", desc: "查看今日应用使用统计（需安卓使用情况权限）", perm: "usage" },
  { key: "location", name: "当前位置", desc: "读取所在位置用于天气与陪伴互动", perm: "location" },
  { key: "diary", name: "日记", desc: "允许小机悄悄写私房日记", perm: null },
  { key: "moments", name: "朋友圈", desc: "允许小机发朋友圈与互动", perm: null },
  { key: "memo", name: "备忘录", desc: "允许小机记录备忘录", perm: null },
  { key: "anniversary", name: "纪念日", desc: "允许小机记录与提醒纪念日", perm: null },
  { key: "listenTogether", name: "一起听（识别歌词）", desc: "播放音乐时同步识别歌词陪你听歌", perm: null },
  { key: "forum", name: "Heart 论坛", desc: "允许小机在小镇论坛发帖和回帖", perm: null },
  { key: "mail", name: "信箱", desc: "允许小机写信、回信与离开后寄信", perm: null },
  { key: "appControl", name: "应用控制", desc: "允许小机查看和修改 App 里的记录、设置与用法", perm: "appControl" },
];

const DEFAULT_MODEL_SLOTS = [
  { key: "chat", name: "对话默认模型", placeholder: "留空则用当前接口模型" },
  { key: "image", name: "图像生成模型", placeholder: "默认 gpt-image-1（留空复用对话模型）" },
  { key: "tts", name: "语音合成模型", placeholder: "默认 tts-1（留空复用对话模型）" },
  { key: "search", name: "联网搜索模型", placeholder: "留空复用对话模型" },
  { key: "notify", name: "离开提醒与写信模型", placeholder: "留空复用对话模型" },
  { key: "summary", name: "记忆与摘要压缩模型", placeholder: "留空复用对话模型" },
];

export function SettingsModule({ ctx }) {
  const { s, patch, secret, setSecret, setPanel, tell } = ctx;
  const [section, setSection] = useState(null); // null | providers | tools | models | notify | cloud
  const [pName, setPName] = useState("");
  const [pUrl, setPUrl] = useState("");
  const [pKey, setPKey] = useState("");
  const [fetchingId, setFetchingId] = useState(null);
  const [providerKeys, setProviderKeys] = useState(loadProviderKeys);
  const [mcpName, setMcpName] = useState("");
  const [mcpUrl, setMcpUrl] = useState("");

  const providers = s.providers || [];
  const te = s.toolsEnabled || {};
  const dm = s.defaultModels || {};
  const ns = s.notifySettings || {
    asked: false,
    enabled: false,
    tiers: { 20: true, 40: true, 60: true, 120: true },
  };

  const allModels = [
    ...new Set([
      s.api?.model,
      ...providers.flatMap((p) => p.models || []),
    ].filter(Boolean)),
  ];

  function addProvider(e) {
    e.preventDefault();
    const name = pName.trim() || `供应商 ${providers.length + 1}`;
    const url = pUrl.trim();
    if (!url) return tell?.("请填写 API Base URL");
    const id = makeId("prov");
    const next = [...providers, { id, name, url, models: [], active: providers.length === 0 }];
    patch({ providers: next });
    if (pKey.trim()) {
      const nextKeys = { ...providerKeys, [id]: pKey.trim() };
      setProviderKeys(nextKeys);
      saveProviderKeys(nextKeys);
    }
    if (providers.length === 0) {
      patch({ api: { ...(s.api || {}), url } });
      if (pKey.trim()) setSecret?.(pKey.trim());
    }
    setPName("");
    setPUrl("");
    setPKey("");
    tell?.(`已添加供应商：${name}`);
  }

  function activateProvider(p) {
    const next = providers.map((x) => ({ ...x, active: x.id === p.id }));
    patch({
      providers: next,
      api: { ...(s.api || {}), url: p.url, model: p.models?.[0] || s.api?.model || "" },
    });
    const k = providerKeys[p.id];
    if (k) setSecret?.(k);
    tell?.(`已切换当前供应商为 ${p.name}`);
  }

  function deleteProvider(id) {
    const next = providers.filter((x) => x.id !== id);
    patch({ providers: next });
    const nextKeys = { ...providerKeys };
    delete nextKeys[id];
    setProviderKeys(nextKeys);
    saveProviderKeys(nextKeys);
    tell?.("已删除供应商");
  }

  async function loadProviderModels(p) {
    const key = providerKeys[p.id] || secret;
    if (!key?.trim()) return tell?.("先为这个供应商填写 API Key");
    setFetchingId(p.id);
    try {
      const list = await fetchModels(p.url, key);
      patch({
        providers: providers.map((x) => (x.id === p.id ? { ...x, models: list.slice(0, 100) } : x)),
      });
      tell?.(`拉取到 ${list.length} 个模型`);
    } catch (err) {
      tell?.(err.message || "拉取模型失败");
    } finally {
      setFetchingId(null);
    }
  }

  async function requestToolPerm(perm) {
    if (perm === "location") {
      if (!navigator.geolocation) return tell?.("当前环境不支持定位");
      navigator.geolocation.getCurrentPosition(
        () => tell?.("定位权限已授权"),
        () => tell?.("定位权限被拒绝，可在系统设置里开启"),
        { timeout: 6000 },
      );
      return;
    }
    if (perm === "microphone") {
      if (!navigator.mediaDevices?.getUserMedia) return tell?.("当前环境不支持麦克风授权");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        tell?.("麦克风权限已授权");
      } catch {
        tell?.("麦克风权限被拒绝，可在系统设置里开启");
      }
      return;
    }
    if (perm === "clipboard") {
      if (!navigator.clipboard) return tell?.("当前环境不支持剪贴板接口");
      try {
        await navigator.clipboard.readText();
        tell?.("剪贴板读写权限已可用");
      } catch {
        tell?.("剪贴板权限需在交互时或系统设置中授予");
      }
      return;
    }
    if (perm === "usage") {
      tell?.("屏幕使用时长需在安卓系统「使用情况访问权限」中手动授予");
      return;
    }
    if (perm === "appControl") {
      tell?.("应用控制已开启：小机可查看并修改 App 内记录与设置");
    }
  }

  async function requestNotifyPermission() {
    const granted = await requestNativeNotifyPermission();
    patch({ notifySettings: { ...ns, asked: true, enabled: granted } });
    if (!granted) cancelAwayNotifications();
    tell?.(granted ? "通知权限已开启（退后台也会按档位提醒）" : "已拒绝通知权限，提醒保持关闭");
  }

  if (!section) {
    const enabledToolsCount = LOCAL_TOOLS.filter((t) => te[t.key]).length;
    const activeTiers = [20, 40, 60, 120].filter((m) => ns.tiers?.[m]).length;
    const sections = [
      {
        id: "providers",
        title: "供应商与 API / 模型",
        sub: `已配置 ${providers.length} 个供应商 · 当前：${s.api?.model || "未选模型"}`,
      },
      {
        id: "tools",
        title: "本地工具与权限",
        sub: `已开启 ${enabledToolsCount}/${LOCAL_TOOLS.length} 项工具与权限`,
      },
      {
        id: "mcp",
        title: "MCP 服务",
        sub: `已配置 ${(s.mcpServers || []).length} 个 MCP（在对话加号里勾选启用）`,
      },
      {
        id: "models",
        title: "默认模型配置",
        sub: "对话、生图、语音、联网、通知等分场景模型",
      },
      {
        id: "notify",
        title: "通知与离开提醒",
        sub: ns.enabled ? `已开启 · ${activeTiers} 个离开档位` : "未开启（可设置 20/40/60/120 分钟）",
      },
      {
        id: "cloud",
        title: "云端账号与存档",
        sub: "登录状态与云端存档同步",
      },
    ];
    return (
      <div className="hgModStack">
        {sections.map((item) => (
          <button
            key={item.id}
            type="button"
            className="hgModCard hgSetGroupBtn"
            onClick={() => setSection(item.id)}
          >
            <span className="hgSetGroupText">
              <b>{item.title}</b>
              <small>{item.sub}</small>
            </span>
            <span className="hgSetArrow">›</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="hgModStack">
      <div className="hgModHead">
        <button type="button" className="hgMiniDelBtn" onClick={() => setSection(null)}>
          ← 返回设置目录
        </button>
      </div>

      {section === "providers" && (
        <>
          <form className="hgModCard" onSubmit={addProvider}>
            <b>添加新供应商</b>
            <input
              className="hgSettingInput"
              placeholder="供应商名称（如 OpenAI / 中转站 / DeepSeek）"
              value={pName}
              onChange={(e) => setPName(e.target.value)}
            />
            <input
              className="hgSettingInput"
              placeholder="API 地址（如 https://api.example.com/v1）"
              value={pUrl}
              onChange={(e) => setPUrl(e.target.value)}
            />
            <input
              type="password"
              className="hgSettingInput"
              placeholder="API Key（仅保存在本机，不进云端存档）"
              value={pKey}
              onChange={(e) => setPKey(e.target.value)}
            />
            <button type="submit" className="hgGlassBtn on full">
              ＋ 添加供应商
            </button>
          </form>

          <div className="hgModCard">
            <b>快捷接口设置（生图 / 语音独立地址）</b>
            <small>生图接口（留空复用当前聊天地址）</small>
            <input
              className="hgSettingInput"
              placeholder={s.api?.url || "https://example.com/v1"}
              value={s.imageApi?.url || ""}
              onChange={(e) => patch({ imageApi: { ...(s.imageApi || {}), url: e.target.value.trim() } })}
            />
            <small>语音接口（留空复用当前聊天地址）</small>
            <input
              className="hgSettingInput"
              placeholder={s.api?.url || "https://example.com/v1"}
              value={s.voiceApi?.url || ""}
              onChange={(e) => patch({ voiceApi: { ...(s.voiceApi || {}), url: e.target.value.trim() } })}
            />
            <small>语音音色（如 alloy / nova 或自定义音色 ID）</small>
            <input
              className="hgSettingInput"
              placeholder="alloy"
              value={s.voiceApi?.voice || ""}
              onChange={(e) => patch({ voiceApi: { ...(s.voiceApi || {}), voice: e.target.value.trim() } })}
            />
          </div>

          {providers.map((p) => (
            <article key={p.id} className="hgModCard">
              <div className="hgModHead">
                <b>{p.name}{p.active ? "（当前）" : ""}</b>
                <div className="hgModMiniBtns">
                  <button type="button" className="hgMiniDelBtn" onClick={() => activateProvider(p)}>
                    设为当前
                  </button>
                  <button
                    type="button"
                    className="hgMiniDelBtn"
                    disabled={fetchingId === p.id}
                    onClick={() => loadProviderModels(p)}
                  >
                    {fetchingId === p.id ? "拉取中…" : "拉取模型"}
                  </button>
                  <button
                    type="button"
                    className="hgMiniDelBtn"
                    style={{ color: "#d94b4b", borderColor: "#e58282" }}
                    onClick={() => deleteProvider(p.id)}
                  >
                    删除
                  </button>
                </div>
              </div>
              <small style={{ opacity: 0.78, wordBreak: "break-all" }}>{p.url}</small>
              <input
                type="password"
                className="hgSettingInput"
                placeholder="填写或更新此供应商 API Key"
                value={providerKeys[p.id] || ""}
                onChange={(e) => {
                  const nextKeys = { ...providerKeys, [p.id]: e.target.value };
                  setProviderKeys(nextKeys);
                  saveProviderKeys(nextKeys);
                  if (p.active) setSecret?.(e.target.value);
                }}
              />
              {(p.models || []).length > 0 && (
                <small style={{ opacity: 0.8 }}>
                  已拉取 {p.models.length} 个模型（可在「默认模型配置」里直接选择）
                </small>
              )}
            </article>
          ))}
        </>
      )}

      {section === "tools" && (
        <>
          <div className="hgShellNote">
            开启工具后，小机可在聊天和日常互动中按权限调用对应能力；涉及系统权限的项目可点击「授权」
          </div>
          {LOCAL_TOOLS.map((tool) => {
            const on = Boolean(te[tool.key]);
            return (
              <div key={tool.key} className="hgModCard">
                <div className="hgModHead">
                  <label className="hgPrefRow" style={{ flex: 1, margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) =>
                        patch({ toolsEnabled: { ...te, [tool.key]: e.target.checked } })
                      }
                    />
                    <span>
                      <b>{tool.name}</b>
                    </span>
                  </label>
                  {tool.perm && (
                    <button
                      type="button"
                      className="hgMiniDelBtn"
                      onClick={() => requestToolPerm(tool.perm)}
                    >
                      授权
                    </button>
                  )}
                </div>
                <small style={{ opacity: 0.78 }}>{tool.desc}</small>
              </div>
            );
          })}
          <div className="hgModCard">
            <small>小机朋友圈带图概率：{Math.round((s.momentImageChance ?? 0.35) * 100)}%</small>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={Math.round((s.momentImageChance ?? 0.35) * 100)}
              onChange={(e) => patch({ momentImageChance: Number(e.target.value) / 100 })}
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
          </div>
        </>
      )}

      {section === "mcp" && (
        <>
          <form
            className="hgModCard"
            onSubmit={(e) => {
              e.preventDefault();
              const name = mcpName.trim();
              const url = mcpUrl.trim();
              if (!name) return tell?.("请输入 MCP 名称");
              const server = { id: makeId("mcp"), name: name.slice(0, 40), url: url.slice(0, 1024), enabled: true };
              patch({ mcpServers: [...(s.mcpServers || []), server] });
              setMcpName("");
              setMcpUrl("");
              tell?.(`已添加 MCP：${server.name}`);
            }}
          >
            <b>添加 MCP 服务</b>
            <input
              className="hgSettingInput"
              placeholder="MCP 名称（如 galatea-garden）"
              value={mcpName}
              onChange={(e) => setMcpName(e.target.value)}
            />
            <input
              className="hgSettingInput"
              placeholder="服务地址（可选）"
              value={mcpUrl}
              onChange={(e) => setMcpUrl(e.target.value)}
            />
            <button type="submit" className="hgGlassBtn on full">
              ＋ 添加 MCP
            </button>
          </form>
          {!(s.mcpServers || []).length ? (
            <div className="hgShellNote">还没有配置 MCP 服务，添加后可在对话左下角加号里按角色单独勾选</div>
          ) : (
            (s.mcpServers || []).map((m) => (
              <div key={m.id} className="hgModCard">
                <div className="hgModHead">
                  <label className="hgPrefRow" style={{ flex: 1, margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={m.enabled !== false}
                      onChange={(e) =>
                        patch({
                          mcpServers: (s.mcpServers || []).map((x) =>
                            x.id === m.id ? { ...x, enabled: e.target.checked } : x,
                          ),
                        })
                      }
                    />
                    <span><b>{m.name}</b></span>
                  </label>
                  <button
                    type="button"
                    className="hgMiniDelBtn"
                    style={{ color: "#d94b4b", borderColor: "#e58282" }}
                    onClick={() => {
                      patch({ mcpServers: (s.mcpServers || []).filter((x) => x.id !== m.id) });
                      tell?.(`已删除 MCP：${m.name}`);
                    }}
                  >
                    删除
                  </button>
                </div>
                {m.url && <small style={{ opacity: 0.75, wordBreak: "break-all" }}>{m.url}</small>}
              </div>
            ))
          )}
        </>
      )}

      {section === "models" && (
        <div className="hgModCard">
          <b>各场景默认模型（留空自动沿用对话模型）</b>
          {DEFAULT_MODEL_SLOTS.map((slot) => (
            <div key={slot.key} className="hgStack" style={{ gap: 4 }}>
              <small>{slot.name}</small>
              <input
                className="hgSettingInput"
                list="hgAllModelsList"
                placeholder={slot.placeholder}
                value={dm[slot.key] || ""}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  const nextDm = { ...dm, [slot.key]: val };
                  const extra = {};
                  if (slot.key === "chat" && val) extra.api = { ...(s.api || {}), model: val };
                  if (slot.key === "image") extra.imageApi = { ...(s.imageApi || {}), model: val };
                  if (slot.key === "tts") extra.voiceApi = { ...(s.voiceApi || {}), model: val };
                  patch({ defaultModels: nextDm, ...extra });
                }}
              />
            </div>
          ))}
          <datalist id="hgAllModelsList">
            {allModels.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>
      )}

      {section === "notify" && (
        <div className="hgModCard">
          <b>离开 App 通知提醒</b>
          <small style={{ opacity: 0.8 }}>
            按小机人设、离开时长和对话模型生成横幅标题与详情文案；离开越久情绪越浓。60 分钟和 120 分钟档位会自动拉起信箱写信并提醒。多小机家庭随机抽一位出场，不会同一时间叠弹。
          </small>
          <label className="hgPrefRow">
            <input
              type="checkbox"
              checked={Boolean(ns.enabled)}
              onChange={(e) => {
                if (e.target.checked) requestNotifyPermission();
                else patch({ notifySettings: { ...ns, asked: true, enabled: false } });
              }}
            />
            <span>开启离开提醒与横幅通知</span>
          </label>
          <small>触发档位</small>
          <div className="hgThemeGrid">
            {[
              [20, "20 分钟 · 轻念"],
              [40, "40 分钟 · 催归"],
              [60, "60 分钟 · 写信+通知"],
              [120, "120 分钟 · 浓情长信+通知"],
            ].map(([mins, label]) => {
              const active = Boolean(ns.tiers?.[mins]);
              return (
                <button
                  key={mins}
                  type="button"
                  className={"hgGlassBtn" + (active ? " on" : "")}
                  onClick={() =>
                    patch({
                      notifySettings: {
                        ...ns,
                        tiers: { ...(ns.tiers || {}), [mins]: !active },
                      },
                    })
                  }
                >
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {section === "cloud" && (
        <div className="hgModCard">
          <Account ctx={ctx} />
        </div>
      )}
    </div>
  );
}
