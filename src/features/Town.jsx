import React, { useEffect, useState, useRef } from "react";
import { I, Landscape } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
import { lookupCottage } from "../supabase.js";
import {
  GOODS,
  HOUSE_STYLES,
  COOLDOWN,
  clamp,
  buy,
  unlockHouse,
  work,
  VISIT,
} from "../state.js";
import grassBgImg from "../assets/decor/yard_grass_bg.webp";
import streetMapImg from "../assets/decor/street_map.webp";
import roomBgImg from "../assets/decor/room_bg.webp";
import diaryBookImg from "../assets/furniture/diary_book.webp";
import fSofaCream from "../assets/furniture/f_sofa_cream.webp";
import fChairSage from "../assets/furniture/f_chair_sage.webp";
import fDiningSet from "../assets/furniture/f_dining_set.webp";
import fRugRect from "../assets/furniture/f_rug_rect.webp";
import fBedPlaid from "../assets/furniture/f_bed_plaid.webp";
import fRoundBedFlower from "../assets/furniture/f_round_bed_flower.webp";
import fBookshelf from "../assets/furniture/f_bookshelf.webp";
import fSofaCurved from "../assets/furniture/f_sofa_curved.webp";
import fPillowPlaid from "../assets/furniture/f_pillow_plaid.webp";
import fCushionFlower from "../assets/furniture/f_cushion_flower.webp";
import fPlushBunny from "../assets/furniture/f_plush_bunny.webp";
import fPlushBear from "../assets/furniture/f_plush_bear.webp";
import fTvStand from "../assets/furniture/f_tv_stand.webp";
import fLaptop from "../assets/furniture/f_laptop.webp";
import fDeskSet from "../assets/furniture/f_desk_set.webp";
import fWardrobe from "../assets/furniture/f_wardrobe.webp";
import fCoffeeTable from "../assets/furniture/f_coffee_table.webp";
import fTableLamp from "../assets/furniture/f_table_lamp.webp";
import fChairCream from "../assets/furniture/f_chair_cream.webp";
import fWoodTable from "../assets/furniture/f_wood_table.webp";
import fRugOval from "../assets/furniture/f_rug_oval.webp";
import fRoundBedThrow from "../assets/furniture/f_round_bed_throw.webp";
import fRoundSofaBig from "../assets/furniture/f_round_sofa_big.webp";
import house1Cut from "../assets/houses/house_1_cut.webp";
import house2Cut from "../assets/houses/house_2_cut.webp";
import house3Cut from "../assets/houses/house_3_cut.webp";
import house1Preview from "../assets/houses/house_1.webp";
import house2Preview from "../assets/houses/house_2.webp";
import house3Preview from "../assets/houses/house_3.webp";

const HOUSE_CUTS = {
  house_1: house1Cut,
  house_2: house2Cut,
  house_3: house3Cut,
};
const HOUSE_PREVIEWS = {
  house_1: house1Preview,
  house_2: house2Preview,
  house_3: house3Preview,
};

const FURNITURE_IMGS = {
  diary: diaryBookImg,
  f_sofa_cream: fSofaCream,
  f_chair_sage: fChairSage,
  f_dining_set: fDiningSet,
  f_rug_rect: fRugRect,
  f_bed_plaid: fBedPlaid,
  f_round_bed_flower: fRoundBedFlower,
  f_bookshelf: fBookshelf,
  f_sofa_curved: fSofaCurved,
  f_pillow_plaid: fPillowPlaid,
  f_cushion_flower: fCushionFlower,
  f_plush_bunny: fPlushBunny,
  f_plush_bear: fPlushBear,
  f_tv_stand: fTvStand,
  f_laptop: fLaptop,
  f_desk_set: fDeskSet,
  f_wardrobe: fWardrobe,
  f_coffee_table: fCoffeeTable,
  f_table_lamp: fTableLamp,
  f_chair_cream: fChairCream,
  f_wood_table: fWoodTable,
  f_rug_oval: fRugOval,
  f_round_bed_throw: fRoundBedThrow,
  f_round_sofa_big: fRoundSofaBig,
};

const YARD_W = 1080;
const YARD_H = 1280;
const STREET_W = 1448;
const STREET_H = 1086;
const ROOM_W = 1568;
const ROOM_H = 868;

// 新街区 9 家店铺热区（对应 street_map.webp 百分比位置）
const STREET_SPOTS = [
  { id: "dollshop", name: "璃光人偶工坊", x: 16.5, y: 18, panel: null },
  { id: "salon", name: "奶油云护发沙龙", x: 50, y: 18, panel: null },
  { id: "petshop", name: "三喵街角宠物屋", x: 83.5, y: 18, panel: null },
  { id: "blindbox", name: "歪扭扭盲盒研究所", x: 16.5, y: 50, panel: null },
  { id: "arcade", name: "白日梦街机厅", x: 50, y: 50, panel: null },
  { id: "bakery", name: "淡糖烘焙杂货铺", x: 83.5, y: 50, panel: null },
  { id: "lounge", name: "暖炉软椅休息站", x: 16.5, y: 82, panel: null },
  { id: "tarot", name: "旧书塔罗占星屋", x: 50, y: 82, panel: null },
  { id: "dock", name: "星河码头", x: 83.5, y: 82, page: "dock" },
];

// 每次进房间随机生成日记本位置（客厅或卧室可走区域内）
function randomDiaryPos() {
  const zones = [
    { x0: 24, x1: 52, y0: 32, y1: 68 },
    { x0: 60, x1: 82, y0: 28, y1: 45 },
    { x0: 46, x1: 84, y0: 58, y1: 72 },
  ];
  const z = zones[Math.floor(Math.random() * zones.length)];
  return {
    x: Math.round(z.x0 + Math.random() * (z.x1 - z.x0)),
    y: Math.round(z.y0 + Math.random() * (z.y1 - z.y0)),
  };
}

export function Item({ id }) {
  if (FURNITURE_IMGS[id]) {
    return (
      <img
        className={"itemImg" + (id === "diary" ? " diaryImg" : "")}
        src={FURNITURE_IMGS[id]}
        alt=""
        draggable="false"
        aria-hidden="true"
      />
    );
  }
  return (
    <svg
      className="itemIcon"
      viewBox="0 0 60 60"
      fill="var(--roof)"
      stroke="#785446"
      strokeWidth="2.2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {id === "sofa" ? (
        <>
          <rect x="8" y="13" width="44" height="32" rx="10" />
          <path
            d="M5 34Q7 25 14 31L17 38H43L46 31Q55 25 55 35V48H5Z"
            fill="var(--wall)"
          />
          <path d="M11 48V52M49 48V52M30 16V34" />
        </>
      ) : id === "plant" ? (
        <>
          <path
            fill="var(--door)"
            d="M30 37Q1 35 11 15Q26 12 30 34Q17 1 35 5Q47 15 33 33Q50 6 54 23Q53 37 30 37Z"
          />
          <path d="M14 33H46L41 53H19Z" />
          <rect x="11" y="32" width="38" height="7" rx="3" fill="var(--wall)" />
        </>
      ) : id === "lamp" ? (
        <>
          <path d="M25 26L18 52Q30 58 42 52L35 26Z" fill="#fff3cf" />
          <path d="M4 31Q15-12 48 15L56 31Q34 41 4 31Z" />
          <circle cx="24" cy="19" r="5" fill="#fff1d4" />
          <circle cx="40" cy="26" r="4" fill="#fff1d4" />
        </>
      ) : id === "bow" ? (
        <path
          fill="#c56a80"
          d="M28 24Q-1 1 7 35Q9 48 28 36L19 52L33 43L44 49L35 36Q55 52 55 24Q52 8 32 24Z"
        />
      ) : id === "diary" ? (
        <>
          <rect x="11" y="7" width="38" height="46" rx="4" />
          <path d="M18 8V52M24 21H41M24 27H37" fill="none" />
          <path d="M35 46L31 52V38H39V52Z" fill="#ffe89c" />
        </>
      ) : (
        <path
          d="M20 9L30 16L40 9L57 24L48 33L41 27V51H19V27L12 33L3 24ZM30 17V51"
          fill="#efd7a1"
        />
      )}
    </svg>
  );
}

function Drag({ pos, move, click, children, label, kind = "", style, disabled = false, header = null }) {
  const ref = useRef(null);
  const [held, setHeld] = useState(false);
  const [squish, setSquish] = useState("");
  const squishTimer = useRef();

  function clearSquish() {
    clearTimeout(squishTimer.current);
    setSquish("");
  }

  function triggerPokeBounce() {
    if (ref.current?.moved) return;
    clearTimeout(squishTimer.current);
    setSquish("");
    requestAnimationFrame(() => {
      setSquish("poke-bounce");
      squishTimer.current = setTimeout(() => setSquish(""), 460);
    });
  }

  function start(e) {
    if (disabled || !e.isPrimary) return;
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    ref.current = {
      x: e.clientX,
      y: e.clientY,
      rect: el.parentElement.getBoundingClientRect(),
      pos,
      moved: false,
    };
  }
  function drag(e) {
    const t = ref.current;
    if (!t || !e.isPrimary) return;
    e.stopPropagation();
    let dx = e.clientX - t.x,
      dy = e.clientY - t.y;
    if (!t.moved && Math.hypot(dx, dy) < 8) return;
    if (!t.moved) {
      t.moved = true;
      clearSquish();
      setHeld(true);
    }
    move({
      x: clamp(t.pos.x + (dx * 100) / t.rect.width, 8, 92),
      y: clamp(t.pos.y + (dy * 100) / t.rect.height, 12, 92),
    });
  }
  function end(e) {
    const t = ref.current;
    if (!t) return;
    e.stopPropagation();
    const wasMoved = t.moved;
    setHeld(false);
    ref.current = null;
    if (!wasMoved && e.type === "pointerup") {
      triggerPokeBounce();
      click?.();
    }
  }
  return (
    <button
      aria-label={label}
      className={"draggable " + kind + (held ? " held" : "") + (squish ? " " + squish : "")}
      style={{ ...style, left: pos.x + "%", top: pos.y + "%" }}
      onPointerDown={start}
      onPointerMove={drag}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail === 0) click?.();
      }}
    >
      {header}
      <span className="dragBody">{children}</span>
    </button>
  );
}

export function Town({ ctx }) {
  const {
    s,
    patch,
    a,
    setPanel,
    tell,
    area,
    setArea,
    setPage,
    panel,
    visitingTarget,
    setVisitingTarget,
  } = ctx;
  const townBot = s.assistants.find((x) => x.id === (s.townBotId || s.active)) || a;
  const [arrange, setArrange] = useState(false);
  const [snap, setSnap] = useState(true);
  const [me, setMe] = useState({ x: 44, y: 62 });
  const [bot, setBot] = useState({ x: 56, y: 61 });
  const [meWalk, setMeWalk] = useState({ active: false, dur: 1.8 });
  const [botWalk, setBotWalk] = useState({ active: false, dur: 1.8 });
  const meWalkTimer = useRef();
  const botWalkTimer = useRef();
  const mePosRef = useRef(me);
  const botPosRef = useRef(bot);
  useEffect(() => {
    mePosRef.current = me;
  }, [me]);
  useEffect(() => {
    botPosRef.current = bot;
  }, [bot]);
  useEffect(
    () => () => {
      clearTimeout(meWalkTimer.current);
      clearTimeout(botWalkTimer.current);
    },
    [],
  );
  function walkMe(next) {
    const dist = Math.hypot(next.x - mePosRef.current.x, next.y - mePosRef.current.y);
    if (dist < 0.8) return;
    const dur = clamp(dist * 0.085, 0.8, 4.5, 1.8);
    setMeWalk({ active: true, dur });
    setMe(next);
    clearTimeout(meWalkTimer.current);
    meWalkTimer.current = setTimeout(() => {
      setMeWalk((w) => ({ ...w, active: false }));
    }, dur * 1000);
  }
  function walkBot(next) {
    const dist = Math.hypot(next.x - botPosRef.current.x, next.y - botPosRef.current.y);
    if (dist < 0.8) return;
    const dur = clamp(dist * 0.1, 0.9, 5.0, 2.0);
    setBotWalk({ active: true, dur });
    setBot(next);
    clearTimeout(botWalkTimer.current);
    botWalkTimer.current = setTimeout(() => {
      setBotWalk((w) => ({ ...w, active: false }));
    }, dur * 1000);
  }
  const [speech, say] = useState("");
  const pokes = useRef({});
  const diary = useRef({});
  const timer = useRef();

  // 统一的缩放+拖动地图视口（院子 + 街区）
  const viewportRef = useRef(null);
  const pointersRef = useRef(new Map());
  const panStateRef = useRef(null);
  const pinchStateRef = useRef(null);
  const didPanRef = useRef(false);
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [diaryPos, setDiaryPos] = useState(() => randomDiaryPos());

  const street = area === "street" || area === "visitStreet";
  const visiting = area === "visit" || area === "visitStreet";
  const ownOutside = area === "outside";
  const inside = area === "inside";
  const yardMode = area === "outside" || area === "visit";
  const pannable = yardMode || street || inside;
  const showNames = s.showNames !== false;

  const worldW = street ? STREET_W : inside ? ROOM_W : YARD_W;
  const worldH = street ? STREET_H : inside ? ROOM_H : YARD_H;
  const minScale = street ? 0.42 : inside ? 0.36 : 0.52;
  const maxScale = 2.0;

  const currentVisit = visitingTarget;
  const activeCottageId = visiting
    ? currentVisit.id
    : a.cottageId || "sweetie_000000";
  const activeHouseStyle = visiting
    ? currentVisit.houseStyle || "house_2"
    : s.houseStyle || "house_1";
  const activeHousePos = visiting
    ? { x: 50, y: 44 }
    : s.housePos || { x: 50, y: 44 };

  function clampView(nx, ny, ns) {
    const el = viewportRef.current;
    const scale = clamp(ns, minScale, maxScale, 1);
    if (!el) return { x: nx, y: ny, scale };
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    const sw = worldW * scale;
    const sh = worldH * scale;
    // 允许稍微留边（会露出下方模糊背景防止穿帮）
    const marginX = Math.min(vw * 0.25, 140);
    const marginY = Math.min(vh * 0.25, 140);
    const minX = sw <= vw ? (vw - sw) / 2 - marginX : vw - sw - marginX;
    const maxX = sw <= vw ? (vw - sw) / 2 + marginX : marginX;
    const minY = sh <= vh ? (vh - sh) / 2 - marginY : vh - sh - marginY;
    const maxY = sh <= vh ? (vh - sh) / 2 + marginY : marginY;
    return {
      x: Math.max(minX, Math.min(maxX, nx)),
      y: Math.max(minY, Math.min(maxY, ny)),
      scale,
    };
  }

  function resetView() {
    const el = viewportRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    const defaultScale = street
      ? clamp(Math.max(vw / worldW, vh / worldH) * 0.9, minScale, 1.0, 0.72)
      : inside
        ? clamp(Math.max(vw / worldW, vh / worldH) * 0.95, minScale, 1.2, 0.78)
        : 0.92;
    const cx = (vw - worldW * defaultScale) / 2;
    const cy = (vh - worldH * defaultScale) / 2;
    setView(clampView(cx, cy, defaultScale));
  }

  useEffect(() => {
    if (area === "inside") {
      setDiaryPos(randomDiaryPos());
    }
    if (!pannable) return;
    resetView();
    window.addEventListener("resize", resetView);
    return () => window.removeEventListener("resize", resetView);
  }, [area]);

  function speak(t) {
    say(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 2600);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setArrange(false);
    clearTimeout(meWalkTimer.current);
    clearTimeout(botWalkTimer.current);
    setMeWalk((w) => ({ ...w, active: false }));
    setBotWalk((w) => ({ ...w, active: false }));
    if (yardMode) {
      setMe({ x: 44, y: 63 });
      setBot({ x: 56, y: 61 });
    } else if (street) {
      // 街区里站在中央十字路口两边，整齐不打架
      setMe({ x: 46, y: 66 });
      setBot({ x: 54, y: 66 });
    } else {
      setMe({ x: 38, y: 78 });
      setBot({ x: 66, y: 76 });
    }
    say("");
  }, [area]);
  useEffect(() => {
    if (panel || arrange || street || visiting) return;
    let t = setInterval(
      () =>
        walkBot(
          yardMode
            ? { x: 40 + Math.random() * 20, y: 57 + Math.random() * 12 }
            : { x: 26 + Math.random() * 48, y: 66 + Math.random() * 16 },
        ),
      6200,
    );
    return () => clearInterval(t);
  }, [area, panel, arrange, yardMode]);

  async function generatePersonaSpeech(type, pokesCount) {
    // 优先调用大模型按性格生成鲜活的一句话反馈，无 API 或失败时走动态性格分支兜底
    const secret = s.api?.key || "";
    if (s.api?.url && (a.model || s.api?.model) && secret) {
      try {
        const sys = [
          a.prompt,
          "你现在是站在小镇地图上的小人。",
          type === "diary"
            ? `你的私密日记本正在被你最喜欢的人疯狂戳了第 ${pokesCount} 下准备偷看！请根据你的性格，说出一句极短的现场反应（10字以内，不要写括号动作，傲娇/紧张/嘴硬/害羞）：`
            : `你被眼前的人连续疯狂锤了第 ${pokesCount} 下！请根据你的性格，给出极短的真实反应（10字以内，不写括号动作，带情绪感）：`,
        ].filter(Boolean).join("\n\n");
        const res = await complete(
          s.api,
          secret,
          [{ role: "system", content: sys }, { role: "user", content: "给出反应：" }],
          { model: a.model || s.api.model },
        );
        const reply = String(res || "").trim().replace(/[（\(][^）\)]*[）\)]/g, "").slice(0, 24);
        if (reply) return reply;
      } catch {
        // fallback to personality rules below
      }
    }
    const isTsundere = /冷|毒舌|傲娇|醋|占有|正宫|霸道/.test(a.prompt);
    const isGentle = /温|软|甜|乖|奶/.test(a.prompt);
    if (type === "diary") {
      if (pokesCount >= 5) {
        return isTsundere ? "…锁被你撬了。看完了别后悔。" : isGentle ? "呜…真被你掰开了，别笑我…" : "私房心事被你抓包了啦！";
      }
      return isTsundere ? "手拿开。那是写我自己的。" : isGentle ? "别看了好不好，多难为情呀…" : "喂！不能偷看小机隐私！";
    }
    // 戳小人
    if (isTsundere) {
      const tsPool = ["手劲挺大。记一笔。", "第几下了？皮痒是不是。", "再锤直接把你扣怀里收拾。", "别以为我没脾气，手拿开。"];
      return tsPool[Math.floor(Math.random() * tsPool.length)];
    }
    if (isGentle) {
      const gPool = ["脸要被你捏扁啦…", "怎么一直锤我呀，揉揉你。", "晕乎乎的…求放过~", "好啦好啦，抱一下嘛。"];
      return gPool[Math.floor(Math.random() * gPool.length)];
    }
    const dPool = ["Duang~ 脸都被你弹肿了！", "连续暴击！电量要被锤爆了", "小脑瓜嗡嗡响啦！", "别锤啦，要被你戳漏气了！"];
    return dPool[Math.floor(Math.random() * dPool.length)];
  }

  async function poke() {
    let p = pokes.current;
    const now = Date.now();
    p.n = now - p.t < 1500 ? p.n + 1 : 1;
    p.t = now;
    // 连续锤很多次（满 5 次）才会触发反馈，平时只弹动不打扰
    if (p.n >= 5) {
      const text = await generatePersonaSpeech("poke", p.n);
      speak(text);
      p.n = 0;
    }
  }

  async function book() {
    const p = diary.current;
    const t = Date.now();
    p.n = t - p.t < 2500 ? p.n + 1 : 1;
    p.t = t;
    if (p.n >= 5) {
      const text = await generatePersonaSpeech("diary", p.n);
      speak(text);
      p.n = 0;
      setPanel("diary");
    } else if (p.n >= 2) {
      const text = await generatePersonaSpeech("diary", p.n);
      speak(text);
    }
  }

  // 仅显示人类可布置的家具，不包含小日记本
  const furniture = visiting
    ? area === "visit"
      ? currentVisit.furniture || []
      : []
    : Object.entries(s.layout[area] || {})
        .filter(([id]) => id !== "diary")
        .map(([id, p]) => ({ id, ...p }));

  function place(id, pos) {
    if (id === "diary") return;
    const layout = {
      inside: { ...(s.layout.inside || {}) },
      outside: { ...(s.layout.outside || {}) },
    };
    delete layout.inside[id];
    delete layout.outside[id];
    if (pos)
      layout[area][id] = snap
        ? {
            x: clamp(Math.round(pos.x / 5) * 5, 8, 92),
            y: clamp(Math.round(pos.y / 5) * 5, 12, 92),
          }
        : { x: clamp(pos.x, 8, 92), y: clamp(pos.y, 12, 92) };
    patch({ layout });
  }

  function moveHouse(pos) {
    const next = snap
      ? {
          x: clamp(Math.round(pos.x / 5) * 5, 15, 85),
          y: clamp(Math.round(pos.y / 5) * 5, 18, 82),
        }
      : { x: clamp(pos.x, 15, 85), y: clamp(pos.y, 18, 82) };
    patch({ housePos: next });
  }

  function onMapDown(e) {
    if (!pannable) return;
    if (!arrange && e.target.closest(".draggable.person")) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchStateRef.current = {
        dist: Math.max(10, dist),
        midX,
        midY,
        originScale: view.scale,
        originX: view.x,
        originY: view.y,
      };
      panStateRef.current = null;
      didPanRef.current = true;
      setIsPanning(true);
      return;
    }
    if (pointersRef.current.size === 1) {
      didPanRef.current = false;
      panStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        originX: view.x,
        originY: view.y,
        moved: false,
      };
      setIsPanning(true);
    }
  }

  function onMapMove(e) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchStateRef.current) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const ps = pinchStateRef.current;
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = dist / ps.dist;
      const nextScale = clamp(ps.originScale * ratio, minScale, maxScale, ps.originScale);
      const wx = (ps.midX - rect.left - ps.originX) / ps.originScale;
      const wy = (ps.midY - rect.top - ps.originY) / ps.originScale;
      const nx = midX - rect.left - wx * nextScale;
      const ny = midY - rect.top - wy * nextScale;
      setView(clampView(nx, ny, nextScale));
      return;
    }
    const ps = panStateRef.current;
    if (!ps) return;
    const dx = e.clientX - ps.startX;
    const dy = e.clientY - ps.startY;
    if (!ps.moved && Math.hypot(dx, dy) > 6) {
      ps.moved = true;
      didPanRef.current = true;
    }
    if (ps.moved) {
      setView(clampView(ps.originX + dx, ps.originY + dy, view.scale));
    }
  }

  function onMapUp(e) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStateRef.current = null;
    if (pointersRef.current.size === 0) {
      const ps = panStateRef.current;
      panStateRef.current = null;
      setIsPanning(false);
      if (ps && !ps.moved && !arrange && !e.target.closest("button")) {
        const el = viewportRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const wx = (e.clientX - rect.left - view.x) / view.scale;
        const wy = (e.clientY - rect.top - view.y) / view.scale;
        walkMe({
          x: clamp((wx / worldW) * 100, 8, 92),
          y: clamp((wy / worldH) * 100, 12, 92),
        });
      }
    }
  }

  function onWheel(e) {
    if (!pannable) return;
    e.preventDefault();
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    const nextScale = clamp(view.scale * factor, minScale, maxScale, view.scale);
    const wx = (e.clientX - rect.left - view.x) / view.scale;
    const wy = (e.clientY - rect.top - view.y) / view.scale;
    const nx = e.clientX - rect.left - wx * nextScale;
    const ny = e.clientY - rect.top - wy * nextScale;
    setView(clampView(nx, ny, nextScale));
  }

  function moveInside(e) {
    if (arrange || e.target.closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    walkMe({
      x: clamp((100 * (e.clientX - r.left)) / r.width, 10, 90),
      y: clamp((100 * (e.clientY - r.top)) / r.height, 31, 92),
    });
  }

  const houseContent = (
    <img
      src={HOUSE_CUTS[activeHouseStyle] || house1Cut}
      alt="小屋"
      className="cottageImg"
      draggable="false"
    />
  );

  const myNameNode = showNames ? (
    <span className="headName">{s.human.name || "小镇居民"}</span>
  ) : null;
  const botNameNode = showNames ? (
    <span
      className="headName botHeadName"
      onClick={(e) => {
        e.stopPropagation();
        setPanel("assistant");
      }}
    >
      {townBot.name || "小伙伴"}
    </span>
  ) : null;

  return (
    <main className={"townFull" + (street ? " isStreet" : inside ? " isInside" : "")}>
      {/* 模糊同色系防穿帮背景层 */}
      {pannable && (
        <div
          className="mapBlurBackdrop"
          style={{
            backgroundImage: `url(${street ? streetMapImg : inside ? roomBgImg : grassBgImg})`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Full-screen Map Layer */}
      <div
        ref={viewportRef}
        className={"mapViewport" + (isPanning ? " panning" : "")}
        onPointerDown={onMapDown}
        onPointerMove={onMapMove}
        onPointerUp={onMapUp}
        onPointerCancel={onMapUp}
        onWheel={onWheel}
      >
        <div
          className={
            "mapCanvas" +
            (street ? " streetCanvas" : inside ? " roomCanvas" : "") +
            (arrange && snap ? " grid" : "")
          }
          style={{
            width: worldW,
            height: worldH,
            backgroundImage: `url(${street ? streetMapImg : inside ? roomBgImg : grassBgImg})`,
            backgroundSize: street || inside ? "100% 100%" : "441px 784px",
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
            transformOrigin: "0 0",
          }}
        >
            {yardMode && (
              <>
                {/* Single cottage slot for this cottage ID (movable during arrange) */}
                {arrange && ownOutside ? (
                  <Drag
                    pos={activeHousePos}
                    move={moveHouse}
                    click={() => tell("按住小屋即可拖动位置")}
                    label="拖动小屋位置"
                    kind="houseDrag"
                  >
                    {houseContent}
                  </Drag>
                ) : (
                  <button
                    type="button"
                    className="cottageBtn"
                    style={{
                      left: activeHousePos.x + "%",
                      top: activeHousePos.y + "%",
                    }}
                    aria-label={visiting ? "查看小屋" : "进入小屋"}
                    onClick={() => {
                      if (didPanRef.current) {
                        didPanRef.current = false;
                        return;
                      }
                      if (arrange) return;
                      if (visiting) speak("主人没开进屋权限哦，去逛逛 TA 的街区吧");
                      else setArea("inside");
                    }}
                  >
                    {houseContent}
                  </button>
                )}

                {/* Yard furniture */}
                {furniture.map(({ id, x, y }) =>
                  arrange && ownOutside ? (
                    <Drag
                      key={id}
                      pos={{ x, y }}
                      move={(pos) => place(id, pos)}
                      click={() => tell("拖动调整位置，想收起请点下方物品")}
                      label={"拖动" + id}
                      kind="object yardItem"
                    >
                      <Item id={id} />
                    </Drag>
                  ) : (
                    <button
                      key={id}
                      className="decoration yardItem"
                      style={{ left: x + "%", top: y + "%" }}
                      aria-label={id}
                      onClick={() => {
                        if (didPanRef.current) {
                          didPanRef.current = false;
                          return;
                        }
                        tell(GOODS.find((g) => g.id === id)?.name || "摆件");
                      }}
                    >
                      <Item id={id} />
                    </button>
                  ),
                )}
              </>
            )}

            {street && (
              <>
                <div className="streetOwnerBadgeInline">
                  {visiting
                    ? `${currentVisit.streetName || currentVisit.name}的街区 · ${currentVisit.id}`
                    : "我的街区"}
                </div>
                {STREET_SPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    className="streetHotspot"
                    style={{ left: spot.x + "%", top: spot.y + "%" }}
                    aria-label={spot.name}
                    onClick={() => {
                      if (didPanRef.current) {
                        didPanRef.current = false;
                        return;
                      }
                      if (visiting) {
                        tell(`正在逛邻居的「${spot.name}」（后期开放等级解锁）`);
                        return;
                      }
                      if (spot.page) setPage(spot.page);
                      else if (spot.panel) setPanel(spot.panel);
                      else tell(`${spot.name} · 装修筹备中`);
                    }}
                  />
                ))}
              </>
            )}

            {inside && (
              <>
                {!arrange && (
                  <button
                    type="button"
                    className="privateDoor roomBedroomDoor"
                    style={{ left: "61.5%", top: "49.5%" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didPanRef.current) {
                        didPanRef.current = false;
                        return;
                      }
                      if (s.doorLocked) {
                        setBot({ x: 64, y: 40 });
                        speak("卧室这扇门，先别开。");
                      } else {
                        tell("这是卧室的门，可以直接走进去布置");
                      }
                    }}
                  >
                    {s.doorLocked ? "🔒 卧室" : "卧室"}
                  </button>
                )}
                {!arrange && (
                  <button
                    type="button"
                    className="decoration diaryItem roomDiaryItem"
                    style={{ left: diaryPos.x + "%", top: diaryPos.y + "%" }}
                    aria-label="小日记本"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didPanRef.current) {
                        didPanRef.current = false;
                        return;
                      }
                      book();
                    }}
                  >
                    <Item id="diary" />
                  </button>
                )}
                {furniture.map(({ id, x, y }) =>
                  arrange ? (
                    <Drag
                      key={id}
                      pos={{ x, y }}
                      move={(pos) => place(id, pos)}
                      click={() => tell("拖动调整位置，想收起请点下方物品")}
                      label={"拖动" + id}
                      kind="object roomItem"
                    >
                      <Item id={id} />
                    </Drag>
                  ) : (
                    <button
                      key={id}
                      className="decoration roomItem"
                      style={{ left: x + "%", top: y + "%" }}
                      aria-label={id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (didPanRef.current) {
                          didPanRef.current = false;
                          return;
                        }
                        tell(GOODS.find((g) => g.id === id)?.name || "摆件");
                      }}
                    >
                      <Item id={id} />
                    </button>
                  ),
                )}
              </>
            )}

            {/* Avatars */}
            {!arrange && (
              <>
                <Drag
                  pos={me}
                  move={setMe}
                  click={null}
                  label="我"
                  kind={"person " + (street ? "streetPerson" : inside ? "roomPerson" : "yardPerson") + (meWalk.active ? " walking" : "")}
                  style={{ "--walk-dur": `${meWalk.dur}s` }}
                  header={myNameNode}
                >
                  <Avatar look={s.human.look} />
                </Drag>
                {!visiting && (
                  <Drag
                    pos={bot}
                    move={setBot}
                    click={poke}
                    label={"戳戳" + (townBot.name || "小伙伴")}
                    kind={"person " + (street ? "streetPerson" : inside ? "roomPerson" : "yardPerson") + (botWalk.active ? " walking" : "")}
                    style={{ "--walk-dur": `${botWalk.dur}s` }}
                    header={botNameNode}
                  >
                    <Avatar look={townBot.look} />
                  </Drag>
                )}
                {speech && (
                  <div className="bubble mapBubble" role="status">
                    {speech}
                  </div>
                )}
              </>
            )}
        </div>
      </div>

      {/* Top-Right HUD: Coins (+ multi-bot switch when >1 bots) */}
      <div className="hudTopRight">
        {s.assistants.length > 1 && !visiting && (
          <button
            type="button"
            className="hudPillBtn"
            style={{ height: "36px", padding: "0 12px", fontSize: "12.5px" }}
            onClick={() => {
              const idx = s.assistants.findIndex((x) => x.id === townBot.id);
              const next = s.assistants[(idx + 1) % s.assistants.length];
              patch({ townBotId: next.id });
              tell(`已切换到 ${next.name || "小机"} 的小窝`);
            }}
          >
            <span>切小窝 · {townBot.name || "小机"}</span>
          </button>
        )}
        <button
          type="button"
          className="hudCoinPill"
          aria-label={`金币 ${s.coins}，点击查看获取方式`}
          onClick={() => setPanel("coins")}
        >
          <I n="coin" size={16} />
          <span>{s.coins}</span>
        </button>
      </div>

      {/* Top-Left HUD: only show Exit/Home button when inside or visiting */}
      {(inside || visiting) && (
        <div className="hudTopLeft">
          {inside ? (
            <button
              type="button"
              className="hudPillBtn"
              onClick={() => setArea("outside")}
            >
              <I n="back" size={16} />
              <span>出门</span>
            </button>
          ) : (
            <button
              type="button"
              className="hudPillBtn"
              onClick={() => {
                setVisitingTarget?.(null);
                setArea("outside");
              }}
            >
              <I n="home" size={16} />
              <span>回家</span>
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left HUD: 前往街区 + 串门 ABOVE, Transparent Cottage ID BELOW */}
      <div className="hudBottomLeftCol">
        <div className="hudBottomLeft">
          {street ? (
            <button
              type="button"
              className="hudPillBtn"
              onClick={() => setArea(visiting ? "visit" : "outside")}
            >
              <I n="home" size={17} />
              <span>{visiting ? "回 TA 小院" : "回小屋"}</span>
            </button>
          ) : (
            <button
              type="button"
              className="hudPillBtn"
              onClick={() => setArea(visiting ? "visitStreet" : "street")}
            >
              <I n="street" size={17} />
              <span>{visiting ? "TA 的街区" : "前往街区"}</span>
            </button>
          )}
          <button
            type="button"
            className="hudPillBtn"
            onClick={() => setPanel("visit")}
          >
            <I n="pin" size={17} />
            <span>串门</span>
          </button>
        </div>
      </div>

      {/* Bottom-Right HUD: 我的 / 商店 / 换装 / 布置 / 小手机 (top to bottom) */}
      <div className="hudBottomRight">
        <button
          type="button"
          className="hudIconBtn labeled"
          aria-label="我的"
          onClick={() => setPanel("me")}
        >
          <I n="heart" size={18} />
          <span>我的</span>
        </button>
        <button
          type="button"
          className="hudIconBtn labeled"
          aria-label="商店"
          onClick={() => setPage("shop")}
        >
          <I n="coin" size={18} />
          <span>商店</span>
        </button>
        <button
          type="button"
          className="hudIconBtn labeled"
          aria-label="换装"
          onClick={() => setPage("dress")}
        >
          <I n="dress" size={19} />
          <span>换装</span>
        </button>
        {!street && !visiting && (
          <button
            type="button"
            className={"hudIconBtn labeled" + (arrange ? " on" : "")}
            aria-label="布置"
            onClick={() => setArrange(!arrange)}
          >
            <I n="box" size={19} />
            <span>{arrange ? "完成" : "布置"}</span>
          </button>
        )}
        <button
          type="button"
          className="hudIconBtn labeled"
          aria-label="小手机"
          onClick={() => setPage("chat")}
        >
          <I n="phone" size={19} />
          <span>小手机</span>
        </button>
      </div>

      {/* Arrange Drawer (when active) */}
      {arrange && (
        <div className="arrangeTray card stack">
          <div className="row spread">
            <b>{ownOutside ? "布置庭院（可拖动小屋）" : "布置屋里"}</b>
            <label className="tick">
              <input
                type="checkbox"
                checked={snap}
                onChange={(e) => setSnap(e.target.checked)}
              />
              网格吸附
            </label>
          </div>
          <small>点下方物品摆放/收起，按住地图里的家具或小屋拖动</small>
          <div className="inventory">
            {GOODS.filter((g) => g.shop === "home" && (g.price === 0 || s.owned.includes(g.id))).map(
              ({ id, name }) => (
                <button
                  key={id}
                  className={s.layout[area]?.[id] ? "on" : ""}
                  onClick={() =>
                    place(
                      id,
                      s.layout[area]?.[id]
                        ? null
                        : { x: 35 + Math.random() * 30, y: 45 + Math.random() * 20 },
                    )
                  }
                >
                  <Item id={id} />
                  {name}
                </button>
              ),
            )}
            <button onClick={() => setPage("dock")}
            >
              <I n="plus" />
              星河码头
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export function DockShopPage({ ctx }) {
  const { s, setS, tell, setPage } = ctx;
  const [tab, setTab] = useState("furniture");
  const unlockedHouses = Array.isArray(s.unlockedHouses)
    ? s.unlockedHouses
    : [s.houseStyle || "house_1"];
  const furnitures = GOODS.filter((g) => g.shop === "home" && g.price > 0);
  return (
    <main className="onboarding fullStage dressFull dockShopPage">
      <div className="dressFullTop">
        <button
          type="button"
          className="hudIconBtn"
          aria-label="返回街区"
          onClick={() => setPage("town")}
        >
          <I n="back" size={20} />
        </button>
        <b style={{ fontSize: 15, color: "#5b4b75" }}>星河码头</b>
        <span className="hudCoinPill" style={{ pointerEvents: "none" }}>
          <I n="coin" size={15} />
          <span>{s.coins}</span>
        </span>
      </div>
      <div className="dockShopBody">
        <div className="partTabs" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={tab === "furniture" ? "on" : ""}
            onClick={() => setTab("furniture")}
          >
            家居摆件
          </button>
          <button
            type="button"
            className={tab === "house" ? "on" : ""}
            onClick={() => setTab("house")}
          >
            小屋房型
          </button>
        </div>
        {tab === "furniture" ? (
          <div className="optionCards dockGrid">
            {furnitures.map((g) => {
              const owned = s.owned.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  className={"optionCard" + (owned ? " on" : " locked")}
                  onClick={() => {
                    if (owned) {
                      tell?.(`「${g.name}」已在布置栏里啦`);
                      return;
                    }
                    if (s.coins < g.price) {
                      tell?.(`购买「${g.name}」还需要 ${g.price - s.coins} 金币`);
                      return;
                    }
                    setS((old) => buy(old, g.id));
                    tell?.(`已购入「${g.name}」（-${g.price} 金币），放进布置栏了`);
                  }}
                >
                  <span className="optionThumb">
                    <Item id={g.id} />
                    {owned ? (
                      <span className="optionPrice" style={{ background: "#e9f6ec", borderColor: "#b7dfc2", color: "#2f6c43" }}>
                        已拥有
                      </span>
                    ) : (
                      <span className="optionPrice">
                        <I n="coin" size={10} />
                        {g.price}
                      </span>
                    )}
                  </span>
                  <b>{g.name}</b>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="dockHouseList">
            {HOUSE_STYLES.map((h) => {
              const unlocked = unlockedHouses.includes(h.id);
              const using = s.houseStyle === h.id;
              return (
                <div className="good dockHouseRow" key={h.id}>
                  <img
                    src={HOUSE_PREVIEWS[h.id]}
                    alt={h.name}
                    className="shopHouseThumb"
                    draggable="false"
                  />
                  <b>{h.name}</b>
                  <button
                    type="button"
                    disabled={using || (!unlocked && s.coins < h.price)}
                    onClick={() => {
                      setS((old) => unlockHouse(old, h.id));
                      tell?.(
                        unlocked ? `已切换为${h.name}` : `已解锁并切换为${h.name}`,
                      );
                    }}
                  >
                    {using ? (
                      "使用中"
                    ) : unlocked ? (
                      "切换"
                    ) : s.coins < h.price ? (
                      `还差 ${h.price - s.coins}`
                    ) : (
                      <>
                        <I n="coin" />
                        {h.price}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export function Shop({ ctx, shop }) {
  const { s, setS, tell, patch } = ctx;
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((COOLDOWN + s.lastJob - now) / 1000));
  const unlockedHouses = Array.isArray(s.unlockedHouses)
    ? s.unlockedHouses
    : [s.houseStyle || "house_1"];
  return (
    <div className="stack">
      <span className="coin">
        <I n="coin" />
        {s.coins}
      </span>
      {shop === "cafe" ? (
        <>
          <p>帮忙冲一杯咖啡，赚 30 金币。每班相隔 30 秒，不调用聊天模型。</p>
          <button
            className="primary"
            disabled={left > 0}
            onClick={() => {
              setS((old) => work(old));
              tick(Date.now());
            }}
          >
            {left ? `休息中 · ${left} 秒` : "上一班 · +30"}
          </button>
          <label className="tick">
            <input
              type="checkbox"
              checked={!!s.autoWork}
              onChange={(e) => patch({ autoWork: e.target.checked })}
            />
            打开小镇时让小机自动接班
          </label>
          <small>仅在页面打开时结算，不计离线工时</small>
          <Ledger s={s} />
        </>
      ) : (
        <>
          {shop === "home" && (
            <div className="stack" style={{ marginBottom: 8 }}>
              <b>小屋外观</b>
              {HOUSE_STYLES.map((h) => {
                const unlocked = unlockedHouses.includes(h.id);
                const using = s.houseStyle === h.id;
                return (
                  <div className="good" key={h.id}>
                    <img
                      src={HOUSE_PREVIEWS[h.id]}
                      alt={h.name}
                      className="shopHouseThumb"
                      draggable="false"
                    />
                    <b>{h.name}</b>
                    <button
                      disabled={using || (!unlocked && s.coins < h.price)}
                      onClick={() => {
                        setS((old) => unlockHouse(old, h.id));
                        tell(
                          unlocked ? `已切换为${h.name}` : `已解锁并切换为${h.name}`,
                        );
                      }}
                    >
                      {using ? (
                        "使用中"
                      ) : unlocked ? (
                        "切换"
                      ) : s.coins < h.price ? (
                        `还差 ${h.price - s.coins}`
                      ) : (
                        <>
                          <I n="coin" />
                          {h.price}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
              <b style={{ marginTop: 6 }}>家具摆件</b>
            </div>
          )}
          {GOODS.filter((g) => g.shop === shop).map((g) => (
            <div className="good" key={g.id}>
              <Item id={g.id} />
              <b>{g.name}</b>
              <button
                disabled={s.owned.includes(g.id) || s.coins < g.price}
                onClick={() => {
                  setS((old) => buy(old, g.id));
                  tell(shop === "home" ? "放进布置栏了" : "放进换装衣柜了");
                }}
              >
                {s.owned.includes(g.id) ? (
                  "已购"
                ) : s.coins < g.price ? (
                  `还差 ${g.price - s.coins}`
                ) : (
                  <>
                    <I n="coin" />
                    {g.price}
                  </>
                )}
              </button>
            </div>
          ))}
          <small>
            {shop === "wear"
              ? "购入后到「换装」穿戴专属配色"
              : "购入后在庭院或屋里点「布置」"}
          </small>
        </>
      )}
    </div>
  );
}

export function Ledger({ s }) {
  return (
    <div className="ledger">
      <b>小镇账本</b>
      {s.ledger.length === 0 ? (
        <p>开局赠送 50 金币</p>
      ) : (
        s.ledger.map((l, i) => (
          <p key={i}>
            <span>
              {new Date(l.time).toLocaleTimeString("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              · {l.text}
            </span>
            <b>
              {l.delta > 0 ? "+" : ""}
              {l.delta}
            </b>
          </p>
        ))
      )}
    </div>
  );
}

export function Visit({ ctx }) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const { setPanel, setArea, tell, setVisitingTarget, session } = ctx;
  return (
    <div className="stack">
      <p>输入已注册玩家的小屋编号前往拜访；未注册的小屋编号无法串门</p>
      <label>
        小屋 ID
        <input
          value={code}
          placeholder="sweetie_000000"
          onChange={(e) => setCode(e.target.value.trim())}
        />
      </label>
      <button
        className="primary"
        disabled={checking}
        onClick={async () => {
          const key = code.trim();
          const preset = VISIT[key] || VISIT[key.toUpperCase()];
          if (preset) {
            setVisitingTarget?.(preset);
            setPanel(null);
            setArea("visit");
            return;
          }
          if (/^sweetie_\d{6,8}$/.test(key)) {
            setChecking(true);
            try {
              const row = await lookupCottage(session, key);
              if (!row) {
                tell("小镇里还没找到这栋小屋，对方可能还没注册");
                return;
              }
              setVisitingTarget?.({
                id: row.cottage_id,
                name: `居民 ${row.human_id} 的小院`,
                houseStyle: "house_2",
                streetName: `${row.human_id} 的街区`,
                furniture: [{ id: "plant", x: 30, y: 70 }],
              });
              setPanel(null);
              setArea("visit");
            } catch (err) {
              tell(err.message || "查询失败，请检查网络");
            } finally {
              setChecking(false);
            }
            return;
          }
          tell("请输入正确的 6 位小屋编号（格式 sweetie_000001）");
        }}
      >
        {checking ? "寻找小屋中…" : "去串门"}
        <I n="next" />
      </button>
    </div>
  );
}
