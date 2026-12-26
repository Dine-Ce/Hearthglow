import React, { useState } from "react";
import baseImg from "./assets/avatar/base.webp";
import hairCream from "./assets/avatar/hair_cream.webp";
import laceSquareFrameImg from "./assets/avatar/lace_square_frame.png";
import catLaceImg from "./assets/decor/cat_lace.png";
import { I } from "./art/Art.jsx";
import { LIB, PARTS, freshLook } from "./state.js";

// 发型素材：下标与 LIB.hair 的编号一一对应，null = 素体（不戴发型）
export const HAIR_IMG = [null, hairCream];

export function Avatar({ look, className = "" }) {
  const hair = HAIR_IMG[look?.parts?.hair?.id] || null;
  return (
    <span className={"avatar " + className} aria-hidden="true">
      <img src={baseImg} alt="" draggable="false" />
      {hair && (
        <img className="hairLayer" src={hair} alt="" draggable="false" />
      )}
    </span>
  );
}

export function StageBow({ className = "" }) {
  return (
    <svg className={"stageBow " + className} viewBox="0 0 96 56" aria-hidden="true">
      <g stroke="#cfb6be" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M48 26C28 4 6 10 10 27C6 44 29 45 48 26Z" fill="#f2e2e7" />
        <path d="M48 26C68 4 90 10 86 27C90 44 67 45 48 26Z" fill="#f2e2e7" />
        <path d="M18 15C24 16 30 19 36 23" fill="none" stroke="#faf6f7" strokeWidth="1.8" />
        <path d="M78 15C72 16 66 19 60 23" fill="none" stroke="#faf6f7" strokeWidth="1.8" />
        <path d="M42 30L31 50C37 47 41 46 46 41Z" fill="#ecd8de" />
        <path d="M54 30L65 50C59 47 55 46 50 41Z" fill="#ecd8de" />
        <ellipse cx="48" cy="25" rx="7" ry="8.5" fill="#f8eef1" />
      </g>
    </svg>
  );
}

export function SoftSparkle({ className = "" }) {
  return (
    <svg className={"softSparkle " + className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2Q13 10.5 22 12Q13 13.5 12 22Q11 13.5 2 12Q11 10.5 12 2Z"
        fill="#faf7f8"
        stroke="#d9c4cb"
        strokeWidth="1.1"
      />
    </svg>
  );
}

// 方形紫色蝴蝶结蕾丝头像框（图3新素材）
export function LaceAvatarFrame({ src, onPick }) {
  return (
    <label className="laceSquareWrap" title="点击上传头像">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
      <div className="laceSquareInner">
        {src ? (
          <img src={src} alt="头像" />
        ) : (
          <div className="laceUploadHint">
            <I n="plus" size={18} />
            <span>上传头像</span>
          </div>
        )}
      </div>
      <img
        className="laceSquareImg"
        src={laceSquareFrameImg}
        alt=""
        draggable="false"
        aria-hidden="true"
      />
    </label>
  );
}

const FACE_PARTS = new Set(["eyes"]);

// 素材版捏脸工作台：静稳展示素体；选全身部件完整露出，切到五官自动放大到脸；底部改用小猫蕾丝花边
export function Studio({ look, onChange, extra, fullScreen = false, footer = null }) {
  const [part, setPart] = useState("hair");
  const options = LIB[look.library][part] || [];
  const current = look.parts[part] || { id: 0 };
  const zoomFace = FACE_PARTS.has(part);
  const pick = (id) =>
    onChange({
      ...look,
      parts: { ...look.parts, [part]: { ...current, id } },
    });
  return (
    <div className={"dollStudio" + (fullScreen ? " isFull" : "")}>
      <div className={"dollStage" + (zoomFace ? " zoomFace" : "")}>
        <SoftSparkle className="sp1" />
        <SoftSparkle className="sp2" />
        <SoftSparkle className="sp3" />
        <Avatar look={look} className="stageDoll" />
        <img
          className="stageCatLace"
          src={catLaceImg}
          alt=""
          draggable="false"
          aria-hidden="true"
        />
      </div>
      <div className="studioDrawer">
        <div className="studioControls">
          {extra}
          <div className="partTabs">
            {Object.entries(PARTS).map(([k, n]) => (
              <button
                key={k}
                className={part === k ? "on" : ""}
                onClick={() => setPart(k)}
              >
                {n}
                {!LIB[look.library][k].length && (
                  <i className="pending" aria-label="待补" />
                )}
              </button>
            ))}
          </div>
          {options.length ? (
            <div className="optionCards">
              {options.map((n, i) => (
                <button
                  key={n}
                  className={"optionCard " + (current.id === i ? "on" : "")}
                  onClick={() => pick(i)}
                >
                  <span className="optionThumb">
                    <Avatar
                      look={{
                        ...look,
                        parts: { ...look.parts, [part]: { ...current, id: i } },
                      }}
                    />
                  </span>
                  <b>{n}</b>
                </button>
              ))}
            </div>
          ) : (
            <div className="emptySlot">
              <I n="spark" size={16} />
              <span>{PARTS[part]}先留白，素材待补充</span>
            </div>
          )}
        </div>
        {footer}
      </div>
    </div>
  );
}

export function randomLook(library) {
  const l = freshLook(library);
  for (const [k, p] of Object.entries(l.parts)) {
    const list = LIB[library][k];
    if (list.length) p.id = Math.floor(Math.random() * list.length);
  }
  return l;
}
