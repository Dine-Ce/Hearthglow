import React, { useEffect, useState, useRef } from "react";
import { I, Landscape } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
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

const shops = { cafe: "打工咖啡馆", wear: "衣饰铺", home: "家具小店" };
const WORLD_W = 1080;
const WORLD_H = 1280;
// 小日记本位置由小机自行决定，不开放给人类手动布置
const BOT_DIARY_POS = { x: 64, y: 69 };

function Item({ id }) {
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

function Drag({ pos, move, click, children, label, kind = "", disabled = false }) {
  const ref = useRef(null);
  const [held, setHeld] = useState(false);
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
    setHeld(true);
  }
  function drag(e) {
    const t = ref.current;
    if (!t || !e.isPrimary) return;
    e.stopPropagation();
    let dx = e.clientX - t.x,
      dy = e.clientY - t.y;
    if (!t.moved && Math.hypot(dx, dy) < 6) return;
    t.moved = true;
    move({
      x: clamp(t.pos.x + (dx * 100) / t.rect.width, 8, 92),
      y: clamp(t.pos.y + (dy * 100) / t.rect.height, 12, 92),
    });
  }
  function end(e) {
    const t = ref.current;
    if (!t) return;
    e.stopPropagation();
    setHeld(false);
    ref.current = null;
    if (!t.moved && e.type === "pointerup") click?.();
  }
  return (
    <button
      aria-label={label}
      className={"draggable " + kind + (held ? " held" : "")}
      style={{ left: pos.x + "%", top: pos.y + "%" }}
      onPointerDown={start}
      onPointerMove={drag}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail === 0) click?.();
      }}
    >
      <span>{children}</span>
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
  const [arrange, setArrange] = useState(false);
  const [snap, setSnap] = useState(true);
  const [me, setMe] = useState({ x: 44, y: 62 });
  const [bot, setBot] = useState({ x: 56, y: 61 });
  const [speech, say] = useState("");
  const pokes = useRef({});
  const diary = useRef({});
  const timer = useRef();

  // Pannable map viewport state
  const viewportRef = useRef(null);
  const panState = useRef(null);
  const didPanRef = useRef(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const street = area === "street" || area === "visitStreet";
  const visiting = area === "visit" || area === "visitStreet";
  const ownOutside = area === "outside";
  const inside = area === "inside";
  const yardMode = area === "outside" || area === "visit";
  const showNames = s.showNames !== false;

  const currentVisit = visitingTarget || VISIT.sweetie_00000001;
  const activeCottageId = visiting
    ? currentVisit.id
    : a.cottageId || "sweetie_00000000";
  const activeHouseStyle = visiting
    ? currentVisit.houseStyle || "house_2"
    : s.houseStyle || "house_1";
  const activeHousePos = visiting
    ? { x: 50, y: 44 }
    : s.housePos || { x: 50, y: 44 };

  function clampPan(nx, ny) {
    const el = viewportRef.current;
    if (!el) return { x: nx, y: ny };
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    const minX = Math.min(0, vw - WORLD_W);
    const minY = Math.min(0, vh - WORLD_H);
    return {
      x: Math.max(minX, Math.min(0, nx)),
      y: Math.max(minY, Math.min(0, ny)),
    };
  }

  function centerMap() {
    const el = viewportRef.current;
    if (!el) return;
    const cx = (el.clientWidth - WORLD_W) / 2;
    const cy = (el.clientHeight - WORLD_H) / 2;
    setPan(clampPan(cx, cy));
  }

  useEffect(() => {
    centerMap();
    window.addEventListener("resize", centerMap);
    return () => window.removeEventListener("resize", centerMap);
  }, [area]);

  function speak(t) {
    say(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 2600);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setArrange(false);
    if (yardMode) {
      setMe({ x: 44, y: 62 });
      setBot({ x: 56, y: 61 });
    } else {
      setMe({ x: 37, y: 78 });
      setBot({ x: 66, y: 74 });
    }
    say("");
  }, [area]);
  useEffect(() => {
    if (panel || arrange || street || visiting) return;
    let t = setInterval(
      () =>
        setBot(
          yardMode
            ? { x: 38 + Math.random() * 24, y: 55 + Math.random() * 14 }
            : { x: 18 + Math.random() * 64, y: 62 + Math.random() * 22 },
        ),
      5600,
    );
    return () => clearInterval(t);
  }, [area, panel, arrange, yardMode]);

  function poke() {
    let p = pokes.current;
    const now = Date.now();
    p.n = now - p.t < 1800 ? p.n + 1 : 1;
    p.t = now;
    if (p.n >= 3) {
      speak(/冷|毒舌|傲娇/.test(a.prompt) ? "第三下了。记账。" : "脸都戳红啦！");
      p.n = 0;
    } else speak(p.n === 1 ? "嗯？点我的名字看手机" : "怎么又戳我呀");
  }
  function book() {
    const p = diary.current,
      t = Date.now();
    p.n = t - p.t < 3000 ? p.n + 1 : 1;
    p.t = t;
    if (p.n >= 3) {
      p.n = 0;
      setPanel("diary");
    } else speak(p.n === 1 ? "你真的要看吗…" : "我还在呢！");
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

  // Pan handlers for the large yard map: allow panning even if starting on house/furniture!
  function onMapDown(e) {
    if (!yardMode || !e.isPrimary) return;
    // 只有非布置模式下抓小人时才阻止地图拖动
    if (!arrange && e.target.closest(".draggable.person")) return;
    didPanRef.current = false;
    panState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
    setIsPanning(true);
  }
  function onMapMove(e) {
    const ps = panState.current;
    if (!ps || !e.isPrimary) return;
    const dx = e.clientX - ps.startX;
    const dy = e.clientY - ps.startY;
    if (!ps.moved && Math.hypot(dx, dy) > 6) {
      ps.moved = true;
      didPanRef.current = true;
    }
    if (ps.moved) {
      setPan(clampPan(ps.originX + dx, ps.originY + dy));
    }
  }
  function onMapUp(e) {
    const ps = panState.current;
    panState.current = null;
    setIsPanning(false);
    if (!ps) return;
    if (!ps.moved && !arrange && !e.target.closest("button")) {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const wx = e.clientX - rect.left - pan.x;
      const wy = e.clientY - rect.top - pan.y;
      setMe({
        x: clamp((wx / WORLD_W) * 100, 8, 92),
        y: clamp((wy / WORLD_H) * 100, 12, 92),
      });
    }
  }

  function moveInsideOrStreet(e) {
    if (arrange || e.target.closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    setMe({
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

  return (
    <main className="townFull">
      {/* Full-screen Map Layer */}
      {yardMode ? (
        <div
          ref={viewportRef}
          className={"mapViewport" + (isPanning ? " panning" : "")}
          onPointerDown={onMapDown}
          onPointerMove={onMapMove}
          onPointerUp={onMapUp}
          onPointerCancel={onMapUp}
        >
          <div
            className={"mapCanvas" + (arrange && snap ? " grid" : "")}
            style={{
              width: WORLD_W,
              height: WORLD_H,
              backgroundImage: `url(${grassBgImg})`,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
            }}
          >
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

            {/* 小机决定放置的小日记本（不可由人类布置/拖动） */}
            {!arrange && ownOutside && (
              <button
                type="button"
                className="decoration yardItem diaryItem"
                style={{ left: BOT_DIARY_POS.x + "%", top: BOT_DIARY_POS.y + "%" }}
                aria-label="小日记本"
                onClick={() => {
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

            {/* Avatars */}
            {!arrange && (
              <>
                <Drag
                  pos={me}
                  move={setMe}
                  click={() => setPage("dress")}
                  label="给自己换装"
                  kind="person yardPerson"
                >
                  {showNames && (
                    <span className="headName">
                      {s.human.name || "小镇居民"}
                    </span>
                  )}
                  <Avatar look={s.human.look} />
                </Drag>
                {!visiting && (
                  <Drag
                    pos={bot}
                    move={setBot}
                    click={poke}
                    label={"戳戳" + (a.name || "小伙伴")}
                    kind="person yardPerson"
                  >
                    {showNames && (
                      <span
                        className="headName botHeadName"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPanel("assistant");
                        }}
                      >
                        {a.name || "小伙伴"}
                      </span>
                    )}
                    <Avatar look={a.look} />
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
      ) : (
        <div
          className={"fullScene" + (arrange && snap ? " grid" : "")}
          onClick={moveInsideOrStreet}
        >
          <Landscape area={street ? "street" : "inside"} />
          {street && (
            <div className="streetOwnerBadge">
              {visiting
                ? `${currentVisit.streetName || currentVisit.name}的街区 · ${currentVisit.id}`
                : "我的街区"}
            </div>
          )}
          {street &&
            Object.entries(shops).map(([id, name]) => (
              <button
                className={"shopLabel " + id}
                key={id}
                onClick={() => {
                  if (visiting)
                    tell("正在逛邻居的街区（后期开放店铺等级解锁）");
                  else setPanel(id);
                }}
              >
                {name}
                <I n="next" size={14} />
              </button>
            ))}
          {inside && !arrange && (
            <button
              className="privateDoor"
              onClick={() => {
                if (s.doorLocked) {
                  setBot({ x: 78, y: 57 });
                  speak("这扇门，先别开。");
                } else speak("小机房间还没布置好");
              }}
            >
              {s.doorLocked ? "🔒 小机房间" : "小机房间"}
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
                kind="object"
              >
                <Item id={id} />
              </Drag>
            ) : (
              <button
                key={id}
                className="decoration"
                style={{ left: x + "%", top: y + "%" }}
                aria-label={id}
                onClick={() =>
                  tell(GOODS.find((g) => g.id === id)?.name || "摆件")
                }
              >
                <Item id={id} />
              </button>
            ),
          )}
          {!arrange && (
            <>
              <Drag
                pos={me}
                move={setMe}
                click={() => setPage("dress")}
                label="给自己换装"
                kind="person"
              >
                {showNames && (
                  <span className="headName">
                    {s.human.name || "小镇居民"}
                  </span>
                )}
                <Avatar look={s.human.look} />
              </Drag>
              <Drag
                pos={bot}
                move={setBot}
                click={poke}
                label={"戳戳" + (a.name || "小伙伴")}
                kind="person"
              >
                {showNames && (
                  <span
                    className="headName botHeadName"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPanel("assistant");
                    }}
                  >
                    {a.name || "小伙伴"}
                  </span>
                )}
                <Avatar look={a.look} />
              </Drag>
              {speech && (
                <div className="bubble" role="status">
                  {speech}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Top-Right HUD: Coins (left) + Settings (right) */}
      <div className="hudTopRight">
        <button
          type="button"
          className="hudCoinPill"
          aria-label={`金币 ${s.coins}，点击查看获取方式`}
          onClick={() => setPanel("coins")}
        >
          <I n="coin" size={16} />
          <span>{s.coins}</span>
        </button>
        <button
          type="button"
          className="hudIconBtn"
          aria-label="小镇设置"
          onClick={() => setPanel("settings")}
        >
          <I n="gear" size={20} />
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

      {/* Bottom-Left HUD: Transparent Cottage ID (no box) + 前往街区 + 串门 */}
      <div className="hudBottomLeftCol">
        {yardMode && (
          <div className="cottageIdPlain">
            {visiting ? `串门 · ${activeCottageId}` : activeCottageId}
          </div>
        )}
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

      {/* Bottom-Right HUD: 我的 / 换装 / 布置 / 小手机 (top to bottom) */}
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
            {GOODS.filter((g) => s.owned.includes(g.id) && g.shop === "home").map(
              ({ id, name }) => (
                <button
                  key={id}
                  className={s.layout[area]?.[id] ? "on" : ""}
                  onClick={() =>
                    place(
                      id,
                      s.layout[area]?.[id]
                        ? null
                        : { x: 40 + Math.random() * 20, y: 66 },
                    )
                  }
                >
                  <Item id={id} />
                  {name}
                </button>
              ),
            )}
            <button onClick={() => setPanel("home")}>
              <I n="plus" />
              添置家具
            </button>
          </div>
        </div>
      )}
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
  const [code, setCode] = useState("sweetie_00000001");
  const { setPanel, setArea, tell, setVisitingTarget } = ctx;
  return (
    <div className="stack">
      <p>输入玩家的小屋编号前往拜访；从对方家里前往街区会进入 TA 的街区</p>
      <label>
        小屋 ID
        <input
          value={code}
          placeholder="sweetie_00000001"
          onChange={(e) => setCode(e.target.value.trim())}
        />
      </label>
      <small>示例编号：sweetie_00000001（栗子的小院）</small>
      <button
        className="primary"
        onClick={() => {
          const key = code.trim();
          const preset = VISIT[key] || VISIT[key.toUpperCase()];
          if (preset) {
            setVisitingTarget?.(preset);
            setPanel(null);
            setArea("visit");
            return;
          }
          if (/^sweetie_\d{8}$/.test(key)) {
            setVisitingTarget?.({
              id: key,
              name: `邻居 ${key.slice(-4)}`,
              houseStyle: "house_3",
              streetName: `${key.slice(-4)} 的街区`,
              furniture: [{ id: "plant", x: 30, y: 70 }],
            });
            setPanel(null);
            setArea("visit");
            return;
          }
          tell("请输入 sweetie_ 开头的 8 位小屋编号");
        }}
      >
        去串门
        <I n="next" />
      </button>
    </div>
  );
}
