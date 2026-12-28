import React, { useRef, useState } from "react";
import baseImg from "./assets/avatar/base.webp";
import hairCreamFull from "./assets/avatar/hair_cream_full.webp";
import hairBobFull from "./assets/avatar/hair_bob_full.webp";
import hairMaleSideFull from "./assets/avatar/hair_male_side_full.webp";
import hairMalePartFull from "./assets/avatar/hair_male_part_full.webp";
import hairFWavebobFull from "./assets/avatar/hair_f_wavebob_full.webp";
import hairFTwinbunFull from "./assets/avatar/hair_f_twinbun_full.webp";
import hairFWolfwaveFull from "./assets/avatar/hair_f_wolfwave_full.webp";
import hairFTwintailFull from "./assets/avatar/hair_f_twintail_full.webp";
import hairMMessyFull from "./assets/avatar/hair_m_messy_full.webp";
import hairMSidebraidFull from "./assets/avatar/hair_m_sidebraid_full.webp";
import hairMMulletFull from "./assets/avatar/hair_m_mullet_full.webp";
import hairMFluffyFull from "./assets/avatar/hair_m_fluffy_full.webp";
import hairCreamMask from "./assets/avatar/hair_cream_mask.png";
import hairBobMask from "./assets/avatar/hair_bob_mask.png";
import hairMaleSideMask from "./assets/avatar/hair_male_side_mask.png";
import hairMalePartMask from "./assets/avatar/hair_male_part_mask.png";
import hairFWavebobMask from "./assets/avatar/hair_f_wavebob_mask.png";
import hairFTwinbunMask from "./assets/avatar/hair_f_twinbun_mask.png";
import hairFWolfwaveMask from "./assets/avatar/hair_f_wolfwave_mask.png";
import hairFTwintailMask from "./assets/avatar/hair_f_twintail_mask.png";
import hairMMessyMask from "./assets/avatar/hair_m_messy_mask.png";
import hairMSidebraidMask from "./assets/avatar/hair_m_sidebraid_mask.png";
import hairMMulletMask from "./assets/avatar/hair_m_mullet_mask.png";
import hairMFluffyMask from "./assets/avatar/hair_m_fluffy_mask.png";

import eyeF1 from "./assets/avatar/eyes/eye_f_1.webp";
import eyeF2 from "./assets/avatar/eyes/eye_f_2.webp";
import eyeF3 from "./assets/avatar/eyes/eye_f_3.webp";
import eyeF4 from "./assets/avatar/eyes/eye_f_4.webp";
import eyeF5 from "./assets/avatar/eyes/eye_f_5.webp";
import eyeF6 from "./assets/avatar/eyes/eye_f_6.webp";
import eyeF7 from "./assets/avatar/eyes/eye_f_7.webp";
import eyeF8 from "./assets/avatar/eyes/eye_f_8.webp";
import eyeF9 from "./assets/avatar/eyes/eye_f_9.webp";
import eyeM1 from "./assets/avatar/eyes/eye_m_1.webp";
import eyeM2 from "./assets/avatar/eyes/eye_m_2.webp";
import eyeM3 from "./assets/avatar/eyes/eye_m_3.webp";
import eyeM4 from "./assets/avatar/eyes/eye_m_4.webp";
import eyeM5 from "./assets/avatar/eyes/eye_m_5.webp";
import eyeM6 from "./assets/avatar/eyes/eye_m_6.webp";
import eyeM7 from "./assets/avatar/eyes/eye_m_7.webp";
import eyeM8 from "./assets/avatar/eyes/eye_m_8.webp";

import eyeF1Brow from "./assets/avatar/eyes/eye_f_1_brow.png";
import eyeF2Brow from "./assets/avatar/eyes/eye_f_2_brow.png";
import eyeF3Brow from "./assets/avatar/eyes/eye_f_3_brow.png";
import eyeF4Brow from "./assets/avatar/eyes/eye_f_4_brow.png";
import eyeF5Brow from "./assets/avatar/eyes/eye_f_5_brow.png";
import eyeF6Brow from "./assets/avatar/eyes/eye_f_6_brow.png";
import eyeF7Brow from "./assets/avatar/eyes/eye_f_7_brow.png";
import eyeF8Brow from "./assets/avatar/eyes/eye_f_8_brow.png";
import eyeF9Brow from "./assets/avatar/eyes/eye_f_9_brow.png";
import eyeM1Brow from "./assets/avatar/eyes/eye_m_1_brow.png";
import eyeM2Brow from "./assets/avatar/eyes/eye_m_2_brow.png";
import eyeM3Brow from "./assets/avatar/eyes/eye_m_3_brow.png";
import eyeM4Brow from "./assets/avatar/eyes/eye_m_4_brow.png";
import eyeM5Brow from "./assets/avatar/eyes/eye_m_5_brow.png";
import eyeM6Brow from "./assets/avatar/eyes/eye_m_6_brow.png";
import eyeM7Brow from "./assets/avatar/eyes/eye_m_7_brow.png";
import eyeM8Brow from "./assets/avatar/eyes/eye_m_8_brow.png";

import eyeF1Pupil from "./assets/avatar/eyes/eye_f_1_pupil.png";
import eyeF2Pupil from "./assets/avatar/eyes/eye_f_2_pupil.png";
import eyeF3Pupil from "./assets/avatar/eyes/eye_f_3_pupil.png";
import eyeF4Pupil from "./assets/avatar/eyes/eye_f_4_pupil.png";
import eyeF5Pupil from "./assets/avatar/eyes/eye_f_5_pupil.png";
import eyeF6Pupil from "./assets/avatar/eyes/eye_f_6_pupil.png";
import eyeF7Pupil from "./assets/avatar/eyes/eye_f_7_pupil.png";
import eyeF8Pupil from "./assets/avatar/eyes/eye_f_8_pupil.png";
import eyeF9Pupil from "./assets/avatar/eyes/eye_f_9_pupil.png";
import eyeM1Pupil from "./assets/avatar/eyes/eye_m_1_pupil.png";
import eyeM2Pupil from "./assets/avatar/eyes/eye_m_2_pupil.png";
import eyeM3Pupil from "./assets/avatar/eyes/eye_m_3_pupil.png";
import eyeM4Pupil from "./assets/avatar/eyes/eye_m_4_pupil.png";
import eyeM5Pupil from "./assets/avatar/eyes/eye_m_5_pupil.png";
import eyeM6Pupil from "./assets/avatar/eyes/eye_m_6_pupil.png";
import eyeM7Pupil from "./assets/avatar/eyes/eye_m_7_pupil.png";
import eyeM8Pupil from "./assets/avatar/eyes/eye_m_8_pupil.png";

import laceSquareFrameImg from "./assets/avatar/lace_square_frame.png";
import catLaceImg from "./assets/decor/cat_lace.png";
import { I } from "./art/Art.jsx";
import { EYE_ITEMS, HAIR_ITEMS, CLOTHES_ITEMS, ACCESSORY_ITEMS, SET_ITEMS, LIB, PARTS, freshLook, isHex, generateImage } from "./state.js";
import setCreamKnit from "./assets/avatar/sets/set_cream_knit.webp";
import setDenimBoy from "./assets/avatar/sets/set_denim_boy.webp";
import earSilverPair from "./assets/avatar/earrings/ear_silver_cuff_pair.webp";
import earSilverL from "./assets/avatar/earrings/ear_silver_cuff_l.webp";
import earSilverR from "./assets/avatar/earrings/ear_silver_cuff_r.webp";
import earPearlPair from "./assets/avatar/earrings/ear_pearl_bow_pair.webp";
import earPearlL from "./assets/avatar/earrings/ear_pearl_bow_l.webp";
import earPearlR from "./assets/avatar/earrings/ear_pearl_bow_r.webp";
import earPinkPair from "./assets/avatar/earrings/ear_pink_heart_pair.webp";
import earPinkL from "./assets/avatar/earrings/ear_pink_heart_l.webp";
import earPinkR from "./assets/avatar/earrings/ear_pink_heart_r.webp";
import earCrossPair from "./assets/avatar/earrings/ear_gothic_cross_pair.webp";
import earCrossL from "./assets/avatar/earrings/ear_gothic_cross_l.webp";
import earCrossR from "./assets/avatar/earrings/ear_gothic_cross_r.webp";
import earRosePair from "./assets/avatar/earrings/ear_white_rose_pair.webp";
import earRoseL from "./assets/avatar/earrings/ear_white_rose_l.webp";
import earRoseR from "./assets/avatar/earrings/ear_white_rose_r.webp";
import earMoonPair from "./assets/avatar/earrings/ear_moon_star_pair.webp";
import earMoonL from "./assets/avatar/earrings/ear_moon_star_l.webp";
import earMoonR from "./assets/avatar/earrings/ear_moon_star_r.webp";
import earCherryPair from "./assets/avatar/earrings/ear_cherry_pair.webp";
import earCherryL from "./assets/avatar/earrings/ear_cherry_l.webp";
import earCherryR from "./assets/avatar/earrings/ear_cherry_r.webp";
import earPurplePair from "./assets/avatar/earrings/ear_purple_drop_pair.webp";
import earPurpleL from "./assets/avatar/earrings/ear_purple_drop_l.webp";
import earPurpleR from "./assets/avatar/earrings/ear_purple_drop_r.webp";
import bodyHideMask from "./assets/avatar/body_hide_mask.png";
import clothFGothic from "./assets/avatar/clothes/cloth_f_gothic.webp";
import clothFWedding from "./assets/avatar/clothes/cloth_f_wedding.webp";
import clothFTrench from "./assets/avatar/clothes/cloth_f_trench.webp";
import clothFPunk from "./assets/avatar/clothes/cloth_f_punk.webp";
import clothFShawl from "./assets/avatar/clothes/cloth_f_shawl.webp";
import clothFBunny from "./assets/avatar/clothes/cloth_f_bunny.webp";
import clothMSilver from "./assets/avatar/clothes/cloth_m_silver.webp";
import clothMScarf from "./assets/avatar/clothes/cloth_m_scarf.webp";
import clothMWhite from "./assets/avatar/clothes/cloth_m_white.webp";
import clothMRuffle from "./assets/avatar/clothes/cloth_m_ruffle.webp";
import clothMTank from "./assets/avatar/clothes/cloth_m_tank.webp";
import clothMCoat from "./assets/avatar/clothes/cloth_m_coat.webp";

// 发型素材：下标与 LIB[library].hair 的编号一一对应，null = 素体（不戴发型）
export const HAIR_IMG_BY_LIB = {
  female: [
    null,
    hairCreamFull,
    hairBobFull,
    hairFWavebobFull,
    hairFTwinbunFull,
    hairFWolfwaveFull,
    hairFTwintailFull,
  ],
  male: [
    null,
    hairMaleSideFull,
    hairMalePartFull,
    hairMMessyFull,
    hairMSidebraidFull,
    hairMMulletFull,
    hairMFluffyFull,
  ],
  all: [
    null,
    hairCreamFull,
    hairBobFull,
    hairMaleSideFull,
    hairMalePartFull,
    hairFWavebobFull,
    hairFTwinbunFull,
    hairFWolfwaveFull,
    hairFTwintailFull,
    hairMMessyFull,
    hairMSidebraidFull,
    hairMMulletFull,
    hairMFluffyFull,
  ],
};
export const HAIR_MASK_BY_LIB = {
  female: [
    null,
    hairCreamMask,
    hairBobMask,
    hairFWavebobMask,
    hairFTwinbunMask,
    hairFWolfwaveMask,
    hairFTwintailMask,
  ],
  male: [
    null,
    hairMaleSideMask,
    hairMalePartMask,
    hairMMessyMask,
    hairMSidebraidMask,
    hairMMulletMask,
    hairMFluffyMask,
  ],
  all: [
    null,
    hairCreamMask,
    hairBobMask,
    hairMaleSideMask,
    hairMalePartMask,
    hairFWavebobMask,
    hairFTwinbunMask,
    hairFWolfwaveMask,
    hairFTwintailMask,
    hairMMessyMask,
    hairMSidebraidMask,
    hairMMulletMask,
    hairMFluffyMask,
  ],
};
export const HAIR_IMG = HAIR_IMG_BY_LIB.all;

export const CLOTHES_IMG_BY_LIB = {
  female: [
    null,
    clothFGothic,
    clothFWedding,
    clothFTrench,
    clothFPunk,
    clothFShawl,
    clothFBunny,
  ],
  male: [
    null,
    clothMSilver,
    clothMScarf,
    clothMWhite,
    clothMRuffle,
    clothMTank,
    clothMCoat,
  ],
  all: [
    null,
    clothFGothic,
    clothFWedding,
    clothMSilver,
    clothMScarf,
    clothFTrench,
    clothFPunk,
    clothFShawl,
    clothFBunny,
    clothMWhite,
    clothMRuffle,
    clothMTank,
    clothMCoat,
  ],
};

export const SET_IMG_BY_LIB = {
  female: [null, setCreamKnit],
  male: [null, setDenimBoy],
  all: [null, setCreamKnit, setDenimBoy],
};

const QQ_GEN_BASE_PROMPT = "生成全身QQ人，2.5D插画风格、日韩轻厚涂、精致氛围感。乳白色背景，只生成一个QQ人。";

function autoCutoutCreamBg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const corners = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
        ];
        let br = 0, bg = 0, bb = 0;
        for (const [cx, cy] of corners) {
          const p = (Math.max(0, cy) * w + Math.max(0, cx)) * 4;
          br += d[p];
          bg += d[p + 1];
          bb += d[p + 2];
        }
        br = Math.round(br / 4);
        bg = Math.round(bg / 4);
        bb = Math.round(bb / 4);
        const tol = 20;
        const soft = 42;
        const dist = (idx) => {
          const p = idx * 4;
          const dr = d[p] - br;
          const dg = d[p + 1] - bg;
          const db = d[p + 2] - bb;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };
        const visited = new Uint8Array(w * h);
        const q = new Int32Array(w * h);
        let head = 0, tail = 0;
        const push = (x, y) => {
          const idx = y * w + x;
          if (!visited[idx] && dist(idx) <= soft) {
            visited[idx] = 1;
            q[tail++] = idx;
          }
        };
        for (let x = 0; x < w; x++) {
          push(x, 0);
          push(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          push(0, y);
          push(w - 1, y);
        }
        while (head < tail) {
          const idx = q[head++];
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) push(x - 1, y);
          if (x + 1 < w) push(x + 1, y);
          if (y > 0) push(x, y - 1);
          if (y + 1 < h) push(x, y + 1);
        }
        let minX = w, minY = h, maxX = 0, maxY = 0;
        for (let i = 0; i < w * h; i++) {
          if (visited[i]) {
            const dd = dist(i);
            if (dd <= tol) {
              d[i * 4 + 3] = 0;
            } else {
              const t = (dd - tol) / (soft - tol);
              d[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(t * 255)));
            }
          }
          if (d[i * 4 + 3] > 20) {
            const x = i % w;
            const y = (i - x) / w;
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        if (maxX <= minX || maxY <= minY) {
          resolve(canvas.toDataURL("image/png"));
          return;
        }
        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        const side = Math.round(Math.max(bw, bh) * 1.06);
        const out = document.createElement("canvas");
        out.width = side;
        out.height = side;
        const octx = out.getContext("2d");
        octx.drawImage(canvas, minX, minY, bw, bh, Math.round((side - bw) / 2), Math.round(side - bh - side * 0.02), bw, bh);
        resolve(out.toDataURL("image/webp", 0.92));
      } catch (err) {
        resolve(src);
      }
    };
    img.onerror = () => reject(new Error("读取生成图片失败"));
    img.src = src;
  });
}

const EARRING_ASSETS = {
  silver_cuff: { pair: earSilverPair, l: earSilverL, r: earSilverR },
  pearl_bow: { pair: earPearlPair, l: earPearlL, r: earPearlR },
  pink_heart: { pair: earPinkPair, l: earPinkL, r: earPinkR },
  gothic_cross: { pair: earCrossPair, l: earCrossL, r: earCrossR },
  white_rose: { pair: earRosePair, l: earRoseL, r: earRoseR },
  moon_star: { pair: earMoonPair, l: earMoonL, r: earMoonR },
  cherry: { pair: earCherryPair, l: earCherryL, r: earCherryR },
  purple_drop: { pair: earPurplePair, l: earPurpleL, r: earPurpleR },
};

function getEarringAsset(id) {
  const meta = ACCESSORY_ITEMS[id];
  if (!meta?.key) return null;
  return EARRING_ASSETS[meta.key] || null;
}

const EYE_ASSETS = {
  f_1: { img: eyeF1, brow: eyeF1Brow, pupil: eyeF1Pupil },
  f_2: { img: eyeF2, brow: eyeF2Brow, pupil: eyeF2Pupil },
  f_3: { img: eyeF3, brow: eyeF3Brow, pupil: eyeF3Pupil },
  f_4: { img: eyeF4, brow: eyeF4Brow, pupil: eyeF4Pupil },
  f_5: { img: eyeF5, brow: eyeF5Brow, pupil: eyeF5Pupil },
  f_6: { img: eyeF6, brow: eyeF6Brow, pupil: eyeF6Pupil },
  f_7: { img: eyeF7, brow: eyeF7Brow, pupil: eyeF7Pupil },
  f_8: { img: eyeF8, brow: eyeF8Brow, pupil: eyeF8Pupil },
  f_9: { img: eyeF9, brow: eyeF9Brow, pupil: eyeF9Pupil },
  m_1: { img: eyeM1, brow: eyeM1Brow, pupil: eyeM1Pupil },
  m_2: { img: eyeM2, brow: eyeM2Brow, pupil: eyeM2Pupil },
  m_3: { img: eyeM3, brow: eyeM3Brow, pupil: eyeM3Pupil },
  m_4: { img: eyeM4, brow: eyeM4Brow, pupil: eyeM4Pupil },
  m_5: { img: eyeM5, brow: eyeM5Brow, pupil: eyeM5Pupil },
  m_6: { img: eyeM6, brow: eyeM6Brow, pupil: eyeM6Pupil },
  m_7: { img: eyeM7, brow: eyeM7Brow, pupil: eyeM7Pupil },
  m_8: { img: eyeM8, brow: eyeM8Brow, pupil: eyeM8Pupil },
};

function getEyeAsset(lib, id) {
  const list = EYE_ITEMS[lib] || EYE_ITEMS.female;
  const meta = list[id];
  if (!meta?.key) return null;
  return EYE_ASSETS[meta.key] || null;
}

const HAIR_SWATCHES = [
  "#f4f1f0",
  "#3b3538",
  "#6e564c",
  "#b89a86",
  "#e8c7d1",
  "#b9a6dc",
  "#92b4d8",
  "#9ebda8",
  "#d47a74",
];

const EYE_SWATCHES = [
  "#4d373d",
  "#7d63b8",
  "#6e8fb8",
  "#6f9e85",
  "#b88868",
  "#c47888",
  "#b89a56",
  "#2b2628",
];

const BROW_SWATCHES = [
  "#4d373d",
  "#2c2427",
  "#6e564c",
  "#8d7265",
  "#7d638f",
  "#a88777",
  "#b89a86",
];

function hexToRgb(hex) {
  const h = String(hex || "").replace("#", "");
  if (h.length !== 6) return [244, 241, 240];
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function shouldDyeHair(color) {
  if (!isHex(color)) return false;
  const [r, g, b] = hexToRgb(color);
  return !(r > 238 && g > 234 && b > 232);
}

function shouldDyeEyeColor(color) {
  if (!isHex(color)) return false;
  const c = color.toLowerCase();
  return c !== "#4d373d";
}

export function Avatar({ look, className = "", src = "" }) {
  const lib = look?.library && HAIR_IMG_BY_LIB[look.library] ? look.library : "female";
  const customSrc = !src && typeof look?.customImage === "string" && look.customImage ? look.customImage : "";
  const setId = look?.parts?.set?.id || 0;
  const setImg = !src && !customSrc ? (SET_IMG_BY_LIB[lib]?.[setId] || null) : null;
  const fullOverride = src || customSrc || setImg;
  if (fullOverride) {
    return (
      <span className={"avatar " + className} aria-hidden="true">
        <img src={fullOverride} alt="" draggable="false" />
      </span>
    );
  }
  const hairId = look?.parts?.hair?.id || 0;
  const hair = HAIR_IMG_BY_LIB[lib][hairId] || null;
  const mask = HAIR_MASK_BY_LIB[lib][hairId] || null;
  const hairColor = look?.parts?.hair?.color;
  const applyHairDye = !src && hair && mask && shouldDyeHair(hairColor);
  const maskUrl = mask ? `url("${mask}")` : "none";

  const eyes = look?.parts?.eyes || {};
  const clothesId = look?.parts?.clothes?.id || 0;
  const cloth = !src ? (CLOTHES_IMG_BY_LIB[lib]?.[clothesId] || null) : null;
  const hideBodyStyle = cloth
    ? {
        WebkitMaskImage: `url("${bodyHideMask}")`,
        maskImage: `url("${bodyHideMask}")`,
        WebkitMaskSize: "100% 100%",
        maskSize: "100% 100%",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
      }
    : undefined;
  const eyeAsset = !src ? getEyeAsset(lib, eyes.id || 0) : null;
  const eyeX = Number.isFinite(eyes.x) ? eyes.x : 0;
  const eyeY = Number.isFinite(eyes.y) ? eyes.y : 0;
  const eyeScale = Number.isFinite(eyes.scale) ? eyes.scale : 1;
  const eyeRotate = Number.isFinite(eyes.rotate) ? eyes.rotate : 0;
  const applyPupilDye = Boolean(eyeAsset && shouldDyeEyeColor(eyes.color));
  const applyBrowDye = Boolean(eyeAsset && shouldDyeEyeColor(eyes.browColor));
  const pupilMaskUrl = eyeAsset?.pupil ? `url("${eyeAsset.pupil}")` : "none";
  const browMaskUrl = eyeAsset?.brow ? `url("${eyeAsset.brow}")` : "none";
  const acc = look?.parts?.accessory || {};
  const accAsset = !src ? getEarringAsset(acc.id || 0) : null;
  const accMode = ["both", "left", "right"].includes(acc.mode) ? acc.mode : "both";
  const accLeft = acc.left || { x: -26, y: 0, scale: 1, rotate: 0 };
  const accRight = acc.right || { x: 26, y: 0, scale: 1, rotate: 0 };

  return (
    <span className={"avatar " + className} aria-hidden="true">
      <img src={src || hair || baseImg} alt="" draggable="false" style={hideBodyStyle} />
      {applyHairDye && (
        <>
          <span
            className="hairDyeLayer hairDyeMultiply"
            style={{
              backgroundColor: hairColor,
              WebkitMaskImage: maskUrl,
              maskImage: maskUrl,
            }}
          />
          <span
            className="hairDyeLayer hairDyeSoft"
            style={{
              backgroundColor: hairColor,
              WebkitMaskImage: maskUrl,
              maskImage: maskUrl,
            }}
          />
        </>
      )}
      {cloth && (
        <img className="clothLayer" src={cloth} alt="" draggable="false" />
      )}
      {eyeAsset && (
        <span
          className="eyeLayer"
          style={{
            transform: `translate(${eyeX}%, ${eyeY}%) scale(${eyeScale}) rotate(${eyeRotate}deg)`,
          }}
        >
          <img src={eyeAsset.img} alt="" draggable="false" />
          {applyPupilDye && (
            <span
              className="eyeDyeLayer eyeDyePupil"
              style={{
                backgroundColor: eyes.color,
                WebkitMaskImage: pupilMaskUrl,
                maskImage: pupilMaskUrl,
              }}
            />
          )}
          {applyBrowDye && (
            <span
              className="eyeDyeLayer eyeDyeBrow"
              style={{
                backgroundColor: eyes.browColor,
                WebkitMaskImage: browMaskUrl,
                maskImage: browMaskUrl,
              }}
            />
          )}
        </span>
      )}
      {accAsset && (accMode === "both" || accMode === "left") && (
        <span
          className="earringLayer"
          style={{
            transform: `translate(-50%, -50%) translate(${(Number.isFinite(accLeft.x) ? accLeft.x : -26) * 2.2}%, ${(Number.isFinite(accLeft.y) ? accLeft.y : 0) * 2.2}%) scale(${Number.isFinite(accLeft.scale) ? accLeft.scale : 1}) rotate(${Number.isFinite(accLeft.rotate) ? accLeft.rotate : 0}deg)`,
          }}
        >
          <img src={accAsset.l} alt="" draggable="false" />
        </span>
      )}
      {accAsset && (accMode === "both" || accMode === "right") && (
        <span
          className="earringLayer"
          style={{
            transform: `translate(-50%, -50%) translate(${(Number.isFinite(accRight.x) ? accRight.x : 26) * 2.2}%, ${(Number.isFinite(accRight.y) ? accRight.y : 0) * 2.2}%) scale(${Number.isFinite(accRight.scale) ? accRight.scale : 1}) rotate(${Number.isFinite(accRight.rotate) ? accRight.rotate : 0}deg)`,
          }}
        >
          <img src={accAsset.r} alt="" draggable="false" />
        </span>
      )}
    </span>
  );
}

function ColorPickerPanel({ value, onChange, swatches, defaultHex = "#f4f1f0", label = "色值" }) {
  const safeVal = isHex(value) ? value : defaultHex;
  const [h, s, v] = rgbToHsv(...hexToRgb(safeVal));
  const [hexDraft, setHexDraft] = useState(safeVal);
  const svRef = useRef(null);

  const updateFromHsv = (nh, ns, nv) => {
    const next = rgbToHex(...hsvToRgb(nh, ns, nv));
    setHexDraft(next);
    onChange(next);
  };

  const pickSv = (e) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const ns = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const nv = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    updateFromHsv(h, ns, nv);
  };

  return (
    <div className="hairColorPanel">
      <div className="hairSwatchRow">
        {swatches.map((sw) => (
          <button
            key={sw}
            type="button"
            className={"hairSwatch" + (safeVal.toLowerCase() === sw.toLowerCase() ? " on" : "")}
            style={{ backgroundColor: sw }}
            aria-label={`选择${label} ${sw}`}
            onClick={() => {
              setHexDraft(sw);
              onChange(sw);
            }}
          />
        ))}
      </div>
      <div className="colorRow hairColorRow">
        <div
          ref={svRef}
          className="sv"
          style={{ backgroundColor: `hsl(${Math.round(h)}, 100%, 50%)` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pickSv(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) pickSv(e);
          }}
        >
          <i style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%` }} />
        </div>
        <div className="colorFields">
          <input
            className="hue"
            type="range"
            min="0"
            max="360"
            value={Math.round(h)}
            onChange={(e) => updateFromHsv(Number(e.target.value), s, v)}
            aria-label="色相"
          />
          <div className="hex">
            <i style={{ backgroundColor: safeVal }} />
            <input
              value={hexDraft}
              maxLength={7}
              onChange={(e) => {
                const val = e.target.value;
                setHexDraft(val);
                if (isHex(val)) onChange(val);
              }}
              aria-label={label}
            />
            <button
              type="button"
              className="hairResetBtn"
              onClick={() => {
                setHexDraft(defaultHex);
                onChange(defaultHex);
              }}
            >
              原色
            </button>
          </div>
        </div>
      </div>
    </div>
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
export function Studio({
  look,
  onChange,
  extra,
  fullScreen = false,
  footer = null,
  libraryOverride = null,
  ownedHair = null,
  ownedEyes = null,
  ownedClothes = null,
  ownedAccessories = null,
  coins = 0,
  onUnlockHair = null,
  onUnlockEye = null,
  onUnlockClothes = null,
  onUnlockAccessory = null,
  onboardingOnly = false,
  shopMode = false,
  imageApi = null,
  fallbackApi = null,
  apiKey = "",
  tell = null,
}) {
  const [part, setPart] = useState("hair");
  const [eyeColorTab, setEyeColorTab] = useState("pupil");
  const [accSide, setAccSide] = useState("left");
  const [draggingSide, setDraggingSide] = useState(null);
  const accDragRef = useRef(null);
  const [showAllEyes, setShowAllEyes] = useState(!onboardingOnly);
  const [genPrompt, setGenPrompt] = useState("");
  const [genBusy, setGenBusy] = useState(false);
  const [showGenBox, setShowGenBox] = useState(false);
  const [showTunePanel, setShowTunePanel] = useState(false);
  const activeLib = libraryOverride && LIB[libraryOverride] ? libraryOverride : (LIB[look.library] ? look.library : "female");
  const displayLook = activeLib === look.library ? look : { ...look, library: activeLib };
  const options = LIB[activeLib][part] || [];
  const hairMeta = HAIR_ITEMS[activeLib] || [];
  const eyeMeta = EYE_ITEMS[activeLib] || [];
  const clothesMeta = CLOTHES_ITEMS[activeLib] || [];
  const setMeta = SET_ITEMS[activeLib] || [];
  const current = look.parts[part] || { id: 0 };
  const zoomFace = FACE_PARTS.has(part);
  const getItemMeta = (i) =>
    part === "hair"
      ? hairMeta[i]
      : part === "eyes"
        ? eyeMeta[i]
        : part === "clothes"
          ? clothesMeta[i]
          : part === "accessory"
            ? ACCESSORY_ITEMS[i]
            : part === "set"
              ? setMeta[i]
              : null;
  const isItemOwned = (i) => {
    const meta = getItemMeta(i);
    if (!meta || !meta.price || !meta.key) return true;
    if (part === "hair") return !Array.isArray(ownedHair) || ownedHair.includes(meta.key);
    if (part === "eyes") return !Array.isArray(ownedEyes) || ownedEyes.includes(meta.key);
    if (part === "clothes") return !Array.isArray(ownedClothes) || ownedClothes.includes(meta.key);
    if (part === "accessory") return !Array.isArray(ownedAccessories) || ownedAccessories.includes(meta.key);
    return true;
  };
  const isItemLocked = (i) => !isItemOwned(i);
  const pick = (i) => {
    const meta = getItemMeta(i);
    if (isItemLocked(i) && meta) {
      if (part === "hair" && onUnlockHair) {
        if (coins >= meta.price) {
          onUnlockHair(meta);
          onChange({
            ...displayLook,
            parts: { ...look.parts, [part]: { ...current, id: i } },
          });
        } else {
          onUnlockHair(meta);
        }
      } else if (part === "eyes" && onUnlockEye) {
        if (coins >= meta.price) {
          onUnlockEye(meta);
          onChange({
            ...displayLook,
            parts: { ...look.parts, [part]: { ...current, id: i } },
          });
        } else {
          onUnlockEye(meta);
        }
      } else if (part === "clothes" && onUnlockClothes) {
        if (coins >= meta.price) {
          onUnlockClothes(meta);
          onChange({
            ...displayLook,
            parts: { ...look.parts, [part]: { ...current, id: i } },
          });
        } else {
          onUnlockClothes(meta);
        }
      } else if (part === "accessory" && onUnlockAccessory) {
        if (coins >= meta.price) {
          onUnlockAccessory(meta);
          onChange({
            ...displayLook,
            parts: { ...look.parts, [part]: { ...current, id: i } },
          });
        } else {
          onUnlockAccessory(meta);
        }
      }
      return;
    }
    const nextParts = { ...look.parts, [part]: { ...current, id: i } };
    if (part !== "set" && nextParts.set?.id) {
      nextParts.set = { ...nextParts.set, id: 0 };
    }
    onChange({
      ...displayLook,
      customImage: "",
      parts: nextParts,
    });
  };
  const handleUploadFullImg = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = c.toDataURL("image/webp", 0.9);
        onChange({ ...displayLook, customImage: dataUrl });
        tell?.("已换上透明底全身图立绘");
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };
  const handleAiGenQQ = async () => {
    if (genBusy) return;
    setGenBusy(true);
    try {
      const extraDesc = genPrompt.trim();
      const fullPrompt = extraDesc ? `${QQ_GEN_BASE_PROMPT}${extraDesc}` : QQ_GEN_BASE_PROMPT;
      const rawUrl = await generateImage(imageApi, fallbackApi, apiKey, fullPrompt);
      const cutoutUrl = await autoCutoutCreamBg(rawUrl);
      onChange({ ...displayLook, customImage: cutoutUrl });
      setShowGenBox(false);
      tell?.("QQ人已生成并自动抠图");
    } catch (err) {
      tell?.(err?.message || "生成失败");
    } finally {
      setGenBusy(false);
    }
  };
  const updateEye = (patchObj) =>
    onChange({
      ...displayLook,
      parts: { ...look.parts, eyes: { ...current, ...patchObj } },
    });
  const accMode = ["both", "left", "right"].includes(current.mode) ? current.mode : "both";
  const accLeft = current.left || { x: -26, y: 0, scale: 1, rotate: 0 };
  const accRight = current.right || { x: 26, y: 0, scale: 1, rotate: 0 };
  const activeAccSide = accMode === "left" ? "left" : accMode === "right" ? "right" : accSide;
  const activeAccTransform = activeAccSide === "left" ? accLeft : accRight;
  const updateAcc = (patchObj) =>
    onChange({
      ...displayLook,
      parts: { ...look.parts, accessory: { ...current, mode: accMode, left: accLeft, right: accRight, ...patchObj } },
    });
  const updateAccSide = (side, patchObj) => {
    const prev = side === "left" ? accLeft : accRight;
    updateAcc({ [side]: { ...prev, ...patchObj } });
  };
  const startAccDrag = (side, e) => {
    if (!e.isPrimary) return;
    e.preventDefault();
    e.stopPropagation();
    const box = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!box || !box.width || !box.height) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const startTransform = side === "left" ? accLeft : accRight;
    accDragRef.current = {
      side,
      sx: e.clientX,
      sy: e.clientY,
      w: box.width,
      h: box.height,
      bx: Number.isFinite(startTransform.x) ? startTransform.x : side === "left" ? -26 : 26,
      by: Number.isFinite(startTransform.y) ? startTransform.y : 0,
    };
    setAccSide(side);
    setDraggingSide(side);
  };
  const moveAccDrag = (e) => {
    const d = accDragRef.current;
    if (!d || !e.isPrimary) return;
    e.preventDefault();
    e.stopPropagation();
    const dxPct = ((e.clientX - d.sx) / d.w) * 100;
    const dyPct = ((e.clientY - d.sy) / d.h) * 100;
    const nx = Math.max(-45, Math.min(45, Math.round(d.bx + dxPct)));
    const ny = Math.max(-45, Math.min(45, Math.round(d.by + dyPct)));
    updateAccSide(d.side, { x: nx, y: ny });
  };
  const endAccDrag = (e) => {
    if (!accDragRef.current) return;
    e.stopPropagation();
    accDragRef.current = null;
    setDraggingSide(null);
  };
  const visibleIndices = options
    .map((_, i) => i)
    .filter((i) => {
      const meta = getItemMeta(i);
      if (shopMode) {
        return Boolean(meta && meta.price > 0);
      }
      if (part === "eyes" && onboardingOnly) {
        return showAllEyes ? isItemOwned(i) : Boolean(meta?.open);
      }
      if (part === "hair" || part === "eyes" || part === "clothes" || part === "accessory") {
        return isItemOwned(i);
      }
      return true;
    });
  return (
    <div className={"dollStudio" + (fullScreen ? " isFull" : "")}>
      <div className={"dollStage" + (zoomFace ? " zoomFace" : "")}>
        <SoftSparkle className="sp1" />
        <SoftSparkle className="sp2" />
        <SoftSparkle className="sp3" />
        <div className="stageDollWrap">
          <Avatar look={displayLook} className="stageDoll" />
          {part === "accessory" && current.id > 0 && !shopMode && (
            <div className="accDragOverlay">
              {(accMode === "both" || accMode === "left") && (
                <div
                  className={"accDragHandle" + (activeAccSide === "left" || draggingSide === "left" ? " active" : "")}
                  style={{
                    transform: `translate(-50%, -50%) translate(${(Number.isFinite(accLeft.x) ? accLeft.x : -26) * 2.2}%, ${(Number.isFinite(accLeft.y) ? accLeft.y : 0) * 2.2}%)`,
                  }}
                  aria-label="拖动左耳饰品"
                  onPointerDown={(e) => startAccDrag("left", e)}
                  onPointerMove={moveAccDrag}
                  onPointerUp={endAccDrag}
                  onPointerCancel={endAccDrag}
                />
              )}
              {(accMode === "both" || accMode === "right") && (
                <div
                  className={"accDragHandle" + (activeAccSide === "right" || draggingSide === "right" ? " active" : "")}
                  style={{
                    transform: `translate(-50%, -50%) translate(${(Number.isFinite(accRight.x) ? accRight.x : 26) * 2.2}%, ${(Number.isFinite(accRight.y) ? accRight.y : 0) * 2.2}%)`,
                  }}
                  aria-label="拖动右耳饰品"
                  onPointerDown={(e) => startAccDrag("right", e)}
                  onPointerMove={moveAccDrag}
                  onPointerUp={endAccDrag}
                  onPointerCancel={endAccDrag}
                />
              )}
            </div>
          )}
        </div>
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
          {!shopMode && (
            <div className="customDollBar">
              <label className="customDollBtn" title="透明底的全身图">
                <input type="file" accept="image/*" onChange={handleUploadFullImg} style={{ display: "none" }} />
                <I n="plus" size={14} />
                <span>上传立绘</span>
              </label>
              <button
                type="button"
                className={"customDollBtn" + (showGenBox ? " on" : "")}
                onClick={() => setShowGenBox((v) => !v)}
              >
                <I n="spark" size={14} />
                <span>AI生成QQ人</span>
              </button>
              {look.customImage && (
                <button
                  type="button"
                  className="customDollBtn quiet"
                  onClick={() => onChange({ ...displayLook, customImage: "" })}
                >
                  恢复捏脸
                </button>
              )}
            </div>
          )}
          {!shopMode && (
            <small className="customDollHint">上传提示：透明底的全身图，上传后将直接作为小人立绘</small>
          )}
          {!shopMode && showGenBox && (
            <div className="qqGenBox">
              <input
                type="text"
                value={genPrompt}
                onChange={(e) => setGenPrompt(e.target.value)}
                placeholder="补充外貌特征（如：黑长直、白毛衣、蓝眼睛，可留空）"
                maxLength={200}
              />
              <button
                type="button"
                className="primary"
                disabled={genBusy}
                onClick={handleAiGenQQ}
              >
                {genBusy ? "生成抠图中…" : "生成并自动抠图"}
              </button>
            </div>
          )}
          <div className="partTabs">
            {Object.entries(PARTS).map(([k, n]) => (
              <button
                key={k}
                className={part === k ? "on" : ""}
                onClick={() => setPart(k)}
              >
                {n}
                {!LIB[activeLib][k].length && (
                  <i className="pending" aria-label="待补" />
                )}
              </button>
            ))}
          </div>
          {part === "hair" && current.id > 0 && !shopMode && (
            <div className="tuneFoldWrap">
              <button
                type="button"
                className={"customDollBtn" + (showTunePanel ? " on" : "")}
                onClick={() => setShowTunePanel((v) => !v)}
              >
                {showTunePanel ? "收起发色染色 ▲" : "展开头发染色 ▼"}
              </button>
              {showTunePanel && (
                <ColorPickerPanel
                  value={current.color || "#f4f1f0"}
                  swatches={HAIR_SWATCHES}
                  defaultHex="#f4f1f0"
                  label="发色"
                  onChange={(color) =>
                    onChange({
                      ...displayLook,
                      parts: { ...look.parts, hair: { ...current, color } },
                    })
                  }
                />
              )}
            </div>
          )}
          {part === "eyes" && current.id > 0 && !shopMode && (
            <div className="tuneFoldWrap">
              <button
                type="button"
                className={"customDollBtn" + (showTunePanel ? " on" : "")}
                onClick={() => setShowTunePanel((v) => !v)}
              >
                {showTunePanel ? "收起表情调整与染色 ▲" : "展开表情角度/染色 ▼"}
              </button>
              {showTunePanel && (
                <div className="eyeControlPanel">
              <div className="eyeSliders">
                <label className="eyeSliderRow">
                  <span>角度 <output>{Math.round(current.rotate || 0)}°</output></span>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    value={Math.round(current.rotate || 0)}
                    onChange={(e) => updateEye({ rotate: Number(e.target.value) })}
                  />
                </label>
                <label className="eyeSliderRow">
                  <span>大小 <output>{Math.round((current.scale || 1) * 100)}%</output></span>
                  <input
                    type="range"
                    min="0.6"
                    max="1.45"
                    step="0.02"
                    value={Number.isFinite(current.scale) ? current.scale : 1}
                    onChange={(e) => updateEye({ scale: Number(e.target.value) })}
                  />
                </label>
                <label className="eyeSliderRow">
                  <span>上下 <output>{Math.round(current.y || 0)}</output></span>
                  <input
                    type="range"
                    min="-20"
                    max="20"
                    value={Math.round(current.y || 0)}
                    onChange={(e) => updateEye({ y: Number(e.target.value) })}
                  />
                </label>
              </div>
              <div className="eyeColorTabs">
                <button
                  type="button"
                  className={eyeColorTab === "pupil" ? "on" : ""}
                  onClick={() => setEyeColorTab("pupil")}
                >
                  瞳孔颜色
                </button>
                <button
                  type="button"
                  className={eyeColorTab === "brow" ? "on" : ""}
                  onClick={() => setEyeColorTab("brow")}
                >
                  眉毛睫毛
                </button>
              </div>
              {eyeColorTab === "pupil" ? (
                <ColorPickerPanel
                  value={current.color || "#4d373d"}
                  swatches={EYE_SWATCHES}
                  defaultHex="#4d373d"
                  label="瞳色"
                  onChange={(color) => updateEye({ color })}
                />
              ) : (
                <ColorPickerPanel
                  value={current.browColor || "#4d373d"}
                  swatches={BROW_SWATCHES}
                  defaultHex="#4d373d"
                  label="眉睫色"
                  onChange={(browColor) => updateEye({ browColor })}
                />
              )}
                </div>
              )}
            </div>
          )}
          {part === "accessory" && current.id > 0 && !shopMode && (
            <div className="tuneFoldWrap">
              <button
                type="button"
                className={"customDollBtn" + (showTunePanel ? " on" : "")}
                onClick={() => setShowTunePanel((v) => !v)}
              >
                {showTunePanel ? "收起耳饰位置调整 ▲" : "展开耳饰单双戴/拉条 ▼"}
              </button>
              {showTunePanel && (
                <div className="accControlPanel">
              <div className="accModeSeg">
                <button
                  type="button"
                  className={accMode === "both" ? "on" : ""}
                  onClick={() => updateAcc({ mode: "both" })}
                >
                  双戴
                </button>
                <button
                  type="button"
                  className={accMode === "left" ? "on" : ""}
                  onClick={() => {
                    setAccSide("left");
                    updateAcc({ mode: "left" });
                  }}
                >
                  只戴左耳
                </button>
                <button
                  type="button"
                  className={accMode === "right" ? "on" : ""}
                  onClick={() => {
                    setAccSide("right");
                    updateAcc({ mode: "right" });
                  }}
                >
                  只戴右耳
                </button>
              </div>
              {accMode === "both" && (
                <div className="eyeColorTabs">
                  <button
                    type="button"
                    className={activeAccSide === "left" ? "on" : ""}
                    onClick={() => setAccSide("left")}
                  >
                    调左耳
                  </button>
                  <button
                    type="button"
                    className={activeAccSide === "right" ? "on" : ""}
                    onClick={() => setAccSide("right")}
                  >
                    调右耳
                  </button>
                </div>
              )}
              <div className="accSliders">
                <label className="eyeSliderRow">
                  <span>左右 <output>{Math.round(activeAccTransform.x || 0)}</output></span>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    value={Math.round(activeAccTransform.x || 0)}
                    onChange={(e) => updateAccSide(activeAccSide, { x: Number(e.target.value) })}
                  />
                </label>
                <label className="eyeSliderRow">
                  <span>上下 <output>{Math.round(activeAccTransform.y || 0)}</output></span>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    value={Math.round(activeAccTransform.y || 0)}
                    onChange={(e) => updateAccSide(activeAccSide, { y: Number(e.target.value) })}
                  />
                </label>
                <label className="eyeSliderRow">
                  <span>旋转 <output>{Math.round(activeAccTransform.rotate || 0)}°</output></span>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={Math.round(activeAccTransform.rotate || 0)}
                    onChange={(e) => updateAccSide(activeAccSide, { rotate: Number(e.target.value) })}
                  />
                </label>
                <label className="eyeSliderRow">
                  <span>大小 <output>{Math.round((activeAccTransform.scale || 1) * 100)}%</output></span>
                  <input
                    type="range"
                    min="0.4"
                    max="2.0"
                    step="0.05"
                    value={Number.isFinite(activeAccTransform.scale) ? activeAccTransform.scale : 1}
                    onChange={(e) => updateAccSide(activeAccSide, { scale: Number(e.target.value) })}
                  />
                </label>
              </div>
                </div>
              )}
            </div>
          )}
          {part === "eyes" && onboardingOnly && (
            <div className="eyeFilterRow">
              <button
                type="button"
                className="hairResetBtn"
                onClick={() => setShowAllEyes((v) => !v)}
              >
                {showAllEyes ? "只看开局推荐" : `查看全部 ${eyeMeta.length - 1} 个表情`}
              </button>
            </div>
          )}
          {visibleIndices.length ? (
            <div className="optionCards">
              {visibleIndices.map((i) => {
                const n = options[i];
                const locked = isItemLocked(i);
                const meta = getItemMeta(i);
                return (
                  <button
                    key={n}
                    className={"optionCard " + (current.id === i ? "on" : "") + (locked ? " locked" : "")}
                    onClick={() => pick(i)}
                  >
                    <span className="optionThumb">
                      {part === "accessory" && i > 0 && ACCESSORY_ITEMS[i]?.key && EARRING_ASSETS[ACCESSORY_ITEMS[i].key]?.pair ? (
                        <img
                          src={EARRING_ASSETS[ACCESSORY_ITEMS[i].key].pair}
                          alt=""
                          draggable="false"
                          style={{ width: "100%", height: "100%", objectFit: "contain" }}
                        />
                      ) : part === "clothes" && i > 0 && CLOTHES_IMG_BY_LIB[activeLib]?.[i] ? (
                        <img
                          src={CLOTHES_IMG_BY_LIB[activeLib][i]}
                          alt=""
                          draggable="false"
                          style={{ width: "100%", height: "100%", objectFit: "contain", transform: "scale(1.65) translateY(-16%)" }}
                        />
                      ) : part === "eyes" && i > 0 && getEyeAsset(activeLib, i)?.img ? (
                        <img
                          src={getEyeAsset(activeLib, i).img}
                          alt=""
                          draggable="false"
                          style={{ width: "100%", height: "100%", objectFit: "contain" }}
                        />
                      ) : part === "set" && i > 0 && SET_IMG_BY_LIB[activeLib]?.[i] ? (
                        <img
                          src={SET_IMG_BY_LIB[activeLib][i]}
                          alt=""
                          draggable="false"
                          style={{ width: "100%", height: "100%", objectFit: "contain" }}
                        />
                      ) : (
                        <Avatar
                          look={{
                            ...displayLook,
                            customImage: "",
                            parts: {
                              ...look.parts,
                              set: { ...(look.parts.set || { id: 0 }), id: part === "set" ? i : 0 },
                              [part]: { ...current, id: i },
                            },
                          }}
                        />
                      )}
                      {locked && meta && (
                        <span className="optionPrice">
                          <I n="coin" size={10} />
                          {meta.price}
                        </span>
                      )}
                      {shopMode && !locked && meta && meta.price > 0 && (
                        <span className="optionPrice" style={{ background: "#e9f6ec", borderColor: "#b7dfc2", color: "#2f6c43" }}>
                          已拥有
                        </span>
                      )}
                    </span>
                    <b>{n}</b>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="emptySlot">
              <I n="spark" size={16} />
              <span>{shopMode ? `${PARTS[part]}暂未上新` : `${PARTS[part]}先留白，素材待补充`}</span>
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
