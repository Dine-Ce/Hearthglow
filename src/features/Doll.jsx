import React from "react";
import { LaceAvatarFrame, SoftSparkle, Studio } from "../Avatar.jsx";
import { I } from "../art/Art.jsx";

function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("无法识别图片"));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// 第一页：精致居民身份证卡片浮在背景上（无素体、无性别选择），上传头像 + 昵称 + 6位ID
export function Identity({ ctx, onNext, flying = false }) {
  const { s, patch, tell } = ctx;
  const human = s.human;
  const displayId = (human.id || "000000").padStart(6, "0");

  async function handleAvatar(file) {
    if (file.size > 10 * 1024 * 1024) {
      tell?.("图片太大了，换一张小一点的吧");
      return;
    }
    try {
      const dataUrl = await shrinkImage(file);
      patch({ human: { ...human, avatar: dataUrl } });
    } catch (e) {
      tell?.(e.message);
    }
  }

  return (
    <section className="identityScene">
      <SoftSparkle className="bgSp bgSp1" />
      <SoftSparkle className="bgSp bgSp2" />
      <SoftSparkle className="bgSp bgSp3" />
      <SoftSparkle className="bgSp bgSp4" />

      <div className={"idCardShell" + (flying ? " flyAway" : "")}>
        {/* 顶部缎带蝴蝶结装饰 */}
        <svg className="cardTopRibbon" viewBox="0 0 180 44" aria-hidden="true">
          <path
            d="M6 28 Q50 38 90 24 Q130 38 174 28"
            fill="none"
            stroke="#e3ced5"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <g stroke="#c8b0b8" strokeWidth="1.3" strokeLinejoin="round">
            <path d="M90 22 C74 3 52 10 58 24 C54 38 75 39 90 22Z" fill="#efe1e6" />
            <path d="M90 22 C106 3 128 10 122 24 C126 38 105 39 90 22Z" fill="#efe1e6" />
            <path d="M84 26 L75 41 L82 37 L87 31Z" fill="#e8d5dc" />
            <path d="M96 26 L105 41 L98 37 L93 31Z" fill="#e8d5dc" />
            <ellipse cx="90" cy="22" rx="6" ry="7" fill="#f7f1f3" />
          </g>
        </svg>

        <div className="idCardBody">
          {/* 蕾丝花边角标 */}
          <span className="laceCorner tl" aria-hidden="true" />
          <span className="laceCorner tr" aria-hidden="true" />
          <span className="laceCorner bl" aria-hidden="true" />
          <span className="laceCorner br" aria-hidden="true" />

          {/* 卡片抬头 */}
          <div className="idCardHead">
            <div className="idHeadLeft">
              <span className="idBrand">Hearthglow</span>
              <span className="idSub">小镇居民证 · Resident Card</span>
            </div>
            <span className="idStamp" aria-hidden="true">
              <I n="spark" size={12} />
              NO.{displayId}
            </span>
          </div>

          {/* 卡片主体：左蕾丝头像框，右昵称与ID */}
          <div className="idCardMain">
            <div className="idAvatarCol">
              <LaceAvatarFrame src={human.avatar} onPick={handleAvatar} />
            </div>
            <div className="idInfoCol">
              <label className="idNameBox">
                <span className="idLabel">昵称</span>
                <input
                  placeholder="写下你的名字"
                  maxLength={24}
                  value={human.name}
                  onChange={(e) =>
                    patch({ human: { ...human, name: e.target.value } })
                  }
                />
              </label>
              <div className="idNumRow">
                <span className="idNumTag">ID</span>
                <span className="idNumVal">{displayId}</span>
              </div>
              <div className="idMiniDecor" aria-hidden="true">
                <span>♡</span>
                <span className="dashLine" />
                <span>✿</span>
              </div>
            </div>
          </div>

          {/* 卡片底部装饰栏 */}
          <div className="idCardFoot">
            <span className="idSeal">✦ 凭此卡入住 Hearthglow 小镇</span>
            <span className="idTinyRibbon">🎀</span>
          </div>
        </div>
      </div>

      <div className="identityActionWrap">
        <button
          type="button"
          className="pinkPrimary idConfirmBtn"
          disabled={flying}
          onClick={onNext}
        >
          <span>确认卡片 · 去捏脸</span>
          <I n="next" size={17} />
        </button>
      </div>
    </section>
  );
}

// 第二页：全屏捏脸工作台（素体 + 发型，其余留白）
export function Create({ ctx, onBack, onNext }) {
  const { s, patch } = ctx;
  return (
    <section className="dollScreen createScreen">
      <Studio
        fullScreen
        look={s.human.look}
        onChange={(look) => patch({ human: { ...s.human, look } })}
        footer={
          <div className="drawerFoot split">
            <button
              type="button"
              className="pinkGhost"
              aria-label="返回上一页"
              onClick={onBack}
            >
              <I n="back" size={18} />
            </button>
            <button type="button" className="pinkPrimary grow" onClick={onNext}>
              <span>下一步 · 连接小机</span>
              <I n="next" size={18} />
            </button>
          </div>
        }
      />
    </section>
  );
}
