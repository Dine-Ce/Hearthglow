import React, { useEffect, useState, useRef } from "react";
import { I, Logo, Landscape } from "../art/Art.jsx";
import { Avatar } from "../Avatar.jsx";
import { GOODS, COOLDOWN, clamp, buy, work, VISIT } from "../state.js";
const shops = { cafe: "打工咖啡馆", wear: "衣饰铺", home: "家具小店" };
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
function Drag({ pos, move, click, children, label, kind = "" }) {
  const ref = useRef(null);
  const [held, setHeld] = useState(false);
  function start(e) {
    if (!e.isPrimary) return;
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
    let dx = e.clientX - t.x,
      dy = e.clientY - t.y;
    if (!t.moved && Math.hypot(dx, dy) < 5) return;
    t.moved = true;
    move({
      x: clamp(t.pos.x + (dx * 100) / t.rect.width, 11, 89),
      y: clamp(t.pos.y + (dy * 100) / t.rect.height, 21, 92),
    });
  }
  function end(e) {
    const t = ref.current;
    setHeld(false);
    ref.current = null;
    if (t && !t.moved && e.type === "pointerup") click?.();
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
const locations = {
  outside: "自家庭院",
  inside: "屋里",
  street: "铃兰街",
  visit: "栗子的小院",
};
export function Town({ ctx }) {
  const { s, patch, a, setPanel, tell, area, setArea, setPage, panel } = ctx;
  const [arrange, setArrange] = useState(false),
    [snap, setSnap] = useState(true);
  const [me, setMe] = useState({ x: 37, y: 76 }),
    [bot, setBot] = useState({ x: 66, y: 75 }),
    [speech, say] = useState("");
  const pokes = useRef({}),
    diary = useRef({}),
    timer = useRef();
  const street = area === "street",
    visiting = area === "visit",
    own = !street && !visiting;
  function speak(t) {
    say(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 2600);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setArrange(false);
    setMe({ x: 37, y: 80 });
    setBot({ x: 67, y: 76 });
    say("");
  }, [area]);
  useEffect(() => {
    if (panel || arrange || street || visiting) return;
    let t = setInterval(
      () => setBot({ x: 15 + Math.random() * 70, y: 62 + Math.random() * 24 }),
      5600,
    );
    return () => clearInterval(t);
  }, [area, panel, arrange]);
  function poke() {
    let p = pokes.current;
    const now = Date.now();
    p.n = now - p.t < 1800 ? p.n + 1 : 1;
    p.t = now;
    if (p.n >= 3) {
      speak(
        /冷|毒舌|傲娇/.test(a.prompt) ? "第三下了。记账。" : "脸都戳红啦！",
      );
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
  const furniture = visiting
    ? VISIT.GLOW27.furniture
    : Object.entries(s.layout[area] || {}).map(([id, p]) => ({ id, ...p }));
  function place(id, pos) {
    const layout = {
      inside: { ...s.layout.inside },
      outside: { ...s.layout.outside },
    };
    delete layout.inside[id];
    delete layout.outside[id];
    if (pos)
      layout[area][id] = snap
        ? { x: Math.round(pos.x / 5) * 5, y: Math.round(pos.y / 5) * 5 }
        : pos;
    patch({ layout });
  }
  function move(e) {
    if (arrange || e.target.closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    setMe({
      x: clamp((100 * (e.clientX - r.left)) / r.width, 10, 90),
      y: clamp((100 * (e.clientY - r.top)) / r.height, 31, 92),
    });
  }
  return (
    <main className="town">
      <header>
        <Logo />
        <div className="row">
          <span className="coin">
            <I n="coin" />
            {s.coins}
          </span>
          <button
            aria-label="小镇设置"
            className="round"
            onClick={() => setPanel("settings")}
          >
            <I n="gear" />
          </button>
        </div>
      </header>
      <div className="location">
        <div>
          <span className="eyebrow">
            {visiting ? "串门演示 · 只读" : street ? "小镇街区" : "我的家 · 01"}
          </span>
          <h1>{locations[area]}</h1>
        </div>
        {own ? (
          <div className="row">
            <button className="soft" onClick={() => setArrange(!arrange)}>
              <I n="box" />
              {arrange ? "完成" : "布置"}
            </button>
            <button
              onClick={() => setArea(area === "outside" ? "inside" : "outside")}
            >
              {area === "outside" ? "进屋" : "出门"}
              <I n="next" size={16} />
            </button>
          </div>
        ) : (
          <button onClick={() => setArea("outside")}>
            回家
            <I n="home" />
          </button>
        )}
      </div>
      <div
        className={"scene " + (arrange && snap ? "grid" : "")}
        onClick={move}
      >
        <Landscape area={area} />
        {street &&
          Object.entries(shops).map(([id, name]) => (
            <button
              className={"shopLabel " + id}
              key={id}
              onClick={() => setPanel(id)}
            >
              {name}
              <I n="next" size={14} />
            </button>
          ))}
        {area === "inside" && !arrange && (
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
        {area === "outside" && !arrange && (
          <button
            className="houseDoor"
            aria-label="打开家门"
            onClick={() => setArea("inside")}
          />
        )}
        {visiting && (
          <button
            className="shopLabel locked"
            onClick={() => {
              setBot({ x: 51, y: 60 });
              speak("这间房没对访客开放哦");
            }}
          >
            访客止步
          </button>
        )}
        {furniture.map(({ id, x, y }) =>
          arrange ? (
            <Drag
              key={id}
              pos={{ x, y }}
              move={(pos) => place(id, pos)}
              click={() => place(id, null)}
              label={"收起" + id}
              kind="object"
            >
              <Item id={id} />
            </Drag>
          ) : (
            <button
              key={id}
              className="decoration"
              style={{ left: x + "%", top: y + "%" }}
              aria-label={id === "diary" ? "小日记本" : id}
              onClick={() =>
                id === "diary"
                  ? book()
                  : tell(GOODS.find((g) => g.id === id)?.name || "摆件")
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
              click={() => setPanel("dress")}
              label="给自己换装"
              kind="person"
            >
              <Avatar look={s.human.look} />
              <em>{s.human.name}</em>
            </Drag>
            <Drag
              pos={bot}
              move={setBot}
              click={poke}
              label={"戳戳" + a.name}
              kind="person"
            >
              <Avatar look={a.look} />
            </Drag>
            <button
              className="botTag"
              style={{ left: bot.x + "%", top: bot.y + "%" }}
              onClick={() => setPanel("assistant")}
            >
              <I n="phone" size={12} />
              {a.name}
            </button>
            {speech && (
              <div className="bubble" role="status">
                {speech}
              </div>
            )}
          </>
        )}
      </div>
      {arrange ? (
        <div className="card stack">
          <div className="row spread">
            <b>我的摆件</b>
            <label className="tick">
              <input
                type="checkbox"
                checked={snap}
                onChange={(e) => setSnap(e.target.checked)}
              />
              网格吸附
            </label>
          </div>
          <small>点物品放下或收起，按住拖动 · 每件只能摆在一处</small>
          <div className="inventory">
            {[
              { id: "diary", name: "小日记本" },
              ...GOODS.filter(
                (g) => s.owned.includes(g.id) && g.shop === "home",
              ),
            ].map(({ id, name }) => (
              <button
                key={id}
                className={s.layout[area][id] ? "on" : ""}
                onClick={() =>
                  place(
                    id,
                    s.layout[area][id]
                      ? null
                      : { x: 25 + Math.random() * 50, y: 64 },
                  )
                }
              >
                <Item id={id} />
                {name}
              </button>
            ))}
            <button onClick={() => setPanel("home")}>
              <I n="plus" />
              添置家具
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="caption">
            {street
              ? "点招牌进店 · 打工和消费都记在小机账本里"
              : "点地面走动，按住小人拎起来 · 点小机名牌看手机"}
          </p>
          <div className="quick">
            <button onClick={() => setPanel("dress")}>
              <I n="dress" />
              换装
            </button>
            <button onClick={() => setPanel("assistant")}>
              <I n="phone" />
              {a.name}的手机
            </button>
          </div>
        </>
      )}
      <nav>
        {[
          ["home", "我的家", () => setArea("outside")],
          ["street", "街区", () => setArea("street")],
          ["phone", "小手机", () => setPage("chat")],
          ["pin", "串门", () => setPanel("visit")],
        ].map(([id, n, act]) => (
          <button
            key={id}
            className={
              (id === "home" && own) ||
              (id === "street" && street) ||
              (id === "pin" && visiting)
                ? "on"
                : ""
            }
            onClick={act}
          >
            <I n={id} size={22} />
            {n}
          </button>
        ))}
      </nav>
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
        <p>开局赠送 200 金币</p>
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
  const [code, setCode] = useState("GLOW27");
  const { setPanel, setArea, tell } = ctx;
  return (
    <div className="stack">
      <p>本地演示 · 还没连接其他设备</p>
      <label>
        邻居的门牌码
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
      </label>
      <small>试试 GLOW27 · 栗子的小院</small>
      <button
        className="primary"
        onClick={() => {
          if (!Object.hasOwn(VISIT, code.trim())) return tell("未找到演示门牌");
          setPanel(null);
          setArea("visit");
        }}
      >
        去串门
        <I n="next" />
      </button>
    </div>
  );
}
