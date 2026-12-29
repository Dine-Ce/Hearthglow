import React, { useState } from "react";
import { Avatar } from "../Avatar.jsx";
import { freshLook, nextBotId } from "../state.js";

function readBotAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      return reject(new Error("请选择图片文件"));
    }
    if (file.size > 10 * 1024 * 1024) {
      return reject(new Error("图片太大了，换一张小一点的吧"));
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

export function CharacterCardModule({ ctx }) {
  const { s, patch, tell, openDressForBot } = ctx;
  const [selectedId, setSelectedId] = useState(s.active || s.assistants[0]?.id);
  const bot = s.assistants.find((x) => x.id === selectedId) || s.assistants[0];

  const allModels = [
    ...new Set([
      s.defaultModels?.chat,
      s.api?.model,
      ...(s.providers || []).flatMap((p) => p.models || []),
    ].filter(Boolean)),
  ];

  function updateBot(fields) {
    if (!bot) return;
    patch({
      assistants: s.assistants.map((x) => (x.id === bot.id ? { ...x, ...fields } : x)),
    });
  }

  function addBot() {
    if (s.assistants.length >= 8) return tell?.("最多先建 8 个小机角色卡");
    let i = 2;
    while (s.assistants.some((x) => x.id === String(i).padStart(2, "0"))) i++;
    const id = String(i).padStart(2, "0");
    const botId = nextBotId(s.assistants);
    const nextBot = {
      id,
      cottageId: s.assistants[0]?.cottageId || "sweetie_000000",
      botId,
      name: `小机 ${id}`,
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
    patch({ assistants: [...s.assistants, nextBot] });
    setSelectedId(id);
    tell?.("已新建小机角色卡");
  }

  function deleteBot(targetId) {
    if (s.assistants.length <= 1) {
      tell?.("至少保留一只小机陪伴你哦");
      return;
    }
    const target = s.assistants.find((x) => x.id === targetId);
    if (!target) return;
    const remaining = s.assistants.filter((x) => x.id !== targetId);
    const nextActive = s.active === targetId ? remaining[0].id : s.active;
    const nextTownBot = s.townBotId === targetId ? remaining[0].id : s.townBotId;
    patch({
      assistants: remaining,
      active: nextActive,
      townBotId: nextTownBot,
    });
    setSelectedId(remaining[0].id);
    tell?.(`已删除角色卡：${target.name || "未命名小机"}`);
  }

  async function handleAvatarPick(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const avatar = await readBotAvatarFile(f);
      updateBot({ avatar });
      tell?.("小机头像已更新（不会影响地图小人）");
    } catch (err) {
      tell?.(err.message || "头像更新失败");
    }
  }

  if (!bot) return null;

  return (
    <div className="hgModStack">
      {/* 小机切换栏 + 新建 */}
      <div className="hgModRow" style={{ flexWrap: "wrap" }}>
        {s.assistants.map((item) => (
          <button
            key={item.id}
            type="button"
            className={"hgGlassBtn" + (item.id === bot.id ? " on" : "")}
            onClick={() => setSelectedId(item.id)}
          >
            {item.name || "未命名小机"}
          </button>
        ))}
        <button type="button" className="hgGlassBtn" onClick={addBot}>
          ＋ 新建
        </button>
      </div>

      {/* 头像（与地图小人独立） */}
      <div className="hgModCard">
        <div className="hgModHead">
          <b>小机头像（用于聊天与资料，与地图小人独立）</b>
        </div>
        <div className="hgDressAvatarCard">
          <div className="hgDressAvatarPreview">
            {bot.avatar ? (
              <img src={bot.avatar} alt={bot.name || "小机头像"} />
            ) : (
              <Avatar look={bot.look} />
            )}
          </div>
          <div className="hgDressAvatarBtns">
            <label className="hgGlassBtn on hgImgPickBtn">
              上传头像
              <input type="file" accept="image/*" onChange={handleAvatarPick} />
            </label>
            {bot.avatar && (
              <button
                type="button"
                className="hgGlassBtn"
                onClick={() => {
                  updateBot({ avatar: "" });
                  tell?.("已清除自定义头像");
                }}
              >
                清除头像
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 基本资料 */}
      <div className="hgModCard">
        <small>姓名</small>
        <input
          className="hgSettingInput"
          maxLength={32}
          placeholder="输入小机的名字"
          value={bot.name || ""}
          onChange={(e) => updateBot({ name: e.target.value })}
        />

        <small>性别</small>
        <div className="hgModRow" style={{ flexWrap: "wrap" }}>
          {["男", "女", "其他"].map((g) => (
            <button
              key={g}
              type="button"
              className={"hgGlassBtn" + (bot.gender === g ? " on" : "")}
              onClick={() => updateBot({ gender: g })}
            >
              {g}
            </button>
          ))}
          <input
            className="hgSettingInput"
            style={{ flex: 1, minWidth: 96 }}
            maxLength={16}
            placeholder="或自定义"
            value={bot.gender || ""}
            onChange={(e) => updateBot({ gender: e.target.value })}
          />
        </div>

        <small>默认模型（留空自动跟随全局对话模型）</small>
        <input
          className="hgSettingInput"
          list="hgCardModelsList"
          maxLength={150}
          placeholder={s.defaultModels?.chat || s.api?.model || "留空使用全局默认模型"}
          value={bot.model || ""}
          onChange={(e) => updateBot({ model: e.target.value.trim() })}
        />
        <datalist id="hgCardModelsList">
          {allModels.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </div>

      {/* 提示词与人设详情 */}
      <div className="hgModCard">
        <small>主要提示词（性格、背景等）</small>
        <textarea
          className="hgSettingInput"
          rows={5}
          maxLength={50000}
          placeholder="写下 TA 的核心性格、背景故事、和你的关系…"
          value={bot.prompt || ""}
          onChange={(e) => updateBot({ prompt: e.target.value })}
        />

        <small>说话语气</small>
        <textarea
          className="hgSettingInput"
          rows={3}
          maxLength={10000}
          placeholder="例如：散漫毒舌、爱吃醋、短句大白话…"
          value={bot.tone || ""}
          onChange={(e) => updateBot({ tone: e.target.value })}
        />

        <small>外貌</small>
        <textarea
          className="hgSettingInput"
          rows={3}
          maxLength={10000}
          placeholder="写下 TA 的发色、瞳色、穿搭风格和标志性细节…"
          value={bot.appearance || ""}
          onChange={(e) => updateBot({ appearance: e.target.value })}
        />

        <small>其他提示词</small>
        <textarea
          className="hgSettingInput"
          rows={3}
          maxLength={10000}
          placeholder="补充互动禁区、专属称呼或其他补充规则…"
          value={bot.extraPrompt || ""}
          onChange={(e) => updateBot({ extraPrompt: e.target.value })}
        />
      </div>

      {/* 小机小人外观（跳换装页，返回回到小手机主页） */}
      <div className="hgModCard">
        <small>小机小人外观（地图上走动的小人形象）</small>
        <div className="hgDressAvatarCard">
          <div className="hgDressAvatarPreview">
            <Avatar look={bot.look} />
          </div>
          <div className="hgDressAvatarBtns">
            <button
              type="button"
              className="hgGlassBtn on"
              onClick={() => openDressForBot?.(bot.id)}
            >
              ✨ 调整小人外观
            </button>
          </div>
        </div>
      </div>

      {s.assistants.length > 1 && (
        <button
          type="button"
          className="hgGlassBtn full"
          style={{ color: "#d94b4b", borderColor: "#e58282" }}
          onClick={() => deleteBot(bot.id)}
        >
          删除这只小机角色卡
        </button>
      )}
    </div>
  );
}
