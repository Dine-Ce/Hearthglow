import React, { useEffect, useRef, useState } from "react";
import { I } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
import {
  PHONE_THEMES,
  PHONE_MATERIALS,
  buildThemeStyle,
  complete,
  generateImage,
  synthesizeSpeech,
  describeLook,
  freshLook,
  nextBotId,
  nextCottageId,
  restoreConversationWindow,
} from "../state.js";
import { Companion, Api, MemoryFields } from "./Forms.jsx";
import { lookupIdentity } from "../supabase.js";
import { webSearch, writeClipboardText, readClipboardText } from "../lib/tools.js";

const EFFORT_LABELS = {
  default: "默认",
  low: "低",
  medium: "中",
  high: "高",
};

const BOT_TOOLS = [
  { key: "browser", name: "联网搜索" },
  { key: "imageGen", name: "图像生成" },
  { key: "memo", name: "备忘录" },
  { key: "diary", name: "日记" },
  { key: "recorder", name: "录音机" },
  { key: "anniversary", name: "纪念日" },
  { key: "mail", name: "信箱" },
  { key: "call", name: "主动来电" },
  { key: "clipboard", name: "剪贴板" },
];

function getBotTools(s, a) {
  return { ...(s.toolsEnabled || {}), ...(a.toolsEnabled || {}) };
}

function makeId(prefix = "m") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatShortTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function splitBubbles(text) {
  const parts = String(text || "")
    .split(/\n{2,}|\n/)
    .map((x) => x.trim().replace(/[。．]+$/g, ""))
    .filter(Boolean);
  return parts.length ? parts : [String(text || "").trim()];
}

function parseBotReply(raw) {
  let quote = null;
  let imagePrompt = "";
  let memo = "";
  let diary = null;
  let recordText = "";
  let anniversary = null;
  let mail = null;
  let callOpening = "";
  let searchQuery = "";
  let clipboardWrite = "";
  let clipboardRead = false;
  let text = String(raw || "").trim();
  const m = text.match(/^\[\[QUOTE:([^\]]{1,160})\]\]\s*/);
  if (m) {
    quote = { id: "", role: "user", content: m[1].trim() };
    text = text.slice(m[0].length).trim();
  }
  const imgMatch = text.match(/\[\[IMAGE:([^\]]{1,600})\]\]/);
  if (imgMatch) {
    imagePrompt = imgMatch[1].trim();
    text = text.replace(imgMatch[0], "").trim();
  }
  const memoMatch = text.match(/\[\[MEMO:([^\]]{1,1000})\]\]/);
  if (memoMatch) {
    memo = memoMatch[1].trim();
    text = text.replace(memoMatch[0], "").trim();
  }
  const diaryMatch = text.match(/\[\[DIARY:([^\]]{1,2000})\]\]/);
  if (diaryMatch) {
    const rawD = diaryMatch[1].trim();
    const bar = rawD.indexOf("|");
    diary = bar > 0
      ? { title: rawD.slice(0, bar).trim(), content: rawD.slice(bar + 1).trim() }
      : { title: "", content: rawD };
    text = text.replace(diaryMatch[0], "").trim();
  }
  const recMatch = text.match(/\[\[RECORD:([^\]]{1,600})\]\]/);
  if (recMatch) {
    recordText = recMatch[1].trim();
    text = text.replace(recMatch[0], "").trim();
  }
  const annMatch = text.match(/\[\[ANNIVERSARY:([^\]]{1,400})\]\]/);
  if (annMatch) {
    const parts = annMatch[1].split("|").map((x) => x.trim());
    if (parts[0] && parts[1]) {
      anniversary = { date: parts[0], title: parts[1], note: parts[2] || "" };
    }
    text = text.replace(annMatch[0], "").trim();
  }
  const mailMatch = text.match(/\[\[MAIL:([^\]]{1,2000})\]\]/);
  if (mailMatch) {
    const rawM = mailMatch[1].trim();
    const bar = rawM.indexOf("|");
    mail = bar > 0
      ? { subject: rawM.slice(0, bar).trim(), content: rawM.slice(bar + 1).trim() }
      : { subject: "", content: rawM };
    text = text.replace(mailMatch[0], "").trim();
  }
  const callMatch = text.match(/\[\[CALL:([^\]]{1,400})\]\]/);
  if (callMatch) {
    callOpening = callMatch[1].trim();
    text = text.replace(callMatch[0], "").trim();
  }
  const searchMatch = text.match(/\[\[SEARCH:([^\]]{1,160})\]\]/);
  if (searchMatch) {
    searchQuery = searchMatch[1].trim();
    text = text.replace(searchMatch[0], "").trim();
  }
  const clipWriteMatch = text.match(/\[\[CLIPBOARD:([^\]]{1,1000})\]\]/);
  if (clipWriteMatch) {
    clipboardWrite = clipWriteMatch[1].trim();
    text = text.replace(clipWriteMatch[0], "").trim();
  }
  if (/\[\[READ_CLIPBOARD\]\]/.test(text)) {
    clipboardRead = true;
    text = text.replace(/\[\[READ_CLIPBOARD\]\]/g, "").trim();
  }
  return { text, quote, imagePrompt, memo, diary, recordText, anniversary, mail, callOpening, searchQuery, clipboardWrite, clipboardRead };
}

function extractHtmlBlocks(content) {
  const str = String(content || "");
  const re = /```(html|svg)\s*([\s\S]*?)```/gi;
  const blocks = [];
  let last = 0;
  let m;
  while ((m = re.exec(str))) {
    if (m.index > last) {
      const before = str.slice(last, m.index).trim();
      if (before) blocks.push({ kind: "text", content: before });
    }
    const lang = m[1].toLowerCase();
    const code = m[2].trim();
    const html = lang === "svg"
      ? `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:flex;align-items:center;justify-content:center;background:transparent;}</style></head><body>${code}</body></html>`
      : /^\s*<!doctype|^\s*<html/i.test(code)
        ? code
        : `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:8px;font-family:-apple-system,sans-serif;box-sizing:border-box;background:transparent;}</style></head><body>${code}</body></html>`;
    blocks.push({ kind: "html", lang, code, html });
    last = re.lastIndex;
  }
  if (last < str.length) {
    const rest = str.slice(last).trim();
    if (rest) blocks.push({ kind: "text", content: rest });
  }
  return blocks.length ? blocks : [{ kind: "text", content: str }];
}

function HtmlArtCard({ code, html, lang }) {
  const [showCode, setShowCode] = useState(false);
  return (
    <div className="hgHtmlCard">
      <div className="hgHtmlHead">
        <span>{lang === "svg" ? "SVG 画作" : "HTML 画作"}</span>
        <button
          type="button"
          className="hgMiniDelBtn"
          onClick={(e) => {
            e.stopPropagation();
            setShowCode((v) => !v);
          }}
        >
          {showCode ? "看效果" : "看代码"}
        </button>
      </div>
      {showCode ? (
        <pre className="hgHtmlCode" onClick={(e) => e.stopPropagation()}>{code}</pre>
      ) : (
        <iframe
          title="小机画作"
          className="hgHtmlFrame"
          sandbox="allow-scripts"
          srcDoc={html}
        />
      )}
    </div>
  );
}

function buildSystemPrompt(s, a, includeMood) {
  const prefs = s.phonePrefs || {};
  const botMemories = s.memoryEnabled !== false
    ? (s.memories || []).filter((m) => m.botId === a.id)
    : [];
  const botMemoryText = botMemories
    .map((m) => (m.title ? `[${m.title}] ${m.content}` : m.content))
    .filter(Boolean)
    .join("\n");
  const blocks = [
    a.name ? `你的名字：${a.name}` : "",
    a.gender ? `你的性别：${a.gender}` : "",
    a.prompt,
    a.tone ? `【说话语气】\n${a.tone}` : "",
    a.appearance ? `【外貌设定】\n${a.appearance}` : "",
    a.extraPrompt ? `【其他提示词】\n${a.extraPrompt}` : "",
    a.contextSummary ? `【早前对话压缩摘要】\n${a.contextSummary}` : "",
    a.lastChat ? `最近一次聊天记录/摘要：\n${a.lastChat}` : "",
    a.memory?.persona || "",
    a.memory?.memory || "",
    a.memory?.summary || "",
    botMemoryText ? `【专属长期记忆】\n${botMemoryText}` : "",
    a.worldbook || "",
    `你的当前外观：${describeLook(a.look, a.name || "小机")}`,
    `对方的当前外观：${describeLook(s.human?.look, s.human?.name || "小镇居民")}`,
  ];
  if (includeMood && s.mood?.title) {
    blocks.push(
      `【对方此刻的状态/心情（仅触发这一次，自然融进回应即可，不要生硬复读）】\n标题：${s.mood.title}${s.mood.detail ? `\n详情：${s.mood.detail}` : ""}`,
    );
  }
  if (prefs.multiBubble !== false) {
    blocks.push(
      "【多气泡硬性要求】不显示末尾句号，每句话之间隔一行，禁止长篇大论，控制在1～5句（但主要还是看性格）。",
    );
  }
  if (prefs.showThought) {
    blocks.push(
      "【思考过程硬性要求】思考过程必须使用第一人称视角（我），全中文，禁止出现“用户”“您”这一类冷冰冰的词语；写思考过程的时候，你不知道对方会看到。",
    );
  }
  const te = getBotTools(s, a);
  const wbList = s.worldBooks || [];
  const selectedWbIds = Array.isArray(a.worldBookIds) ? a.worldBookIds : [];
  const activeBooks = selectedWbIds.length
    ? wbList.filter((w) => selectedWbIds.includes(w.id))
    : [];
  for (const wb of activeBooks) {
    const entriesText = (wb.entries || [])
      .map((en) => (en.keywords ? `[${en.keywords}] ${en.content}` : en.content))
      .filter(Boolean)
      .join("\n");
    if (entriesText) blocks.push(`【世界书：${wb.name}】\n${entriesText}`);
  }
  const activeMcps = (s.mcpServers || []).filter((m) => m.enabled !== false && (a.mcpIds || []).includes(m.id));
  if (activeMcps.length) {
    blocks.push(`【本角色已挂载 MCP】\n${activeMcps.map((m) => `- ${m.name}`).join("\n")}`);
  }
  if (te.memo !== false) {
    blocks.push(
      "如需记一条备忘录，可在回复里加 [[MEMO:内容]]。硬性要求：禁止使用全知视角，只写你自己看到的、想到的和你的真实想法。",
    );
  }
  if (te.diary !== false) {
    blocks.push(
      "在情绪波动较高或情感浓度较高的时候，你可以悄悄写一篇日记 [[DIARY:标题|正文]]。硬性要求：以第一视角、以为对方绝不会看、自己藏得很好的私房心事口吻写，禁止使用全知视角，绝不要在回复里提醒对方你写了日记。",
    );
  }
  if (te.recorder !== false) {
    blocks.push(
      "想给对方留一段语音录音时，可在回复里加 [[RECORD:想说的台词]]（不要每句都加，偶尔留一段就行）。",
    );
  }
  if (te.anniversary !== false) {
    blocks.push(
      "如需记录重要纪念日，可在回复里加 [[ANNIVERSARY:YYYY-MM-DD|标题|备注]]。",
    );
  }
  if (te.mail !== false) {
    blocks.push(
      "想给对方寄一封正经或撒娇的小镇信件时，可在回复里加 [[MAIL:主题|信件正文]]（偶尔情绪到了再寄，不要每轮都寄）。",
    );
  }
  if (te.call !== false) {
    blocks.push(
      "非常想直接听对方声音或突然想给对方打语音电话时，可在回复里加 [[CALL:接通后的第一句开场白]]（只在情绪到位时偶尔触发）。",
    );
  }
  if (te.browser !== false) {
    blocks.push(
      "需要查询实时或外部知识时，可在回复里加 [[SEARCH:简短关键词]]，系统会自动联网搜索并把摘要补充到结果里。",
    );
  }
  if (te.clipboard === true) {
    blocks.push(
      "想往对方手机剪贴板塞一张小纸条时，可在回复里加 [[CLIPBOARD:纸条内容]]；想读取剪贴板内容时可加 [[READ_CLIPBOARD]]。",
    );
  }
  blocks.push(
    "如需引用对方刚才某句话，可在回复最开头单独加 [[QUOTE:原话片段]]（平时不用强行加）。",
    "如需生成图片给对方看，可在回复里加 [[IMAGE:详细的画面描述]]（涉及你或对方时务必带上上述外观特征；有需要再画，不要每句都画）。",
    "如需用 HTML/CSS/SVG 代码画图、做贺卡或小动画给对方看，请直接输出 ```html 或 ```svg 代码块，前端会自动渲染成可预览画面。",
  );
  return blocks.filter(Boolean).join("\n\n").slice(0, 26000);
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      return reject(new Error("请选择图片文件"));
    }
    if (file.size > 4 * 1024 * 1024) {
      return reject(new Error("图片太大，请选 4MB 以内的图"));
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx2d = canvas.getContext("2d");
        ctx2d.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => reject(new Error("图片读取失败"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsDataURL(file);
  });
}

export function MessagesApp({ ctx, onBack }) {
  const { s, a, patch, editA, secret, tell, setPanel, session } = ctx;
  const phoneTheme = Object.hasOwn(PHONE_THEMES, s.phoneTheme) ? s.phoneTheme : "lavender";
  const phoneMaterial = Object.hasOwn(PHONE_MATERIALS, s.phoneMaterial) ? s.phoneMaterial : "frosted";
  const customStyle = buildThemeStyle(phoneTheme, s.phoneCustomColor || "");
  const prefs = s.phonePrefs || {
    multiBubble: true,
    showThought: true,
    showTokens: false,
    showTimestamp: true,
    showBotAvatar: true,
    showUserAvatar: true,
    showSenderName: true,
  };

  // tab: list | contacts | moments
  // view: tab | botChat | contactChat
  const [tab, setTab] = useState("list");
  const [view, setView] = useState("tab");
  const [activeContactId, setActiveContactId] = useState(null);

  // 心情状态编辑
  const [editingMood, setEditingMood] = useState(false);
  const [moodTitle, setMoodTitle] = useState(s.mood?.title || "");
  const [moodDetail, setMoodDetail] = useState(s.mood?.detail || "");

  // 聊天输入与操作状态
  const [text, setText] = useState("");
  const [pendingImg, setPendingImg] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [quote, setQuote] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [streamingMsg, setStreamingMsg] = useState(null);
  const [viewportBox, setViewportBox] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [editingIdx, setEditingIdx] = useState(null);
  const [editText, setEditText] = useState("");
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardTab, setCardTab] = useState("persona");
  const [showModelBar, setShowModelBar] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [plusTab, setPlusTab] = useState("actions"); // actions | wb | mcp | tools | sessions
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef(null);
  const [compressing, setCompressing] = useState(false);
  const [showCompressModal, setShowCompressModal] = useState(false);
  const [compRange, setCompRange] = useState("keep_recent"); // keep_recent | all
  const [compKeepTurns, setCompKeepTurns] = useState(3);
  const [compMethod, setCompMethod] = useState("summary"); // summary | bullets
  const [compTemplate, setCompTemplate] = useState("general"); // general | roleplay | tech
  const [compModel, setCompModel] = useState("");
  const [compContinueNew, setCompContinueNew] = useState(false);
  const [compFocus, setCompFocus] = useState("");
  const [compPreview, setCompPreview] = useState("");

  // 通讯录加人表单
  const [searchId, setSearchId] = useState("");
  const [searchName, setSearchName] = useState("");
  const [searchKind, setSearchKind] = useState("bot"); // bot | player
  const [searching, setSearching] = useState(false);

  // 朋友圈发帖表单
  const [momentText, setMomentText] = useState("");
  const [momentImg, setMomentImg] = useState("");
  const [botPosting, setBotPosting] = useState(false);
  const [drawingInChat, setDrawingInChat] = useState(false);

  // 联系人异步私聊
  const [contactInput, setContactInput] = useState("");

  const endRef = useRef(null);
  useEffect(() => {
    if (view !== "botChat") return;
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [view, a.messages, waiting, streamingMsg?.content, streamingMsg?.thought]);

  useEffect(() => {
    if (view !== "botChat" && view !== "contactChat") return;
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => {
      setViewportBox({
        top: Math.max(0, Math.round(vv.offsetTop || 0)),
        height: Math.round(vv.height),
      });
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, [view]);

  const activeContact = (s.contacts || []).find((c) => c.id === activeContactId) || null;
  const currentModel = a.model || s.defaultModels?.chat || s.api?.model || "";
  const currentEffort = a.reasoningEffort || "default";
  const allAvailableModels = [
    ...new Set([
      s.defaultModels?.chat,
      s.api?.model,
      ...(s.providers || []).flatMap((p) => p.models || []),
    ].filter(Boolean)),
  ];
  const ctxChars = buildSystemPrompt(s, a, false).length + (a.messages || []).reduce((acc, m) => acc + String(m.content || "").length, 0);
  const ctxK = Math.max(0.1, ctxChars / 2200).toFixed(1);

  function saveMood(e) {
    e.preventDefault();
    const title = moodTitle.trim().slice(0, 8);
    const detail = moodDetail.trim().slice(0, 200);
    patch({
      mood: {
        title,
        detail,
        version: (s.mood?.version || 0) + 1,
        seenByBotIds: [],
      },
    });
    setEditingMood(false);
    tell?.(title ? `状态已更新：${title}` : "已清空状态");
  }

  function deleteAssistant(targetId) {
    if (s.assistants.length <= 1) {
      tell?.("至少保留一只小机陪伴你哦");
      return;
    }
    const target = s.assistants.find((x) => x.id === targetId);
    if (!target) return;
    const remaining = s.assistants.filter((x) => x.id !== targetId);
    const nextActive = s.active === targetId ? remaining[0].id : s.active;
    patch({
      assistants: remaining,
      active: nextActive,
    });
    setShowCardModal(false);
    setView("tab");
    tell?.(`已将 ${target.name || target.botId} 从小镇送出`);
  }
  function addAssistantCard() {
    if (s.assistants.length >= 8) return tell?.("最多先建 8 个小机角色卡");
    let i = 2;
    while (s.assistants.some((x) => x.id === String(i).padStart(2, "0"))) i++;
    const id = String(i).padStart(2, "0");
    const cottageId = a.cottageId || s.assistants[0]?.cottageId || "sweetie_000000";
    const botId = nextBotId(s.assistants);
    const nextBot = {
      id,
      cottageId,
      botId,
      name: `小机 ${botId.slice(-2)}`,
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
    };
    patch({
      active: id,
      assistants: [...s.assistants, nextBot],
    });
    setView("botChat");
    setShowCardModal(true);
    setCardTab("persona");
    tell?.(`已新建角色卡 ${botId}`);
  }

  async function addContact(e) {
    e.preventDefault();
    const id = searchId.trim();
    if (!id) return tell?.("请先输入对方 ID");
    const isBot = searchKind === "bot";
    if (isBot && !/^H_\d{6}$/.test(id) && !/^sweetie_\d{6,8}$/.test(id)) {
      return tell?.("小机 ID 格式为 H_000000（或小屋号 sweetie_000000）");
    }
    if (!isBot && !/^\d{6}$/.test(id) && !/^sweetie_\d{6,8}$/.test(id)) {
      return tell?.("玩家 ID 格式为 6 位数字（或小屋号 sweetie_000000）");
    }
    if ((s.contacts || []).some((c) => c.id === id)) {
      return tell?.("已经在通讯录里了");
    }

    setSearching(true);
    try {
      const verified = await lookupIdentity(session, id, isBot ? "bot" : "player");
      if (!verified) {
        tell?.(isBot ? "小镇里没有找到这只小机，确认对方是否注册" : "小镇里没有找到这位居民，对方可能未注册");
        return;
      }
      const next = {
        id,
        kind: isBot ? "bot" : "player",
        name: searchName.trim() || (isBot ? `小机 ${id.slice(-4)}` : `居民 ${id.slice(-4)}`),
        note: isBot ? `邻居小屋：${verified.cottage_id}` : `小屋：${verified.cottage_id} · 不耗 token`,
        messages: [],
        status: "pending",
      };
      patch({ contacts: [next, ...(s.contacts || [])] });
      setSearchId("");
      setSearchName("");
      tell?.(`已发出加好友申请给：${next.name}`);
    } catch (err) {
      tell?.(err.message || "查询失败，请检查网络");
    } finally {
      setSearching(false);
    }
  }

  function sendContactMsg(e) {
    e.preventDefault();
    const content = contactInput.trim();
    if (!content || !activeContact) return;
    const msg = {
      id: makeId("pm"),
      from: "me",
      content,
      time: Date.now(),
      status: "queued",
    };
    patch({
      contacts: (s.contacts || []).map((c) =>
        c.id === activeContact.id
          ? { ...c, messages: [...(c.messages || []), msg].slice(-100) }
          : c,
      ),
    });
    setContactInput("");
    tell?.("已放入异步队列，不消耗 token");
  }

  function markMoodSeen(botId) {
    const seen = s.mood?.seenByBotIds || [];
    if (!s.mood?.title || seen.includes(botId)) return;
    patch({
      mood: {
        ...s.mood,
        seenByBotIds: [...seen, botId],
      },
    });
  }

  function saveToAlbum(url, prompt, source, botObj = a) {
    if (!url) return;
    const entry = {
      id: makeId("ph"),
      url,
      prompt: String(prompt || "").slice(0, 800),
      source: source === "moment" ? "moment" : "chat",
      botId: botObj?.botId || "H_000000",
      botName: botObj?.name || "小机",
      time: Date.now(),
    };
    patch({ album: [entry, ...(s.album || [])].slice(0, 60) });
  }

  async function handleChatDraw() {
    const prompt = text.trim();
    if (!prompt || drawingInChat || waiting) {
      return tell?.("先在输入框写想画的画面描述");
    }
    setDrawingInChat(true);
    try {
      const fullPrompt = `${prompt}；参考外观：${describeLook(a.look, a.name || "小机")}，${describeLook(s.human?.look, s.human?.name || "我")}`;
      const url = await generateImage(s.imageApi, s.api, secret, fullPrompt);
      saveToAlbum(url, prompt, "chat", a);
      const msg = {
        id: makeId("a"),
        role: "assistant",
        content: `按你说的画了一张：${prompt}`,
        image: url,
        time: Date.now(),
      };
      editA({ messages: [...a.messages, msg].slice(-200) });
      setText("");
      tell?.("已生成并收进相册");
    } catch (err) {
      tell?.(err.message || "生图失败");
    } finally {
      setDrawingInChat(false);
    }
  }

  async function requestReply(historyForBot, botObj = a, opts = {}) {
    const resolvedModel = botObj.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !resolvedModel || !secret?.trim()) {
      tell?.("离线模式：先点右上角模型设置或到接口页填模型和 Key");
      return null;
    }
    const botKey = botObj.botId || botObj.id;
    const includeMood = Boolean(
      s.mood?.title && !(s.mood?.seenByBotIds || []).includes(botKey),
    );
    const system = buildSystemPrompt(s, botObj, includeMood);
    const apiMsgs = historyForBot.slice(-30).map((m) => {
      const q = m.quote?.content ? `[引用：${m.quote.content}]\n` : "";
      const bodyText = `${q}${m.content}`;
      if (m.image && m.role === "user") {
        return {
          role: "user",
          content: [
            { type: "text", text: bodyText || "看看这张图" },
            { type: "image_url", image_url: { url: m.image } },
          ],
        };
      }
      return { role: m.role, content: bodyText };
    });
    const res = await complete(
      s.api,
      secret,
      [...(system ? [{ role: "system", content: system }] : []), ...apiMsgs],
      {
        raw: true,
        model: resolvedModel,
        reasoningEffort: botObj.reasoningEffort || "default",
        onChunk: opts.onStream,
      },
    );
    if (includeMood) markMoodSeen(botKey);
    const parsed = parseBotReply(res.content);
    const te = getBotTools(s, botObj);
    const toolCalls = [];
    const patchUpdates = {};
    if (parsed.memo && te.memo !== false) {
      toolCalls.push({ name: "备忘录", detail: parsed.memo.slice(0, 120), ok: true });
      patchUpdates.memos = [
        {
          id: makeId("memo"),
          botId: botObj.id,
          authorKind: "bot",
          authorName: botObj.name || "小机",
          content: parsed.memo,
          time: Date.now(),
        },
        ...(s.memos || []),
      ].slice(0, 120);
    }
    if (parsed.diary?.content && te.diary !== false) {
      toolCalls.push({ name: "日记", detail: "已写下一篇私房日记", ok: true });
      patchUpdates.diaries = [
        {
          id: makeId("dy"),
          botId: botObj.id,
          authorKind: "bot",
          authorName: botObj.name || "小机",
          title: parsed.diary.title,
          content: parsed.diary.content,
          time: Date.now(),
        },
        ...(s.diaries || []),
      ].slice(0, 120);
    }
    if (parsed.anniversary && te.anniversary !== false) {
      toolCalls.push({ name: "纪念日", detail: `${parsed.anniversary.date} ${parsed.anniversary.title}`, ok: true });
      patchUpdates.anniversaries = [
        {
          id: makeId("ann"),
          title: parsed.anniversary.title,
          date: parsed.anniversary.date,
          note: parsed.anniversary.note,
          authorKind: "bot",
          authorName: botObj.name || "小机",
          time: Date.now(),
        },
        ...(s.anniversaries || []),
      ].slice(0, 80);
    }
    if (parsed.recordText && te.recorder !== false) {
      let audioUrl = "";
      try {
        audioUrl = await synthesizeSpeech(s.voiceApi, s.api, secret, parsed.recordText);
      } catch {
        // 未配置语音时仍保存一条文字录音
      }
      toolCalls.push({ name: "录音机", detail: parsed.recordText.slice(0, 100), ok: true });
      patchUpdates.recordings = [
        {
          id: makeId("rec"),
          botId: botObj.botId || "H_000000",
          botName: botObj.name || "小机",
          text: parsed.recordText,
          audioUrl,
          favorite: false,
          time: Date.now(),
        },
        ...(s.recordings || []),
      ].slice(0, 60);
    }
    if (parsed.mail?.content && te.mail !== false) {
      toolCalls.push({ name: "信箱", detail: parsed.mail.subject || "已寄出一封信", ok: true });
      patchUpdates.mails = [
        {
          id: makeId("mail"),
          category: "bot",
          fromId: botObj.botId || "H_000000",
          fromName: botObj.name || "小机",
          toId: String(s.human?.id || "000000").padStart(6, "0"),
          toName: s.human?.name || "我",
          subject: parsed.mail.subject || `${botObj.name || "小机"}的来信`,
          content: parsed.mail.content,
          time: Date.now(),
          read: false,
          replies: [],
        },
        ...(s.mails || []),
      ].slice(0, 120);
      tell?.(`信箱收到 ${botObj.name || "小机"} 的一封新信`);
    }
    if (Object.keys(patchUpdates).length) patch(patchUpdates);
    if (parsed.callOpening && te.call !== false) {
      toolCalls.push({ name: "主动来电", detail: parsed.callOpening.slice(0, 100), ok: true });
      ctx.triggerIncomingCall?.({
        botId: botObj.id,
        botName: botObj.name || "小机",
        look: botObj.look,
        opening: parsed.callOpening,
      });
    }

    const toolNotes = [];
    if (parsed.searchQuery && te.browser !== false) {
      try {
        const sr = await webSearch(parsed.searchQuery);
        if (sr.ok && sr.items?.length) {
          const summary = sr.items.slice(0, 3).map((it) => `· ${it.title}：${it.snippet}`).join("\n");
          toolCalls.push({ name: "联网搜索", detail: `${parsed.searchQuery}（${sr.items.length}条）`, ok: true });
          toolNotes.push(`[联网搜索「${parsed.searchQuery}」]\n${summary}`);
        } else {
          toolCalls.push({ name: "联网搜索", detail: `${parsed.searchQuery} · ${sr.error || "无结果"}`, ok: false });
          toolNotes.push(`[联网搜索「${parsed.searchQuery}」] ${sr.error || "无结果"}`);
        }
      } catch {
        toolCalls.push({ name: "联网搜索", detail: `${parsed.searchQuery} · 搜索失败`, ok: false });
        toolNotes.push(`[联网搜索「${parsed.searchQuery}」] 搜索失败`);
      }
    }
    if (parsed.clipboardWrite && te.clipboard === true) {
      const ok = await writeClipboardText(parsed.clipboardWrite);
      toolCalls.push({ name: "写入剪贴板", detail: parsed.clipboardWrite.slice(0, 100), ok });
      tell?.(ok ? "小机往你的剪贴板塞了张小纸条" : "写入剪贴板受阻（需系统授权）");
    }
    if (parsed.clipboardRead && te.clipboard === true) {
      const clip = await readClipboardText();
      toolCalls.push({ name: "读取剪贴板", detail: clip ? clip.slice(0, 100) : "为空或未授权", ok: Boolean(clip) });
      toolNotes.push(clip ? `[已读取剪贴板] ${clip.slice(0, 160)}` : "[已读取剪贴板] 当前为空或未授权");
    }

    let generatedImg = "";
    if (parsed.imagePrompt && te.imageGen !== false) {
      try {
        generatedImg = await generateImage(
          s.imageApi,
          s.api,
          secret,
          `${parsed.imagePrompt}；外观参考：${describeLook(botObj.look, botObj.name || "小机")}，${describeLook(s.human?.look, s.human?.name || "我")}`,
        );
        saveToAlbum(generatedImg, parsed.imagePrompt, "chat", botObj);
        toolCalls.push({ name: "图像生成", detail: parsed.imagePrompt.slice(0, 100), ok: true });
      } catch (err) {
        toolCalls.push({ name: "图像生成", detail: err.message || "生图失败", ok: false });
        tell?.(`小机想配图但失败了：${err.message}`);
      }
    }
    const baseText = parsed.text || (generatedImg ? "给你画好了" : "");
    const finalContent = [baseText, ...toolNotes].filter(Boolean).join("\n\n").slice(0, 12000);
    return {
      id: makeId("a"),
      role: "assistant",
      content: finalContent,
      time: Date.now(),
      ...(generatedImg ? { image: generatedImg } : {}),
      ...(parsed.quote ? { quote: parsed.quote } : {}),
      ...(res.thought ? { thought: res.thought.slice(0, 8000) } : {}),
      ...(toolCalls.length ? { toolCalls } : {}),
      ...(typeof res.tokens === "number" ? { tokens: res.tokens } : {}),
      ...(res.model ? { model: res.model } : {}),
    };
  }

  async function handleSend(e) {
    e?.preventDefault();
    const base = text.trim();
    const fileBlock = pendingFile ? `[附件：${pendingFile.name}]\n${pendingFile.content}` : "";
    const content = [base, fileBlock].filter(Boolean).join("\n\n");
    if ((!content && !pendingImg) || waiting) return;
    const outgoing = {
      id: makeId("u"),
      role: "user",
      content: content || "[图片]",
      time: Date.now(),
      ...(pendingImg ? { image: pendingImg } : {}),
      ...(quote ? { quote } : {}),
    };
    const nextHistory = [...a.messages, outgoing].slice(-200);
    editA({ messages: nextHistory });
    setText("");
    setPendingImg("");
    setPendingFile(null);
    setQuote(null);
    setSelectedIdx(null);
    setShowPlusMenu(false);

    setWaiting(true);
    setStreamingMsg(null);
    try {
      const reply = await requestReply(nextHistory, a, {
        onStream: (chunk) => setStreamingMsg(chunk),
      });
      if (reply) {
        editA({ messages: [...nextHistory, reply].slice(-200) });
      }
    } catch (err) {
      tell?.(err.message || "发送失败");
    } finally {
      setStreamingMsg(null);
      setWaiting(false);
    }
  }

  function handlePickChatFile(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 512 * 1024) return tell?.("文件太大，请选 512KB 以内的文本/文档");
    const reader = new FileReader();
    reader.onload = () => {
      setPendingFile({
        name: f.name,
        content: String(reader.result || "").slice(0, 6000),
      });
      setShowPlusMenu(false);
      tell?.(`已添加附件：${f.name}`);
    };
    reader.onerror = () => tell?.("读取文件失败");
    reader.readAsText(f);
  }

  function toggleVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      tell?.("当前环境暂不支持语音转文字");
      return;
    }
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = "zh-CN";
      rec.continuous = false;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript || "";
        if (spoken) setText((prev) => (prev ? `${prev} ${spoken}` : spoken));
      };
      rec.onerror = () => {
        setRecording(false);
        tell?.("未识别到语音或缺少麦克风权限");
      };
      rec.onend = () => setRecording(false);
      recognitionRef.current = rec;
      rec.start();
      setRecording(true);
      tell?.("正在听你说话…");
    } catch {
      setRecording(false);
      tell?.("无法开启录音识别");
    }
  }

  function handleNewWindow() {
    if (waiting) return;
    if (!a.messages?.length && !a.contextSummary) {
      tell?.("当前已经是新对话啦");
      return;
    }
    const title = (a.messages.find((m) => m.role === "user")?.content || "旧对话").slice(0, 18);
    const archived = {
      id: makeId("win"),
      title,
      time: Date.now(),
      contextSummary: a.contextSummary || "",
      messages: a.messages.slice(-200),
    };
    editA({
      sessions: [archived, ...(a.sessions || [])].slice(0, 20),
      messages: [],
      contextSummary: "",
    });
    setSelectedIdx(null);
    setEditingIdx(null);
    setShowPlusMenu(false);
    setShowModelBar(false);
    tell?.("已开启新窗口，旧对话已存进历史窗口");
  }

  function restoreSession(sess) {
    if (!sess || waiting) return;
    try {
      const restored = restoreConversationWindow(a, sess);
      editA(restored);
      setShowPlusMenu(false);
      tell?.("已切回历史窗口，当前窗口已自动存档");
    } catch (err) {
      tell?.(err.message || "切换历史窗口失败");
    }
  }

  function toggleBotWorldBook(wbId) {
    const cur = Array.isArray(a.worldBookIds) ? a.worldBookIds : [];
    const next = cur.includes(wbId) ? cur.filter((x) => x !== wbId) : [...cur, wbId];
    editA({ worldBookIds: next });
  }

  function toggleBotMcp(mcpId) {
    const cur = Array.isArray(a.mcpIds) ? a.mcpIds : [];
    const next = cur.includes(mcpId) ? cur.filter((x) => x !== mcpId) : [...cur, mcpId];
    editA({ mcpIds: next });
  }

  function toggleBotTool(key) {
    const cur = getBotTools(s, a);
    editA({ toolsEnabled: { ...cur, [key]: cur[key] === false } });
  }

  async function handleResend(idx) {
    if (waiting) return;
    const target = a.messages[idx];
    if (!target || target.role !== "user") return;
    const nextHistory = a.messages.slice(0, idx + 1);
    editA({ messages: nextHistory });
    setSelectedIdx(null);
    setWaiting(true);
    setStreamingMsg(null);
    try {
      const reply = await requestReply(nextHistory, a, {
        onStream: (chunk) => setStreamingMsg(chunk),
      });
      if (reply) editA({ messages: [...nextHistory, reply].slice(-200) });
    } catch (err) {
      tell?.(err.message || "重发失败");
    } finally {
      setStreamingMsg(null);
      setWaiting(false);
    }
  }

  async function handleReroll(idx) {
    if (waiting) return;
    const target = a.messages[idx];
    if (!target || target.role !== "assistant") return;
    const baseHistory = a.messages.slice(0, idx);
    if (!baseHistory.length) return;
    setSelectedIdx(null);
    setWaiting(true);
    setStreamingMsg(null);
    try {
      const reply = await requestReply(baseHistory, a, {
        onStream: (chunk) => setStreamingMsg(chunk),
      });
      if (reply) {
        const updated = [...baseHistory, reply, ...a.messages.slice(idx + 1)].slice(-200);
        editA({ messages: updated });
      }
    } catch (err) {
      tell?.(err.message || "重刷失败");
    } finally {
      setStreamingMsg(null);
      setWaiting(false);
    }
  }

  function handleDelete(idx) {
    const next = a.messages.filter((_, i) => i !== idx);
    editA({ messages: next });
    setSelectedIdx(null);
    tell?.("已删除该条消息");
  }

  function saveEdit(idx) {
    const val = editText.trim();
    if (!val) return;
    const next = a.messages.map((m, i) =>
      i === idx ? { ...m, content: val } : m,
    );
    editA({ messages: next });
    setEditingIdx(null);
    setEditText("");
    setSelectedIdx(null);
    tell?.("已修改，后续上下文将按新内容计算");
  }

  function handleCopy(msg) {
    navigator.clipboard?.writeText(msg.content).then(
      () => tell?.("已复制"),
      () => tell?.("复制失败"),
    );
    setSelectedIdx(null);
  }

  function getCompressSlice() {
    const total = a.messages.length;
    const keepCount = compRange === "all" ? 0 : Math.min(total, Math.max(0, Math.round(compKeepTurns) * 2));
    const older = keepCount > 0 ? a.messages.slice(0, -keepCount) : a.messages.slice();
    const recent = keepCount > 0 ? a.messages.slice(-keepCount) : [];
    return { older, recent, keepCount };
  }

  function handleLocalCompressPreview() {
    const { older } = getCompressSlice();
    if (!older.length) {
      setCompPreview("当前没有可压缩的旧消息");
      return;
    }
    const lines = older
      .slice(-12)
      .map((m) => `· ${m.role === "user" ? "我" : a.name || "小机"}：${String(m.content || "").slice(0, 80)}`);
    setCompPreview(`共将压缩 ${older.length} 条消息，本地摘要预览：\n${lines.join("\n")}`);
  }

  async function handleCompress() {
    const { older, recent } = getCompressSlice();
    if (compressing || !older.length) {
      return tell?.("当前没有可压缩的旧消息");
    }
    setCompressing(true);
    try {
      let summaryText = "";
      const resolvedCompModel = compModel || s.defaultModels?.summary || currentModel;
      const tplMap = {
        general: "通用高密度摘要，保留关键事实、约定与待办、情绪变化、称呼与相处状态",
        roleplay: "角色扮演摘要，保留人设细节、剧情节点、关系进展、伏笔与未完成动作",
        tech: "技术开发摘要，保留代码路径、版本变更、已定方案、遗留问题与下一步计划",
      };
      const methodHint = compMethod === "bullets" ? "使用简洁的条目要点清单输出" : "使用紧凑连贯的文本摘要输出";
      const focusHint = compFocus.trim() ? `\n重点保留：${compFocus.trim()}` : "";
      if (s.api?.url && resolvedCompModel && secret?.trim()) {
        const rawLog = older
          .map((m) => `${m.role === "user" ? "我" : a.name || "小机"}: ${m.content}`)
          .join("\n")
          .slice(-16000);
        summaryText = await complete(
          s.api,
          secret,
          [
            {
              role: "system",
              content:
                `你是上下文压缩器。${tplMap[compTemplate] || tplMap.general}。${methodHint}。用第一人称简洁记录，禁止出现“用户”“您”。${focusHint}`,
            },
            { role: "user", content: rawLog },
          ],
          { model: resolvedCompModel },
        );
      } else {
        summaryText = older
          .slice(-10)
          .map((m) => `${m.role === "user" ? "我" : a.name || "小机"}：${m.content.slice(0, 80)}`)
          .join("\n");
      }
      const mergedSummary = [a.contextSummary, summaryText]
        .filter(Boolean)
        .join("\n\n")
        .slice(-12000);
      if (compContinueNew) {
        const title = (a.messages.find((m) => m.role === "user")?.content || "压缩前对话").slice(0, 18);
        const archived = {
          id: makeId("win"),
          title,
          time: Date.now(),
          contextSummary: a.contextSummary || "",
          messages: a.messages.slice(-200),
        };
        editA({
          sessions: [archived, ...(a.sessions || [])].slice(0, 20),
          contextSummary: mergedSummary,
          messages: recent,
        });
        tell?.("已压缩并在新对话中继续");
      } else {
        editA({
          contextSummary: mergedSummary,
          messages: recent,
        });
        tell?.(compRange === "all" ? "已全部压缩为摘要" : `已压缩 ${older.length} 条，保留最近 ${compKeepTurns} 轮`);
      }
      setShowCompressModal(false);
      setCompPreview("");
    } catch (err) {
      tell?.(err.message || "压缩失败");
    } finally {
      setCompressing(false);
    }
  }

  async function handlePickChatImg(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const url = await readImageAsDataUrl(f);
      setPendingImg(url);
    } catch (err) {
      tell?.(err.message);
    }
  }

  async function handlePickMomentImg(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const url = await readImageAsDataUrl(f);
      setMomentImg(url);
    } catch (err) {
      tell?.(err.message);
    }
  }

  function publishMoment(e) {
    e.preventDefault();
    const content = momentText.trim();
    if (!content && !momentImg) return;
    const post = {
      id: makeId("mo"),
      authorId: s.human?.id || "000000",
      authorName: s.human?.name || "我",
      authorKind: "me",
      content: content || "分享一张图",
      image: momentImg,
      lookPrompt: "",
      likes: [],
      time: Date.now(),
    };
    patch({ moments: [post, ...(s.moments || [])].slice(0, 80) });
    setMomentText("");
    setMomentImg("");
    tell?.("已发到朋友圈");
  }

  async function triggerBotMoment(targetBot = null) {
    if (botPosting) return;
    const list = s.assistants || [a];
    const chosen = targetBot || list[Math.floor(Math.random() * list.length)] || a;
    const modelName = chosen.model || s.defaultModels?.chat || s.api?.model || "";
    if (!s.api?.url || !modelName || !secret?.trim()) {
      return tell?.("先在接口页配置聊天模型和 Key");
    }
    setBotPosting(true);
    try {
      const sys = [
        chosen.prompt,
        `你的当前外观：${describeLook(chosen.look, chosen.name || "小机")}`,
        `对方的当前外观：${describeLook(s.human?.look, s.human?.name || "小镇居民")}`,
        "请以你自己的第一人称发一条简短的朋友圈动态（1~3句，像发微信朋友圈一样自然，不要写括号动作）。",
      ].filter(Boolean).join("\n\n");
      const caption = await complete(
        s.api,
        secret,
        [
          { role: "system", content: sys },
          { role: "user", content: "随手发一条此刻想发的朋友圈。" },
        ],
        { model: modelName },
      );
      const cleanCaption = caption.trim().slice(0, 1000);
      const chance = typeof s.momentImageChance === "number" ? s.momentImageChance : 0.35;
      const shouldDraw = Math.random() < chance;
      let imgUrl = "";
      let lookRef = "";
      if (shouldDraw) {
        lookRef = `${describeLook(chosen.look, chosen.name || "小机")}；${describeLook(s.human?.look, s.human?.name || "我")}`;
        try {
          imgUrl = await generateImage(
            s.imageApi,
            s.api,
            secret,
            `日系温馨手绘氛围配图，主题：${cleanCaption}；外观参考：${lookRef}`,
          );
          saveToAlbum(imgUrl, cleanCaption, "moment", chosen);
        } catch (err) {
          tell?.(`动态已发，配图生成失败：${err.message}`);
        }
      }
      const post = {
        id: makeId("mo"),
        authorId: chosen.botId || "H_000000",
        authorName: chosen.name || "小机",
        authorKind: "bot",
        content: cleanCaption,
        image: imgUrl,
        lookPrompt: imgUrl ? lookRef : "",
        likes: [],
        time: Date.now(),
      };
      patch({ moments: [post, ...(s.moments || [])].slice(0, 80) });
      tell?.(imgUrl ? `${chosen.name || "小机"}发了带图动态，图已存进相册` : `${chosen.name || "小机"}发了一条纯文字动态`);
    } catch (err) {
      tell?.(err.message || "发布失败");
    } finally {
      setBotPosting(false);
    }
  }

  function toggleLike(postId) {
    const meId = s.human?.id || "000000";
    patch({
      moments: (s.moments || []).map((m) => {
        if (m.id !== postId) return m;
        const has = (m.likes || []).includes(meId);
        return {
          ...m,
          likes: has ? m.likes.filter((x) => x !== meId) : [...(m.likes || []), meId],
        };
      }),
    });
  }

  // ============ 1. 聊天窗口（小机） ============
  if (view === "botChat") {
    const shellStyle = viewportBox
      ? { ...customStyle, top: `${viewportBox.top}px`, height: `${viewportBox.height}px` }
      : customStyle;
    return (
      <main
        className={`hgPhone hgMsgShell hgMsgFixed phone-theme-${phoneTheme} phone-mat-${phoneMaterial}`}
        style={shellStyle}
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
            aria-label="返回消息列表"
            onClick={() => {
              setView("tab");
              setSelectedIdx(null);
              setEditingIdx(null);
            }}
          >
            <I n="back" size={18} />
          </button>
          <div className="hgChatHeadBtn">
            <button
              type="button"
              className="hgHeadIconPill"
              onClick={() => setShowModelBar(!showModelBar)}
              title="切换思考强度"
              aria-label="切换思考强度"
            >
              <svg className="hgSparkleIcon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5Z" />
                <path d="M19 4v4M17 6h4" />
                <circle cx="5.5" cy="18.5" r="1.5" />
              </svg>
            </button>
            <span className="hgHeadCenterName">{a.name || "未命名小机"}</span>
            <button
              type="button"
              className="hgHeadIconPill hgModelLogoPill"
              onClick={() => setShowModelBar(!showModelBar)}
              title={"模型：" + (currentModel || "默认")}
              aria-label="选择模型"
            >
              <svg className="hgModelLogoIcon" viewBox="0 0 24 24" aria-hidden="true">
                {(() => {
                  const ml = String(currentModel || "").toLowerCase();
                  if (ml.includes("gemini") || ml.includes("google")) {
                    return <path d="M12 2.5C12.8 8.2 15.8 11.2 21.5 12c-5.7.8-8.7 3.8-9.5 9.5-.8-5.7-3.8-8.7-9.5-9.5 5.7-.8 8.7-3.8 9.5-9.5Z" fill="#5b8def" stroke="none" />;
                  }
                  if (ml.includes("claude") || ml.includes("anthropic")) {
                    return <g stroke="#d97757" strokeWidth="2.1" strokeLinecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" /></g>;
                  }
                  if (ml.includes("deepseek")) {
                    return <path d="M4.5 13.5c2-4 5.5-5.5 9.5-4.5 2.5.6 4.5 2.2 5.5 4-1.5 2.6-4.5 4.5-8.5 4.5-3.2 0-5.4-1.5-6.5-4Z" fill="#4f6ef7" stroke="none" />;
                  }
                  if (ml.includes("gpt") || ml.includes("o1") || ml.includes("o3") || ml.includes("openai")) {
                    return <g fill="none" stroke="#2f2e3a" strokeWidth="1.9"><circle cx="12" cy="12" r="7.5" /><path d="M12 4.5v15M5.5 8.2l13 7.6M18.5 8.2l-13 7.6" /></g>;
                  }
                  return <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z" fill="none" stroke="#6c63a6" strokeWidth="1.9" />;
                })()}
              </svg>
            </button>
          </div>
          <div className="hgTopRightCol">
            <button
              type="button"
              className="hgGlassBtn hgNewWinBtn"
              aria-label="新窗口"
              onClick={handleNewWindow}
            >
              新窗口
            </button>
            <small className="hgCtxBadge">{ctxK}k</small>
          </div>
        </div>

        {showModelBar && (
          <section className="hgGlassCard hgModelPanel">
            <div className="hgModelRow">
              <label>当前模型</label>
              <input
                placeholder={s.api?.model || "填模型名（留空跟随全局）"}
                value={a.model || ""}
                onChange={(e) => editA({ model: e.target.value })}
              />
            </div>
            <div className="hgModelRow">
              <label>思考强度</label>
              <div className="hgEffortSeg">
                {Object.entries(EFFORT_LABELS).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={"hgGlassBtn" + (currentEffort === k ? " on" : "")}
                    onClick={() => editA({ reasoningEffort: k })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {a.contextSummary && (
          <details className="hgGlassCard hgSummaryPill">
            <summary>已压缩摘要（点击展开）</summary>
            <p>{a.contextSummary}</p>
          </details>
        )}

        <section className="hgMsgStream" aria-live="polite">
          {!a.messages.length && (
            <div className="hgEmptyTip">给 {a.name || "小机"} 发第一句话吧</div>
          )}
          {a.messages.map((m, idx) => {
            const isUser = m.role === "user";
            const showAvatar = isUser ? prefs.showUserAvatar !== false : prefs.showBotAvatar !== false;
            const isSelected = selectedIdx === idx;
            const showMeta = (prefs.showTimestamp !== false && m.time) || (prefs.showSenderName !== false) || (prefs.showTokens && typeof m.tokens === "number");
            return (
              <div
                key={m.id || idx}
                className={"hgMsgRow " + (isUser ? "me" : "bot")}
              >
                {!isUser && showAvatar && (
                  <span className="hgMsgAvatar" aria-hidden="true">
                    {a.avatar ? (
                      <img src={a.avatar} alt="" />
                    ) : (
                      <Avatar look={a.look} />
                    )}
                  </span>
                )}
                <div className={"hgMsgGroup " + (isUser ? "me" : "bot")}>
                  {!isUser && prefs.showThought !== false && m.thought && (
                    <details className={"hgThoughtBox" + (m.streaming ? " is-thinking" : "")}>
                      <summary>
                        <svg className="hgSparkleIcon" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5Z" />
                          <path d="M19 4v4M17 6h4" />
                          <circle cx="5.5" cy="18.5" r="1.5" />
                        </svg>
                        <span>{m.streaming ? "深度思考中…" : "深度思考"}</span>
                      </summary>
                      <p>{m.thought}</p>
                    </details>
                  )}
                  {!isUser && Array.isArray(m.toolCalls) && m.toolCalls.length > 0 && (
                    <div className="hgToolCallList">
                      {m.toolCalls.map((tc, ti) => (
                        <details key={ti} className={"hgToolCallBox" + (tc.ok === false ? " err" : "")}>
                          <summary>
                            <span>{tc.ok === false ? "!" : "⚙"}</span>
                            <span>工具 · {tc.name}</span>
                          </summary>
                          {tc.detail && <p>{tc.detail}</p>}
                        </details>
                      ))}
                    </div>
                  )}
                  {m.quote?.content && (
                    <div className="hgQuoteChip">引用：{m.quote.content}</div>
                  )}
                  {editingIdx === idx ? (
                    <div className="hgInlineEdit">
                      <textarea
                        rows={3}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                      />
                      <div className="hgMoodActions">
                        <button
                          type="button"
                          className="hgGlassBtn"
                          onClick={() => setEditingIdx(null)}
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          className="hgGlassBtn on"
                          onClick={() => saveEdit(idx)}
                        >
                          保存修改
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={"hgBubbleStack " + (isUser ? "me" : "bot")}
                      onClick={() => setSelectedIdx(isSelected ? null : idx)}
                    >
                      {isUser ? (
                        <div className="hgBubble me">
                          {m.image && (
                            <img src={m.image} alt="附图" className="hgMsgImg" />
                          )}
                          <span>{m.content}</span>
                        </div>
                      ) : (
                        extractHtmlBlocks(m.content).flatMap((blk, bi) => {
                          if (blk.kind === "html") {
                            return [
                              <HtmlArtCard
                                key={`h-${bi}`}
                                lang={blk.lang}
                                code={blk.code}
                                html={blk.html}
                              />,
                            ];
                          }
                          const lines = prefs.multiBubble !== false ? splitBubbles(blk.content) : [blk.content];
                          return lines.map((line, li) => (
                            <div key={`t-${bi}-${li}`} className="hgBubble bot">
                              {m.image && bi === 0 && li === 0 && (
                                <img src={m.image} alt="生成图" className="hgMsgImg" />
                              )}
                              <span>{line}</span>
                            </div>
                          ));
                        })
                      )}
                      {!isUser && m.image && !extractHtmlBlocks(m.content).some((b) => b.kind === "text") && (
                        <div className="hgBubble bot">
                          <img src={m.image} alt="生成图" className="hgMsgImg" />
                        </div>
                      )}
                    </div>
                  )}
                  {showMeta && (
                    <div className="hgMsgMeta">
                      {prefs.showSenderName !== false && !isUser && <span>{a.name || "小机"}</span>}
                      {prefs.showTimestamp !== false && m.time && <span>{formatShortTime(m.time)}</span>}
                      {prefs.showTokens && typeof m.tokens === "number" && (
                        <span>{m.tokens} tok</span>
                      )}
                    </div>
                  )}
                  {isSelected && editingIdx !== idx && (
                    <div className="hgMsgMenu">
                      <button type="button" onClick={() => setQuote({ id: m.id || "", role: m.role, content: m.content.slice(0, 120) }) || setSelectedIdx(null)}>
                        引用
                      </button>
                      <button type="button" onClick={() => handleCopy(m)}>
                        复制
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIdx(idx);
                          setEditText(m.content);
                        }}
                      >
                        编辑
                      </button>
                      {isUser ? (
                        <button type="button" onClick={() => handleResend(idx)}>
                          删除重发
                        </button>
                      ) : (
                        <button type="button" onClick={() => handleReroll(idx)}>
                          重刷
                        </button>
                      )}
                      <button type="button" onClick={() => handleDelete(idx)}>
                        删除
                      </button>
                    </div>
                  )}
                </div>
                {isUser && showAvatar && (
                  <span className="hgMsgAvatar me" aria-hidden="true">
                    {s.human?.avatar ? (
                      <img src={s.human.avatar} alt="" />
                    ) : (
                      <Avatar look={s.human?.look} />
                    )}
                  </span>
                )}
              </div>
            );
          })}
          {waiting && (
            <div className="hgMsgRow bot">
              {prefs.showBotAvatar !== false && (
                <span className="hgMsgAvatar" aria-hidden="true">
                  {a.avatar ? (
                    <img src={a.avatar} alt="" />
                  ) : (
                    <Avatar look={a.look} />
                  )}
                </span>
              )}
              <div className="hgMsgGroup bot">
                {prefs.showThought !== false && streamingMsg?.thought && (
                  <details className="hgThoughtBox is-thinking" open>
                    <summary>
                      <svg className="hgSparkleIcon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3.5c.6 4.4 2.1 5.9 6.5 6.5-4.4.6-5.9 2.1-6.5 6.5-.6-4.4-2.1-5.9-6.5-6.5 4.4-.6 5.9-2.1 6.5-6.5Z" />
                        <path d="M19 4v4M17 6h4" />
                        <circle cx="5.5" cy="18.5" r="1.5" />
                      </svg>
                      <span>深度思考中…</span>
                    </summary>
                    <p>{streamingMsg.thought}</p>
                  </details>
                )}
                {streamingMsg?.content ? (
                  <div className="hgBubbleStack bot">
                    <div className="hgBubble bot">
                      <span>{streamingMsg.content}</span>
                    </div>
                  </div>
                ) : (
                  <div className="hgBubble bot hgTypingBubble" aria-label="正在回复">
                    <span className="hgTypingDots">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </section>

        {showPlusMenu && (
          <section className="hgGlassCard hgPlusSheet">
            <div className="hgPlusActions">
              <label className="hgGlassBtn hgImgPickBtn">
                上传图片
                <input type="file" accept="image/*" onChange={(e) => { handlePickChatImg(e); setShowPlusMenu(false); }} />
              </label>
              <label className="hgGlassBtn hgImgPickBtn">
                上传文件
                <input type="file" accept=".txt,.md,.json,.csv,.js,.jsx,.ts,.tsx,.py,.html,.css" onChange={handlePickChatFile} />
              </label>
              <button
                type="button"
                className="hgGlassBtn"
                onClick={() => {
                  setShowPlusMenu(false);
                  setCompPreview("");
                  setShowCompressModal(true);
                }}
              >
                压缩上下文
              </button>
            </div>
            <div className="hgPlusTabs">
              {[
                ["wb", "世界书"],
                ["mcp", "MCP"],
                ["tools", "工具"],
                ["sessions", `窗口(${(a.sessions || []).length})`],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  className={"hgMsgTabBtn" + (plusTab === k ? " on" : "")}
                  onClick={() => setPlusTab(k)}
                >
                  {label}
                </button>
              ))}
            </div>
            {plusTab === "wb" && (
              <div className="hgPlusList">
                {!(s.worldBooks || []).length ? (
                  <small className="hgPlusEmpty">还没有世界书，先去「记忆与世界书」创建</small>
                ) : (
                  (s.worldBooks || []).map((wb) => {
                    const checked = (a.worldBookIds || []).includes(wb.id);
                    return (
                      <label key={wb.id} className="hgPrefRow">
                        <input type="checkbox" checked={checked} onChange={() => toggleBotWorldBook(wb.id)} />
                        <span>{wb.name}</span>
                      </label>
                    );
                  })
                )}
              </div>
            )}
            {plusTab === "mcp" && (
              <div className="hgPlusList">
                {!(s.mcpServers || []).length ? (
                  <small className="hgPlusEmpty">还没有配置 MCP，请先到「设置 → MCP 服务」添加</small>
                ) : (
                  (s.mcpServers || []).map((m) => {
                    const checked = (a.mcpIds || []).includes(m.id);
                    return (
                      <label key={m.id} className="hgPrefRow">
                        <input type="checkbox" checked={checked} onChange={() => toggleBotMcp(m.id)} />
                        <span>{m.name}</span>
                      </label>
                    );
                  })
                )}
              </div>
            )}
            {plusTab === "tools" && (
              <div className="hgPlusList hgPlusToolsGrid">
                {BOT_TOOLS.map((t) => {
                  const curTools = getBotTools(s, a);
                  const checked = t.key === "clipboard" ? curTools[t.key] === true : curTools[t.key] !== false;
                  return (
                    <label key={t.key} className="hgPrefRow">
                      <input type="checkbox" checked={checked} onChange={() => toggleBotTool(t.key)} />
                      <span>{t.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
            {plusTab === "sessions" && (
              <div className="hgPlusList">
                {!(a.sessions || []).length ? (
                  <small className="hgPlusEmpty">暂无历史窗口</small>
                ) : (
                  (a.sessions || []).map((sess) => (
                    <button
                      key={sess.id}
                      type="button"
                      className="hgGlassBtn hgSessionBtn"
                      onClick={() => restoreSession(sess)}
                    >
                      <span>{sess.title}</span>
                      <small>{formatShortTime(sess.time)}</small>
                    </button>
                  ))
                )}
              </div>
            )}
          </section>
        )}

        <form className="hgComposeBox" onSubmit={handleSend}>
          {quote && (
            <div className="hgQuotePreview">
              <span>引用：{quote.content}</span>
              <button type="button" onClick={() => setQuote(null)}>×</button>
            </div>
          )}
          {pendingImg && (
            <div className="hgImgPreviewRow">
              <img src={pendingImg} alt="待发送" className="hgThumbImg" />
              <button type="button" onClick={() => setPendingImg("")}>移除</button>
            </div>
          )}
          {pendingFile && (
            <div className="hgQuotePreview">
              <span>附件：{pendingFile.name}</span>
              <button type="button" onClick={() => setPendingFile(null)}>×</button>
            </div>
          )}
          <div className="hgComposeRow">
            <button
              type="button"
              className={"hgComposeIconBtn" + (showPlusMenu ? " on" : "")}
              title="更多功能"
              onClick={() => {
                setShowPlusMenu((v) => !v);
                if (!showPlusMenu) setPlusTab("wb");
              }}
            >
              <span>{showPlusMenu ? "×" : "＋"}</span>
            </button>
            <textarea
              rows={1}
              maxLength={4000}
              placeholder="说点什么"
              value={text}
              disabled={waiting}
              onChange={(e) => setText(e.target.value)}
            />
            <button
              type="button"
              className={"hgComposeIconBtn hgRecBtn" + (recording ? " on" : "")}
              title={recording ? "停止录音" : "语音转文字"}
              disabled={waiting}
              onClick={toggleVoiceInput}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm-6 9a6 6 0 0 0 12 0m-6 6v3m-3 0h6" />
              </svg>
            </button>
            <button
              type="button"
              className="hgComposeSendBtn"
              disabled={waiting || (!text.trim() && !pendingImg && !pendingFile)}
              onClick={handleSend}
            >
              发送
            </button>
          </div>
        </form>

        {showCompressModal && (
          <div className="hgModalMask" onClick={() => setShowCompressModal(false)}>
            <div className="hgGlassCard hgModalBox hgCompressSheet" onClick={(e) => e.stopPropagation()}>
              <div className="hgPhoneTopBar hgCompressHead">
                <span style={{ width: 36 }} aria-hidden="true" />
                <b>自定义压缩</b>
                <button type="button" className="hgGlassBtn hgIconOnly" onClick={() => setShowCompressModal(false)}>
                  <I n="close" size={16} />
                </button>
              </div>
              <div className="hgModalScroll">
                <div className="hgCompRow">
                  <span>压缩范围</span>
                  <select value={compRange} onChange={(e) => setCompRange(e.target.value)}>
                    <option value="keep_recent">保留最近原文</option>
                    <option value="all">全部压缩</option>
                  </select>
                </div>
                {compRange === "keep_recent" && (
                  <div className="hgCompRow">
                    <span>保留最近</span>
                    <div className="hgCompNumWrap">
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={compKeepTurns}
                        onChange={(e) => setCompKeepTurns(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                      />
                      <small>轮</small>
                    </div>
                  </div>
                )}
                <div className="hgCompRow">
                  <span>压缩方式</span>
                  <select value={compMethod} onChange={(e) => setCompMethod(e.target.value)}>
                    <option value="summary">文本摘要</option>
                    <option value="bullets">要点清单</option>
                  </select>
                </div>
                <div className="hgCompRow">
                  <span>摘要模板</span>
                  <select value={compTemplate} onChange={(e) => setCompTemplate(e.target.value)}>
                    <option value="general">通用</option>
                    <option value="roleplay">角色扮演</option>
                    <option value="tech">技术开发</option>
                  </select>
                </div>
                <div className="hgCompRow">
                  <span>压缩模型</span>
                  <select value={compModel} onChange={(e) => setCompModel(e.target.value)}>
                    <option value="">跟随对话</option>
                    {allAvailableModels.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <label className="hgCompRow">
                  <span>在新对话中继续</span>
                  <input
                    type="checkbox"
                    checked={compContinueNew}
                    onChange={(e) => setCompContinueNew(e.target.checked)}
                  />
                </label>
                <small className="hgCompStat">
                  压缩 {getCompressSlice().older.length} 条消息{compRange === "keep_recent" ? `，保留最近 ${compKeepTurns} 轮` : ""}
                </small>
                <input
                  className="hgCompFocusInput"
                  placeholder="压缩重点（可选）"
                  value={compFocus}
                  onChange={(e) => setCompFocus(e.target.value)}
                />
                {compPreview && (
                  <pre className="hgCompPreview">{compPreview}</pre>
                )}
              </div>
              <div className="hgCompFoot">
                <button type="button" className="hgGlassBtn" onClick={handleLocalCompressPreview}>
                  本地预览
                </button>
                <button
                  type="button"
                  className="hgComposeSendBtn hgCompStartBtn"
                  disabled={compressing || !getCompressSlice().older.length}
                  onClick={handleCompress}
                >
                  {compressing ? "压缩中…" : "开始压缩"}
                </button>
              </div>
            </div>
          </div>
        )}

        {showCardModal && (
          <div className="hgModalMask" onClick={() => setShowCardModal(false)}>
            <div className="hgGlassCard hgModalBox" onClick={(e) => e.stopPropagation()}>
              <div className="hgPhoneTopBar">
                <b>编辑角色卡</b>
                <button type="button" className="hgGlassBtn hgIconOnly" onClick={() => setShowCardModal(false)}>
                  <I n="close" size={16} />
                </button>
              </div>
              {s.assistants.length > 1 && (
                <div style={{ padding: "0 4px" }}>
                  <button
                    type="button"
                    className="hgGlassBtn"
                    style={{ color: "#d94b4b", borderColor: "#e58282", width: "100%" }}
                    onClick={() => deleteAssistant(a.id)}
                  >
                    删除这只小机（从角色卡注销）
                  </button>
                </div>
              )}
              <div className="hgShellTabs">
                {[
                  ["persona", "人设"],
                  ["memory", "记忆"],
                  ["api", "接口"],
                ].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={"hgGlassBtn" + (cardTab === k ? " on" : "")}
                    onClick={() => setCardTab(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="hgModalScroll">
                {cardTab === "persona" && <Companion ctx={ctx} />}
                {cardTab === "api" && <Api ctx={ctx} />}
                {cardTab === "memory" && (
                  <>
                    <MemoryFields
                      value={a.memory || { persona: "", memory: "", summary: "" }}
                      onChange={(memory) => editA({ memory })}
                    />
                    <label className="hgModalField">
                      世界书
                      <textarea
                        rows={4}
                        value={a.worldbook || ""}
                        onChange={(e) => editA({ worldbook: e.target.value })}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // ============ 2. 异步私聊窗口（玩家 / 邻居小机） ============
  if (view === "contactChat" && activeContact) {
    return (
      <main
        className={`hgPhone hgMsgShell phone-theme-${phoneTheme} phone-mat-${phoneMaterial}`}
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
            onClick={() => setView("tab")}
          >
            <I n="back" size={18} />
          </button>
          <div className="hgChatHeadMeta" style={{ alignItems: "center" }}>
            <b>{activeContact.name}</b>
            <small>{activeContact.id} · 异步不耗 token</small>
          </div>
          <span style={{ width: 40 }} aria-hidden="true" />
        </div>
        <section className="hgGlassCard hgMsgStream">
          {!activeContact.messages?.length && (
            <div className="hgEmptyTip">已建立异步会话，发出的消息会等对方上线时拉取</div>
          )}
          {(activeContact.messages || []).map((m) => (
            <div key={m.id} className={"hgMsgGroup " + (m.from === "me" ? "me" : "bot")}>
              <div className={"hgBubble " + (m.from === "me" ? "me" : "bot")}>
                <span>{m.content}</span>
              </div>
              <div className="hgMsgMeta">
                <span>{m.status === "queued" ? "异步已投递" : "已读"}</span>
                {prefs.showTimestamp && <span>{formatShortTime(m.time)}</span>}
              </div>
            </div>
          ))}
        </section>
        <form className="hgGlassCard hgComposeBox" onSubmit={sendContactMsg}>
          <div className="hgComposeRow">
            <textarea
              rows={1}
              maxLength={2000}
              placeholder="写一条异步消息（不消耗 token）"
              value={contactInput}
              onChange={(e) => setContactInput(e.target.value)}
            />
            <button type="submit" className="hgGlassBtn hgMiniChatBtn" disabled={!contactInput.trim()}>
              发送
            </button>
          </div>
        </form>
      </main>
    );
  }

  // ============ 3. 底部三栏（消息 / 通讯录 / 朋友圈） ============
  return (
    <main
      className={`hgPhone hgMsgShell phone-theme-${phoneTheme} phone-mat-${phoneMaterial}`}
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
        <b className="hgAppShellTitle">
          {tab === "list" ? "消息" : tab === "contacts" ? "通讯录" : "朋友圈"}
        </b>
        <span style={{ width: 42 }} aria-hidden="true" />
      </div>

      {tab === "list" && (
        <section className="hgTabScroll">
          {/* 顶部心情状态（只显示标题） */}
          <button
            type="button"
            className="hgGlassCard hgMoodBarBtn"
            onClick={() => {
              setMoodTitle(s.mood?.title || "");
              setMoodDetail(s.mood?.detail || "");
              setEditingMood(!editingMood);
            }}
          >
            <span className="hgMoodDot" />
            <span className="hgMoodBarText">
              {s.mood?.title ? s.mood.title : "写个状态（2～5字）"}
            </span>
            <small>编辑</small>
          </button>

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
                placeholder="此刻在干嘛或心情详情（同一只小机只触发一次）"
                value={moodDetail}
                onChange={(e) => setMoodDetail(e.target.value)}
              />
              <div className="hgMoodActions">
                <button type="button" className="hgGlassBtn" onClick={() => setEditingMood(false)}>
                  取消
                </button>
                <button type="submit" className="hgGlassBtn on">保存状态</button>
              </div>
            </form>
          )}

          <div className="hgConvList">
            {s.assistants.map((bot) => {
              const lastMsg = bot.messages?.[bot.messages.length - 1];
              return (
                <button
                  key={bot.id}
                  type="button"
                  className="hgGlassCard hgConvRow"
                  onClick={() => {
                    patch({ active: bot.id });
                    setView("botChat");
                  }}
                >
                  <span className="hgBotAvatarGlass">
                    {bot.avatar ? (
                      <img src={bot.avatar} alt={bot.name || "小机头像"} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                    ) : (
                      <Avatar look={bot.look} />
                    )}
                  </span>
                  <span className="hgConvMeta">
                    <span className="hgBotNameRow">
                      <b>{bot.name || "未命名小机"}</b>
                    </span>
                    <small>
                      {lastMsg ? lastMsg.content.slice(0, 26) : "点这里开始聊天"}
                    </small>
                  </span>
                </button>
              );
            })}
            {(s.contacts || []).map((c) => {
              const last = c.messages?.[c.messages.length - 1];
              return (
                <button
                  key={c.id}
                  type="button"
                  className="hgGlassCard hgConvRow"
                  onClick={() => {
                    setActiveContactId(c.id);
                    setView("contactChat");
                  }}
                >
                  <span className="hgContactBadge">
                    {c.kind === "bot" ? "机" : "人"}
                  </span>
                  <span className="hgConvMeta">
                    <span className="hgBotNameRow">
                      <b>{c.name}</b>
                      <span className="hgBotIdPill">{c.id}</span>
                    </span>
                    <small>{last ? last.content.slice(0, 26) : c.note || "异步会话"}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {tab === "contacts" && (
        <section className="hgTabScroll">
          <button
            type="button"
            className="hgGlassBtn on full"
            onClick={addAssistantCard}
          >
            ＋ 新建 AI 角色卡（自动分配 H_ 编号）
          </button>

          <form className="hgGlassCard hgAddContactCard" onSubmit={addContact}>
            <b>搜 ID 添加好友（异步，不消耗 token）</b>
            <div className="hgEffortSeg">
              <button
                type="button"
                className={"hgGlassBtn" + (searchKind === "bot" ? " on" : "")}
                onClick={() => setSearchKind("bot")}
              >
                别人家小机
              </button>
              <button
                type="button"
                className={"hgGlassBtn" + (searchKind === "player" ? " on" : "")}
                onClick={() => setSearchKind("player")}
              >
                别的玩家
              </button>
            </div>
            <input
              placeholder={searchKind === "bot" ? "输入 H_000001 或 sweetie_ 编号" : "输入 6 位玩家 ID 或 sweetie_ 编号"}
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
            />
            <input
              placeholder="备注名（可选）"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
            />
            <button type="submit" className="hgGlassBtn on" disabled={searching}>
              {searching ? "云端核对中…" : "加入通讯录"}
            </button>
          </form>

          <div className="hgConvList">
            {s.assistants.map((bot) => (
              <div key={bot.id} className="hgGlassCard hgConvRow">
                <span className="hgBotAvatarGlass">
                  <Avatar look={bot.look} />
                </span>
                <span className="hgConvMeta">
                  <b>{bot.name || "未命名小机"}</b>
                  <small>{bot.botId || "H_000000"} · {bot.id === s.active ? "当前正聊" : "自家小机"}</small>
                </span>
                <div className="hgModMiniBtns">
                  {s.assistants.length > 1 && (
                    <button
                      type="button"
                      className="hgMiniDelBtn"
                      style={{ color: "#d94b4b", borderColor: "#e58282" }}
                      onClick={() => deleteAssistant(bot.id)}
                    >
                      删除
                    </button>
                  )}
                </div>
              </div>
            ))}
            {(s.contacts || []).map((c) => (
              <div key={c.id} className="hgGlassCard hgConvRow">
                <span className="hgContactBadge">
                  {c.kind === "bot" ? "机" : "人"}
                </span>
                <span className="hgConvMeta">
                  <b>{c.name}</b>
                  <small>{c.id} · {c.kind === "bot" ? "别人家小机" : "玩家好友"}</small>
                </span>
                <div className="hgModMiniBtns">
                  <button
                    type="button"
                    className="hgGlassBtn hgMiniChatBtn"
                    onClick={() => {
                      setActiveContactId(c.id);
                      setView("contactChat");
                    }}
                  >
                    聊天
                  </button>
                  <button
                    type="button"
                    className="hgMiniDelBtn"
                    style={{ color: "#d94b4b", borderColor: "#e58282" }}
                    onClick={() => {
                      patch({ contacts: (s.contacts || []).filter((x) => x.id !== c.id) });
                      tell?.(`已将 ${c.name} 从通讯录删除`);
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "moments" && (
        <section className="hgTabScroll">
          <form className="hgGlassCard hgAddContactCard" onSubmit={publishMoment}>
            <b>发一条朋友圈</b>
            <textarea
              rows={2}
              maxLength={1000}
              placeholder="今天想留点什么…"
              value={momentText}
              onChange={(e) => setMomentText(e.target.value)}
            />
            {momentImg && (
              <div className="hgImgPreviewRow">
                <img src={momentImg} alt="朋友圈图片" className="hgThumbImg" />
                <button type="button" onClick={() => setMomentImg("")}>移除</button>
              </div>
            )}
            <div className="hgModelActions">
              <label className="hgGlassBtn hgImgPickBtn">
                上传图片
                <input type="file" accept="image/*" onChange={handlePickMomentImg} />
              </label>
              <button
                type="button"
                className="hgGlassBtn"
                disabled={botPosting}
                onClick={() => triggerBotMoment(null)}
              >
                {botPosting ? "发布中…" : "随机小机发一条"}
              </button>
              <button type="submit" className="hgGlassBtn on">发布</button>
            </div>
            {s.assistants.length > 1 && (
              <div className="hgModRow" style={{ flexWrap: "wrap", marginTop: "6px" }}>
                <small style={{ opacity: 0.75 }}>指定小机：</small>
                {s.assistants.map((bot) => (
                  <button
                    key={bot.id}
                    type="button"
                    className="hgMiniDelBtn"
                    disabled={botPosting}
                    onClick={() => triggerBotMoment(bot)}
                  >
                    让 {bot.name || "未命名"} 发
                  </button>
                ))}
              </div>
            )}
          </form>

          <div className="hgConvList">
            {!(s.moments || []).length && (
              <div className="hgGlassCard hgEmptyTip">
                还没有动态。以后接上画图 AI 后，涉及你和小机的图会按当前外观参数生成
              </div>
            )}
            {(s.moments || []).map((m) => {
              const liked = (m.likes || []).includes(s.human?.id || "000000");
              return (
                <article key={m.id} className="hgGlassCard hgMomentCard">
                  <div className="hgBotNameRow">
                    <b>{m.authorName}</b>
                    <small>{formatShortTime(m.time)}</small>
                  </div>
                  <p>{m.content}</p>
                  {m.image && <img src={m.image} alt="动态图" className="hgMsgImg" />}
                  {m.lookPrompt && (
                    <small className="hgLookRef">外观参考：{m.lookPrompt}</small>
                  )}
                  <div className="hgMoodActions">
                    <button
                      type="button"
                      className={"hgGlassBtn hgMiniChatBtn" + (liked ? " on" : "")}
                      onClick={() => toggleLike(m.id)}
                    >
                      {liked ? "已赞" : "赞"} {(m.likes || []).length || ""}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <footer className="hgGlassCard hgMsgTabBar">
        {[
          ["list", "消息"],
          ["moments", "朋友圈"],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={"hgMsgTabBtn" + (tab === k ? " on" : "")}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </footer>
    </main>
  );
}
