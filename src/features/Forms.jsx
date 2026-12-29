import React, { useState, useEffect } from "react";
import { Studio, randomLook } from "../Avatar.jsx";
import { Identity, Create } from "./Doll.jsx";
import { I, Logo } from "../art/Art.jsx";
import {
  FIELDS,
  LIB,
  HOUSE_STYLES,
  splitMemory,
  mergeMemory,
  safeLook,
  isHex,
  chatEndpoint,
  fetchModels,
  complete,
  importSave,
  exportSave,
} from "../state.js";
export function Api({ ctx }) {
  const { s, patch, secret, setSecret, tell } = ctx;
  const [models, setModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const change = (k, v) => {
    if (k === "url") {
      setSecret("");
      setModels([]);
    }
    patch({ api: { ...s.api, [k]: v.trim() } });
  };
  async function loadModels() {
    setLoadingModels(true);
    try {
      const list = await fetchModels(s.api.url, secret);
      setModels(list);
      if (!s.api.model && list[0]) patch({ api: { ...s.api, model: list[0] } });
      tell?.(`读取到 ${list.length} 个模型`);
    } catch (e) {
      tell?.(e.message);
    } finally {
      setLoadingModels(false);
    }
  }
  return (
    <div className="stack">
      <p>使用兼容 OpenAI 的聊天接口，也可以先离线逛逛</p>
      <label>
        API 地址
        <input
          type="url"
          maxLength="1024"
          placeholder="https://example.com/v1"
          value={s.api.url}
          onChange={(e) => change("url", e.target.value)}
        />
      </label>
      <label>
        API Key
        <input
          type="password"
          autoComplete="off"
          placeholder="仅保存在本机，重开不用重填"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
        />
      </label>
      <div className="stack">
        <div className="row">
          <button
            type="button"
            className="soft grow"
            disabled={loadingModels || !s.api.url.trim() || !secret.trim()}
            onClick={loadModels}
          >
            {loadingModels ? "读取中…" : "读取模型"}
          </button>
        </div>
        {models.length > 0 && (
          <label>
            选择已读取的模型
            <select
              value={models.includes(s.api.model) ? s.api.model : ""}
              onChange={(e) => {
                if (e.target.value) change("model", e.target.value);
              }}
            >
              <option value="">点此选择模型（共 {models.length} 个）</option>
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <label>
        模型名
        <input
          value={s.api.model}
          maxLength="150"
          onChange={(e) => change("model", e.target.value)}
          placeholder="填写或从上面读取选择模型名"
        />
      </label>
      <p className="note">
        只在你点击发送、读取模型或让小机自捏时联网。请核对服务商地址，Key
        仅保存在你手机本地（导出存档和云端备份不含 Key），换地址后要重填。浏览器直连需要接口允许跨域。
      </p>
    </div>
  );
}
export function MemoryFields({ value, onChange }) {
  return (
    <div className="stack">
      {Object.entries(FIELDS).map(([k, name]) => (
        <label key={k}>
          {name}
          <textarea
            rows={3}
            maxLength="50000"
            value={value[k]}
            onChange={(e) => onChange({ ...value, [k]: e.target.value })}
          />
        </label>
      ))}
    </div>
  );
}
export function MemoryImport({ ctx, preview, setPreview, after, askMerge = false, targetBotId = ctx.a?.id }) {
  const { s, patch, tell, setS } = ctx;
  const targetBot = (s.assistants || []).find((bot) => bot.id === targetBotId) || null;
  const targetName = targetBot?.name || "当前角色卡";
  const currentMemory = targetBot?.memory || { persona: "", memory: "", summary: "" };

  function saveImport(nextMemory) {
    if (targetBot && setS) {
      setS((current) => ({
        ...current,
        assistants: current.assistants.map((bot) =>
          bot.id === targetBot.id ? { ...bot, memory: nextMemory } : bot,
        ),
      }));
    } else {
      patch({ memory: nextMemory });
    }
  }

  async function load(e) {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      if (f.size > 5 * 1024 * 1024) throw Error("先选一份小于 5 MB 的文件");
      setPreview(splitMemory(await f.text(), f.name));
    } catch (err) {
      tell(err.message);
    }
  }
  return (
    <div className="stack">
      <p>
        从 Kelivo、Chatbox 或 Operit 导出的文字里，按常见标题和字段试着分好类
      </p>
      <label className="upload">
        <I n="load" size={24} />
        选择 JSON、MD 或 TXT
        <input type="file" accept=".md,.txt,.json" onChange={load} />
      </label>
      {preview ? (
        <>
          {!preview.recognized && (
            <p className="warning">
              未识别到分类，请手动整理三栏。不要导入 API Key 等凭证。
            </p>
          )}
          <p>
            {askMerge
              ? `导入预览 · 将写入「${targetName}」的独立记忆，可选覆盖或去重增加。`
              : `导入预览 · 只保留识别到的部分，将写入「${targetName}」的独立记忆，可修改后确认。`}
          </p>
          <MemoryFields
            value={preview.result}
            onChange={(result) => setPreview({ ...preview, result })}
          />
          <div className="row wrap">
            <button onClick={() => setPreview(null)}>取消</button>
            {askMerge ? (
              <>
                <button
                  onClick={() => {
                    saveImport(preview.result);
                    setPreview(null);
                    tell(`已覆盖「${targetName}」的独立记忆`);
                    after?.();
                  }}
                >
                  覆盖导入
                </button>
                <button
                  className="primary grow"
                  onClick={() => {
                    saveImport(mergeMemory(currentMemory, preview.result));
                    setPreview(null);
                    tell(`已去重增加「${targetName}」的独立记忆`);
                    after?.();
                  }}
                >
                  去重增加
                </button>
              </>
            ) : (
              <button
                className="primary grow"
                onClick={() => {
                  saveImport(preview.result);
                  setPreview(null);
                  tell(`记忆已装进「${targetName}」角色卡`);
                  after?.();
                }}
              >
                确认导入
              </button>
            )}
          </div>
        </>
      ) : (
        <small>
          {Object.values(currentMemory).some(Boolean)
            ? `「${targetName}」已有独立记忆 · 可在角色卡里继续编辑`
            : `选择文件后会导入到「${targetName}」，不会写进其他角色卡`}
        </small>
      )}
    </div>
  );
}
export function Companion({ ctx }) {
  const { a, editA } = ctx;
  const cottageId = /^sweetie_\d{6,8}$/.test(a.cottageId || "")
    ? a.cottageId
    : "sweetie_000000";
  const botId = /^H_\d{6}$/.test(a.botId || "") ? a.botId : "H_000000";
  return (
    <div className="stack">
      <div className="idNumRow cottageRow">
        <span className="idNumTag">小屋编号</span>
        <span className="idNumVal">{cottageId}</span>
      </div>
      <div className="idNumRow cottageRow">
        <span className="idNumTag">小机编号</span>
        <span className="idNumVal">{botId}</span>
      </div>
      <label>
        小机的名字
        <input
          maxLength="24"
          value={a.name}
          placeholder="写下 TA 的名字"
          onChange={(e) => editA({ name: e.target.value })}
        />
      </label>
      <label>
        小机提示词
        <textarea
          rows={6}
          value={a.prompt}
          maxLength="50000"
          placeholder="性格、语气，还有你们之间的故事……"
          onChange={(e) => editA({ prompt: e.target.value })}
        />
      </label>
      <label>
        你们最近一次聊天聊了什么？
        <textarea
          rows={4}
          value={a.lastChat || ""}
          maxLength="4000"
          placeholder="写一点最近聊过的话，让 TA 刚搬进来就接得上话……"
          onChange={(e) => editA({ lastChat: e.target.value })}
        />
      </label>
      <small>也可以先留空，住进小屋后再慢慢补</small>
    </div>
  );
}
export function AiDress({ ctx }) {
  const { s, a, secret, tell, editA } = ctx;
  const [waiting, setWaiting] = useState(false);
  const lib = a.look.library;
  const online = !!(s.api.url && secret.trim() && s.api.model);
  async function choose() {
    if (!online) {
      editA({ look: randomLook(lib) });
      tell("未配置 API，先在当前库随机搭配");
      return;
    }
    setWaiting(true);
    try {
      const spec = Object.fromEntries(
        Object.entries(LIB[lib]).filter(([, v]) => v.length),
      );
      const resp = await complete(s.api, secret, [
        {
          role: "system",
          content:
            '你在给自己捏小人，请仅返回 JSON 对象。每个键是对应部件的英文名，值为 {"id":从 0 开始的整数编号,"color":"#六位十六进制色值"}。部件库：' +
            JSON.stringify(spec),
        },
        { role: "user", content: a.name + "\n" + a.prompt.slice(0, 6000) },
      ]);
      const parts = JSON.parse(
        resp.slice(resp.indexOf("{"), resp.lastIndexOf("}") + 1),
      );
      if (
        !Object.keys(spec).every(
          (k) =>
            Number.isInteger(parts[k]?.id) &&
            spec[k][parts[k].id] &&
            isHex(parts[k].color),
        )
      )
        throw Error("返回的搭配格式不符，请再试一次");
      editA({ look: safeLook({ library: lib, parts }) });
      tell("搭好了，仍然可以手动改");
    } catch (e) {
      tell(e.message);
    } finally {
      setWaiting(false);
    }
  }
  return (
    <div>
      <button disabled={waiting} className="soft full" onClick={choose}>
        <I n="spark" />
        {waiting
          ? "挑选中…"
          : online
            ? "让小机自捏 · 发送名字和提示词"
            : "小机自捏 · 离线随机"}
      </button>
    </div>
  );
}
export function Saves({ ctx }) {
  const { s, restore, tell } = ctx;
  const [save, setSave] = useState(null),
    [text, setText] = useState("");
  function download() {
    const json = exportSave(s);
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "Hearthglow-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setText(json);
  }
  async function load(e) {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      if (f.size > 10 * 1024 * 1024) throw Error("存档过大，请检查文件");
      setSave(importSave(JSON.parse(await f.text())));
    } catch (e) {
      tell("读取失败：" + e.message);
    }
  }
  return (
    <div className="stack">
      <p>存档含聊天、记忆和设置，请私下保管。API Key 不会导出。</p>
      <div className="row">
        <button onClick={download}>
          <I n="save" />
          导出 JSON
        </button>
        <label className="asButton">
          <I n="load" />
          导入存档
          <input type="file" accept=".json" onChange={load} />
        </label>
      </div>
      {text && (
        <details>
          <summary>没弹出下载？展开复制存档</summary>
          <textarea
            readOnly
            rows="5"
            value={text}
            onFocus={(e) => e.target.select()}
          />
        </details>
      )}
      {save && (
        <div className="note">
          <b>
            {save.human.name || "未命名"} · {save.coins} 金币
          </b>
          <p>恢复会覆盖当前存档并清空本次 API Key，请先自行备份</p>
          <div className="row">
            <button onClick={() => setSave(null)}>取消</button>
            <button
              className="primary"
              onClick={() => {
                restore(save);
                setSave(null);
              }}
            >
              确认覆盖
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
import house1Img from "../assets/houses/house_1.webp";
import house2Img from "../assets/houses/house_2.webp";
import house3Img from "../assets/houses/house_3.webp";
const HOUSE_PREVIEWS = {
  house_1: house1Img,
  house_2: house2Img,
  house_3: house3Img,
};
const steps = [
  "写下名字",
  "捏一个自己",
  "连接聊天模型",
  "带上旧记忆",
  "接你的小机回家",
  "小机的模样",
  "选择初始小屋",
];
export function Onboard({ ctx }) {
  const { s, patch, a, editA, setPanel, tell, setSecret } = ctx;
  const [preview, setPreview] = useState(null);
  const [trans, setTrans] = useState("");
  const [cardFlying, setCardFlying] = useState(false);
  const [pickedHouse, setPickedHouse] = useState(s.houseStyle || "house_1");
  const step = s.step;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  function goStep(nextStep, dir = "forward") {
    if (step === 0 && nextStep === 1) {
      setCardFlying(true);
      setTimeout(() => {
        patch({ step: nextStep });
        setCardFlying(false);
        setTrans("fromNext");
        setTimeout(() => setTrans(""), 420);
      }, 480);
      return;
    }
    setTrans(dir === "forward" ? "toNext" : "toBack");
    setTimeout(() => {
      patch({ step: nextStep });
      setTrans(dir === "forward" ? "fromNext" : "fromBack");
      setTimeout(() => setTrans(""), 420);
    }, 180);
  }
  function advance(skip = false) {
    if (step === 2 && !skip && s.api.url) {
      try {
        chatEndpoint(s.api.url);
      } catch {
        return tell("请检查 API 地址，或先跳过配置");
      }
    }
    if (step === 2 && skip) {
      setSecret("");
      patch({ api: { url: "", model: "" } });
    }
    if (step === 3 && preview && !skip) return tell("先确认导入，或取消预览");
    setPreview(null);
    if (step === 0 && !s.human.name.trim())
      patch({ human: { ...s.human, name: "小镇居民" } });
    if (step === 4 && !a.name.trim()) editA({ name: "小伙伴" });
    if (step === 6) {
      patch({
        houseStyle: pickedHouse,
        unlockedHouses: [pickedHouse],
        done: true,
      });
    } else goStep(step + 1, "forward");
  }
  if (step === 0 || step === 1) {
    return (
      <main className={"onboarding fullStage " + (trans ? "anim-" + trans : "")}>
        <div className="transitionPane" key={step}>
          {step === 0 ? (
            <Identity ctx={ctx} flying={cardFlying} onNext={() => advance()} />
          ) : (
            <Create
              ctx={ctx}
              onBack={() => goStep(0, "back")}
              onNext={() => advance()}
            />
          )}
        </div>
        {trans && (trans === "toNext" || trans === "toBack") && (
          <div className="ribbonWipe" aria-hidden="true" />
        )}
      </main>
    );
  }
  return (
    <main className={"onboarding unifiedSetup " + (trans ? "anim-" + trans : "")}>
      <section className="setupHead">
        <span className="eyebrow">Hearthglow · 小镇入住</span>
        <h1>{steps[step]}</h1>
      </section>
      {step > 1 && step < 5 && (
        <section className="card setupCard">
          {step === 2 ? (
            <Api ctx={ctx} />
          ) : step === 3 ? (
            <MemoryImport
              ctx={ctx}
              preview={preview}
              setPreview={setPreview}
              after={() => goStep(4, "forward")}
            />
          ) : (
            <Companion ctx={ctx} />
          )}
        </section>
      )}
      {step === 5 && (
        <div className="setupStudioWrap">
          <Studio
            onboardingOnly
            look={a.look}
            onChange={(look) => editA({ look })}
            imageApi={s.imageApi}
            fallbackApi={s.api}
            apiKey={ctx.secret}
            tell={ctx.tell}
            extra={
              <>
                <div className="seg" aria-label="小机部件库">
                  {[
                    ["female", "女库"],
                    ["male", "男库"],
                  ].map(([k, n]) => (
                    <button
                      key={k}
                      className={a.look.library === k ? "on" : ""}
                      onClick={() =>
                        editA({ look: safeLook({ ...a.look, library: k }, k) })
                      }
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <AiDress ctx={ctx} />
              </>
            }
          />
          <p className="caption">手动搭配或让小机自己挑 · 入住后还能改</p>
        </div>
      )}
      {step === 6 && (
        <section className="housePickWrap">
          <p className="housePickHint">选一栋作为你的初始小屋，剩下两栋入住后可用金币解锁</p>
          <div className="housePickGrid">
            {HOUSE_STYLES.map((h) => {
              const on = pickedHouse === h.id;
              return (
                <button
                  type="button"
                  key={h.id}
                  className={"housePickCard" + (on ? " on" : "")}
                  onClick={() => setPickedHouse(h.id)}
                >
                  <img src={HOUSE_PREVIEWS[h.id]} alt={h.name} draggable="false" />
                  <span>{h.name}</span>
                  {on && <i className="housePickDot" aria-hidden="true">✓</i>}
                </button>
              );
            })}
          </div>
        </section>
      )}
      <footer className="onFoot setupFoot">
        <button
          className="pinkGhost"
          aria-label="上一步"
          onClick={() => {
            setPreview(null);
            goStep(step - 1, "back");
          }}
        >
          <I n="back" />
        </button>
        {(step === 2 || step === 3) && (
          <button className="pillAction" onClick={() => advance(true)}>
            跳过
          </button>
        )}
        <button className="pinkPrimary grow" onClick={() => advance()}>
          {step === 6 ? "搬进小镇" : "下一步"}
          <I n="next" />
        </button>
      </footer>
    </main>
  );
}
