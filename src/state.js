export const KEY = "hearthglow.town.v1";
export const THEMES = {
  honey: "蜂蜜奶油",
  rose: "蔷薇古董茶",
  moss: "雨后苔绿",
};
export const PHONE_THEMES = {
  lavender: { name: "薰衣草", tint: "#c9b8e8", accent: "#6d569e", glow: "#e9dfff" },
  mist: { name: "冰雾蓝", tint: "#b7d2eb", accent: "#496f96", glow: "#e0efff" },
  rose: { name: "干枯玫", tint: "#e6bfd0", accent: "#8d4f6a", glow: "#fae6ee" },
  cream: { name: "奶油白", tint: "#efe3cf", accent: "#7f664b", glow: "#fff7e8" },
  sage: { name: "鼠尾草", tint: "#bdd8c6", accent: "#46725c", glow: "#e4f3e8" },
};
export const PHONE_MATERIALS = {
  frosted: "毛玻璃",
  liquid: "液态玻璃",
  solid: "普通色块",
};
function hexToRgb(hex) {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}
function mixHex(hex, targetHex, ratio) {
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  if (!a || !b) return hex;
  const m = (x, y) => Math.round(x + (y - x) * ratio);
  const to2 = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return `#${to2(m(a.r, b.r))}${to2(m(a.g, b.g))}${to2(m(a.b, b.b))}`;
}
export function buildThemeStyle(phoneTheme = "lavender", customColor = "") {
  const color = isHex(customColor)
    ? customColor
    : PHONE_THEMES[phoneTheme]?.tint || PHONE_THEMES.lavender.tint;
  const rgb = hexToRgb(color);
  const accent = mixHex(color, "#2f2442", 0.42);
  const ink = mixHex(color, "#1f182c", 0.72);
  const sub = mixHex(color, "#3f3552", 0.52);
  const bgA = mixHex(color, "#ffffff", 0.78);
  const bgB = mixHex(color, "#ffffff", 0.58);
  const bgC = mixHex(color, "#ffffff", 0.88);
  const line = mixHex(color, "#ffffff", 0.45);
  const soft = mixHex(color, "#ffffff", 0.68);
  const ar = hexToRgb(accent);
  return {
    "--pg-bg-a": bgA,
    "--pg-bg-b": bgB,
    "--pg-bg-c": bgC,
    "--pg-orb-1": `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.55)`,
    "--pg-orb-2": `rgba(${Math.min(255, rgb.r + 24)}, ${Math.min(255, rgb.g + 16)}, ${Math.min(255, rgb.b + 28)}, 0.6)`,
    "--pg-orb-3": `rgba(${Math.max(0, rgb.r - 12)}, ${Math.min(255, rgb.g + 12)}, ${Math.min(255, rgb.b + 20)}, 0.42)`,
    "--pg-ink": ink,
    "--pg-sub": sub,
    "--pg-accent": accent,
    "--pg-glass": `rgba(255, 255, 255, ${Math.min(0.52, 0.22 + (1 - (rgb.r + rgb.g + rgb.b) / 765) * 0.25)})`,
    "--pg-glass-strong": "rgba(255, 255, 255, 0.5)",
    "--pg-border-hi": "rgba(255, 255, 255, 0.82)",
    "--pg-border-lo": `rgba(${ar.r}, ${ar.g}, ${ar.b}, 0.24)`,
    "--pg-shadow": `rgba(${ar.r}, ${ar.g}, ${ar.b}, 0.16)`,
    "--global-dot": `rgba(${ar.r}, ${ar.g}, ${ar.b}, 0.11)`,
    "--bg": bgC,
    "--card": "#ffffffd8",
    "--soft": soft,
    "--line": line,
    "--ink": ink,
    "--faint": sub,
    "--accent": accent,
    "--btn": accent,
    "--door": mixHex(color, "#d0eadb", 0.58),
    "--wall": mixHex(color, "#ffffff", 0.66),
    "--roof": mixHex(color, "#ffffff", 0.34),
    "--glow": mixHex(color, "#ffffff", 0.72),
  };
}
export const PHONE_APPS = [
  { id: "messages", name: "信息", desc: "消息列表 · 通讯录 · 朋友圈" },
  { id: "call", name: "电话", desc: "主动呼出 · 小机来电 · 通话记录" },
  { id: "forum", name: "Heart论坛", desc: "逛逛小镇里的帖子和异步回帖" },
  { id: "memo", name: "备忘录", desc: "随手记下想到的小事" },
  { id: "diary", name: "日记", desc: "悄悄写下的私房心事（与小屋同步）" },
  { id: "dress", name: "装扮", desc: "头像、全局配色、质感与聊天显示" },
  { id: "cards", name: "角色卡", desc: "编辑每只小机的资料、头像、外观与默认模型" },
  { id: "memory", name: "记忆库", desc: "人设、长期记忆分组与世界书" },
  { id: "album", name: "相册", desc: "收藏每一次生成的图片" },
  { id: "music", name: "音乐", desc: "全局不断音歌单与一起听歌词" },
  { id: "recorder", name: "录音机", desc: "留住不想忘的声音（本机存档）" },
  { id: "anniversary", name: "纪念日", desc: "把重要的日子圈起来" },
  { id: "mailbox", name: "信箱", desc: "系统信件 · 小机来信 · 邻居来信" },
  { id: "settings", name: "设置", desc: "本地工具、默认模型与离开提醒" },
  { id: "wish", name: "许愿", desc: "提交想要的更新与反馈（直达管理员）" },
  { id: "admin", name: "居民台账", desc: "仅管理员可见 · 已注册玩家 ID 与去重记录", adminOnly: true },
];
export const PARTS = {
  set: "套装",
  hair: "发型",
  eyes: "表情",
};
export const HAIR_ITEMS = {
  female: [
    { id: 0, name: "素体", price: 0 },
    { id: 1, name: "奶油长发", price: 0 },
    { id: 2, name: "短波波", price: 0 },
    { id: 3, name: "微卷短发", price: 388, key: "f_wavebob" },
    { id: 4, name: "双丸子编发", price: 520, key: "f_twinbun" },
    { id: 5, name: "狼尾波浪", price: 288, key: "f_wolfwave" },
    { id: 6, name: "双马尾", price: 188, key: "f_twintail" },
  ],
  male: [
    { id: 0, name: "素体", price: 0 },
    { id: 1, name: "侧分碎发", price: 0 },
    { id: 2, name: "中分碎发", price: 0 },
    { id: 3, name: "凌乱短碎", price: 188, key: "m_messy" },
    { id: 4, name: "侧编长发", price: 288, key: "m_sidebraid" },
    { id: 5, name: "狼尾层次", price: 528, key: "m_mullet" },
    { id: 6, name: "蓬松短发", price: 388, key: "m_fluffy" },
  ],
};
HAIR_ITEMS.all = [
  { id: 0, name: "素体", price: 0 },
  { id: 1, name: "奶油长发", price: 0 },
  { id: 2, name: "短波波", price: 0 },
  { id: 3, name: "侧分碎发", price: 0 },
  { id: 4, name: "中分碎发", price: 0 },
  { id: 5, name: "微卷短发", price: 388, key: "f_wavebob" },
  { id: 6, name: "双丸子编发", price: 520, key: "f_twinbun" },
  { id: 7, name: "狼尾波浪", price: 288, key: "f_wolfwave" },
  { id: 8, name: "双马尾", price: 188, key: "f_twintail" },
  { id: 9, name: "凌乱短碎", price: 188, key: "m_messy" },
  { id: 10, name: "侧编长发", price: 288, key: "m_sidebraid" },
  { id: 11, name: "狼尾层次", price: 528, key: "m_mullet" },
  { id: 12, name: "蓬松短发", price: 388, key: "m_fluffy" },
];
export const EYE_ITEMS = {
  female: [
    { id: 0, name: "无表情", open: true, price: 0 },
    { id: 1, name: "开心大笑", key: "f_2", open: true, price: 0 },
    { id: 2, name: "眨眼浅笑", key: "f_3", open: true, price: 0 },
    { id: 3, name: "生气鼓腮", key: "f_1", open: false, price: 128 },
    { id: 4, name: "半眯淡定", key: "f_4", open: false, price: 128 },
    { id: 5, name: "泪眼汪汪", key: "f_5", open: false, price: 188 },
    { id: 6, name: "吐舌眨眼", key: "f_6", open: false, price: 168 },
    { id: 7, name: "冷汗慌张", key: "f_7", open: false, price: 158 },
    { id: 8, name: "疑惑睁眼", key: "f_8", open: false, price: 128 },
    { id: 9, name: "哇哇大哭", key: "f_9", open: false, price: 228 },
  ],
  male: [
    { id: 0, name: "无表情", open: true, price: 0 },
    { id: 1, name: "元气微笑", key: "m_1", open: true, price: 0 },
    { id: 2, name: "委屈懵圈", key: "m_2", open: true, price: 0 },
    { id: 3, name: "爱心眼", key: "m_3", open: false, price: 258 },
    { id: 4, name: "青筋无语", key: "m_4", open: false, price: 128 },
    { id: 5, name: "开心张嘴", key: "m_5", open: false, price: 158 },
    { id: 6, name: "委屈流汗", key: "m_6", open: false, price: 168 },
    { id: 7, name: "得意吐舌", key: "m_7", open: false, price: 188 },
    { id: 8, name: "星星猫嘴", key: "m_8", open: false, price: 288 },
  ],
};
EYE_ITEMS.all = [
  { id: 0, name: "无表情", open: true, price: 0 },
  { id: 1, name: "开心大笑", key: "f_2", open: true, price: 0 },
  { id: 2, name: "眨眼浅笑", key: "f_3", open: true, price: 0 },
  { id: 3, name: "元气微笑", key: "m_1", open: true, price: 0 },
  { id: 4, name: "委屈懵圈", key: "m_2", open: true, price: 0 },
  { id: 5, name: "生气鼓腮", key: "f_1", open: false, price: 128 },
  { id: 6, name: "半眯淡定", key: "f_4", open: false, price: 128 },
  { id: 7, name: "泪眼汪汪", key: "f_5", open: false, price: 188 },
  { id: 8, name: "吐舌眨眼", key: "f_6", open: false, price: 168 },
  { id: 9, name: "冷汗慌张", key: "f_7", open: false, price: 158 },
  { id: 10, name: "疑惑睁眼", key: "f_8", open: false, price: 128 },
  { id: 11, name: "哇哇大哭", key: "f_9", open: false, price: 228 },
  { id: 12, name: "爱心眼", key: "m_3", open: false, price: 258 },
  { id: 13, name: "青筋无语", key: "m_4", open: false, price: 128 },
  { id: 14, name: "开心张嘴", key: "m_5", open: false, price: 158 },
  { id: 15, name: "委屈流汗", key: "m_6", open: false, price: 168 },
  { id: 16, name: "得意吐舌", key: "m_7", open: false, price: 188 },
  { id: 17, name: "星星猫嘴", key: "m_8", open: false, price: 288 },
];
export const CLOTHES_ITEMS = {
  female: [
    { id: 0, name: "默认", price: 0 },
    { id: 1, name: "暗夜哥特", key: "f_gothic", price: 0 },
    { id: 2, name: "白蔷薇礼裙", key: "f_wedding", price: 0 },
    { id: 3, name: "雾棕风衣", key: "f_trench", price: 188 },
    { id: 4, name: "甜酷骨架", key: "f_punk", price: 258 },
    { id: 5, name: "奶油披肩", key: "f_shawl", price: 328 },
    { id: 6, name: "粉兔洛丽塔", key: "f_bunny", price: 388 },
  ],
  male: [
    { id: 0, name: "默认", price: 0 },
    { id: 1, name: "银灰机车", key: "m_silver", price: 0 },
    { id: 2, name: "蓝围巾大衣", key: "m_scarf", price: 0 },
    { id: 3, name: "白衬衫斜挎", key: "m_white", price: 188 },
    { id: 4, name: "宫廷荷叶边", key: "m_ruffle", price: 288 },
    { id: 5, name: "黑背心酷盖", key: "m_tank", price: 168 },
    { id: 6, name: "黑呢大衣", key: "m_coat", price: 328 },
  ],
};
CLOTHES_ITEMS.all = [
  { id: 0, name: "默认", price: 0 },
  { id: 1, name: "暗夜哥特", key: "f_gothic", price: 0 },
  { id: 2, name: "白蔷薇礼裙", key: "f_wedding", price: 0 },
  { id: 3, name: "银灰机车", key: "m_silver", price: 0 },
  { id: 4, name: "蓝围巾大衣", key: "m_scarf", price: 0 },
  { id: 5, name: "雾棕风衣", key: "f_trench", price: 188 },
  { id: 6, name: "甜酷骨架", key: "f_punk", price: 258 },
  { id: 7, name: "奶油披肩", key: "f_shawl", price: 328 },
  { id: 8, name: "粉兔洛丽塔", key: "f_bunny", price: 388 },
  { id: 9, name: "白衬衫斜挎", key: "m_white", price: 188 },
  { id: 10, name: "宫廷荷叶边", key: "m_ruffle", price: 288 },
  { id: 11, name: "黑背心酷盖", key: "m_tank", price: 168 },
  { id: 12, name: "黑呢大衣", key: "m_coat", price: 328 },
];
export const ACCESSORY_ITEMS = [
  { id: 0, name: "无", price: 0 },
  { id: 1, name: "银色耳骨钉", key: "silver_cuff", price: 0 },
  { id: 2, name: "珍珠蝴蝶结", key: "pearl_bow", price: 128 },
  { id: 3, name: "粉晶爱心", key: "pink_heart", price: 128 },
  { id: 4, name: "黑银十字架", key: "gothic_cross", price: 158 },
  { id: 5, name: "白蔷薇珠坠", key: "white_rose", price: 158 },
  { id: 6, name: "日月星辰", key: "moon_star", price: 168 },
  { id: 7, name: "奶油小樱桃", key: "cherry", price: 128 },
  { id: 8, name: "紫晶水滴", key: "purple_drop", price: 168 },
];
export const SET_ITEMS = {
  female: [
    { id: 0, name: "无", price: 0 },
    { id: 1, name: "奶油针织", key: "cream_knit", price: 0 },
    { id: 2, name: "银发蝴蝶结", key: "f_silver_bow", price: 0 },
    { id: 3, name: "雾棕卷毛衣", key: "f_brown_knit", price: 288 },
    { id: 4, name: "白蕾丝卷发", key: "f_lace_curl", price: 328 },
    { id: 5, name: "卡其风衣", key: "f_trench_bag", price: 258 },
    { id: 6, name: "深海人鱼", key: "f_mermaid_blue", price: 520 },
  ],
  male: [
    { id: 0, name: "无", price: 0 },
    { id: 1, name: "清爽牛仔", key: "denim_boy", price: 0 },
    { id: 2, name: "白发黑帽衫", key: "m_black_hoodie", price: 288 },
    { id: 3, name: "彩毛黑卫衣", key: "m_rainbow_hair", price: 328 },
    { id: 4, name: "银发领带", key: "m_white_tie", price: 388 },
    { id: 5, name: "猫耳白卫衣", key: "m_cat_headphone", price: 420 },
    { id: 6, name: "酒红酷盖", key: "m_red_tank", price: 388 },
  ],
};
SET_ITEMS.all = [
  { id: 0, name: "无", price: 0 },
  { id: 1, name: "奶油针织", key: "cream_knit", price: 0 },
  { id: 2, name: "银发蝴蝶结", key: "f_silver_bow", price: 0 },
  { id: 3, name: "清爽牛仔", key: "denim_boy", price: 0 },
  { id: 4, name: "雾棕卷毛衣", key: "f_brown_knit", price: 288 },
  { id: 5, name: "白蕾丝卷发", key: "f_lace_curl", price: 328 },
  { id: 6, name: "卡其风衣", key: "f_trench_bag", price: 258 },
  { id: 7, name: "深海人鱼", key: "f_mermaid_blue", price: 520 },
  { id: 8, name: "白发黑帽衫", key: "m_black_hoodie", price: 288 },
  { id: 9, name: "彩毛黑卫衣", key: "m_rainbow_hair", price: 328 },
  { id: 10, name: "银发领带", key: "m_white_tie", price: 388 },
  { id: 11, name: "猫耳白卫衣", key: "m_cat_headphone", price: 420 },
  { id: 12, name: "酒红酷盖", key: "m_red_tank", price: 388 },
];
export const LIB = {
  female: { set: SET_ITEMS.female.map((x) => x.name), hair: HAIR_ITEMS.female.map((x) => x.name), eyes: EYE_ITEMS.female.map((x) => x.name) },
  male: { set: SET_ITEMS.male.map((x) => x.name), hair: HAIR_ITEMS.male.map((x) => x.name), eyes: EYE_ITEMS.male.map((x) => x.name) },
  all: { set: SET_ITEMS.all.map((x) => x.name), hair: HAIR_ITEMS.all.map((x) => x.name), eyes: EYE_ITEMS.all.map((x) => x.name) },
};
export const GOODS = [
  { id: "bow", name: "莓果发夹", emoji: "🎀", shop: "wear", price: 50 },
  { id: "coat", name: "奶油开衫", emoji: "🧥", shop: "wear", price: 120 },
  { id: "plant", name: "窗台绿植", emoji: "🪴", shop: "home", price: 60 },
  { id: "lamp", name: "蘑菇夜灯", emoji: "🍄", shop: "home", price: 90 },
  { id: "sofa", name: "云朵沙发", emoji: "🛋️", shop: "home", price: 150 },
  { id: "f_sofa_cream", name: "奶油双人沙发", shop: "home", price: 0 },
  { id: "f_bed_plaid", name: "格纹双人床", shop: "home", price: 0 },
  { id: "f_dining_set", name: "原木餐桌椅", shop: "home", price: 0 },
  { id: "f_desk_set", name: "原木书桌椅", shop: "home", price: 0 },
  { id: "f_rug_rect", name: "蕾丝方地毯", shop: "home", price: 0 },
  { id: "f_chair_sage", name: "抹茶单人椅", shop: "home", price: 98 },
  { id: "f_chair_cream", name: "奶油单人椅", shop: "home", price: 98 },
  { id: "f_wood_table", name: "原木花瓶桌", shop: "home", price: 128 },
  { id: "f_rug_oval", name: "花边椭圆毯", shop: "home", price: 108 },
  { id: "f_round_bed_flower", name: "花朵圆床", shop: "home", price: 228 },
  { id: "f_round_bed_throw", name: "搭毯圆窝", shop: "home", price: 218 },
  { id: "f_bookshelf", name: "绿植原木书架", shop: "home", price: 168 },
  { id: "f_sofa_curved", name: "弧形奶油沙发", shop: "home", price: 248 },
  { id: "f_round_sofa_big", name: "云朵大圆沙发", shop: "home", price: 268 },
  { id: "f_pillow_plaid", name: "格纹抱枕", shop: "home", price: 58 },
  { id: "f_cushion_flower", name: "花朵坐垫", shop: "home", price: 68 },
  { id: "f_plush_bunny", name: "奶油小兔玩偶", shop: "home", price: 88 },
  { id: "f_plush_bear", name: "泰迪小熊玩偶", shop: "home", price: 88 },
  { id: "f_tv_stand", name: "电视与木柜", shop: "home", price: 188 },
  { id: "f_laptop", name: "手绘笔记本", shop: "home", price: 128 },
  { id: "f_wardrobe", name: "奶油双门衣柜", shop: "home", price: 198 },
  { id: "f_coffee_table", name: "小圆茶几", shop: "home", price: 118 },
  { id: "f_table_lamp", name: "暖光小台灯", shop: "home", price: 78 },
];
export const JOBS = [
  "把今天的第一杯拿铁做成了小熊",
  "替店主写了门口的今日菜单",
  "给靠窗那桌端了两盘曲奇",
  "整理好一排还温着的杯子",
];
export const HOUSE_STYLES = [
  { id: "house_1", name: "奶油斜顶洋房", price: 200 },
  { id: "house_2", name: "和风瓦顶小屋", price: 200 },
  { id: "house_3", name: "原木露台别墅", price: 200 },
];
export const VISIT = {};
export const FIELDS = {
  persona: "人设卡",
  memory: "长期记忆",
  summary: "聊天摘要",
};
export const COOLDOWN = 30000;
export const freshLook = (library = "female") => ({
  library,
  customImage: "",
  parts: Object.fromEntries(
    Object.keys(PARTS).map((k, i) => {
      const part = {
        id: 0,
        color: ["#655157", "#c78a9f", "#4d373d", "#efb0be", "#f4f1f0"][i] || "#655157",
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
      };
      if (k === "eyes") part.browColor = "#4d373d";
      if (k === "accessory") {
        part.mode = "both";
        part.left = { x: -26, y: 0, scale: 1, rotate: 0 };
        part.right = { x: 26, y: 0, scale: 1, rotate: 0 };
      }
      return [k, part];
    }),
  ),
});
export function nextCottageId(assistants = []) {
  const used = new Set(
    assistants.map((x) => x?.cottageId).filter((id) => /^sweetie_\d{6,8}$/.test(id)),
  );
  let i = 0;
  while (used.has(`sweetie_${String(i).padStart(6, "0")}`)) i++;
  return `sweetie_${String(i).padStart(6, "0")}`;
}
export function nextBotId(assistants = []) {
  let max = 0;
  for (const b of assistants) {
    const m = String(b?.botId || "").match(/^H_(\d+)$/);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num > max) max = num;
    }
  }
  const nextNum = max + 1;
  return `H_${String(nextNum).padStart(6, "0")}`;
}
export function mergeMemory(existing, incoming) {
  const out = {};
  for (const k of Object.keys(FIELDS)) {
    const a = String(existing?.[k] || "").trim();
    const b = String(incoming?.[k] || "").trim();
    if (!a) {
      out[k] = b.slice(0, 50000);
      continue;
    }
    if (!b) {
      out[k] = a.slice(0, 50000);
      continue;
    }
    const seen = new Set(
      a
        .split(/\r?\n+/)
        .map((line) => line.trim())
        .filter(Boolean),
    );
    const additions = [];
    for (const line of b.split(/\r?\n+/)) {
      const trimmed = line.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        additions.push(line);
      }
    }
    out[k] = (additions.length ? `${a}\n${additions.join("\n")}` : a).slice(0, 50000);
  }
  return out;
}
export function fresh() {
  return {
    version: 1,
    step: 0,
    done: false,
    human: { name: "", id: "000000", avatar: "", look: freshLook("all") },
    assistants: [
      {
        id: "01",
        cottageId: "sweetie_000000",
        botId: "H_000000",
        name: "",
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
      },
    ],
    active: "01",
    townBotId: "01",
    api: { url: "", model: "" },
    imageApi: { url: "", model: "" },
    voiceApi: { url: "", model: "", voice: "alloy" },
    memory: { persona: "", memory: "", summary: "" },
    worldbook: "",
    regex: "",
    theme: "honey",
    phoneTheme: "lavender",
    phoneCustomColor: "",
    phoneMaterial: "frosted",
    phonePrefs: {
      multiBubble: true,
      showThought: true,
      showTokens: false,
      showTimestamp: true,
      showBotAvatar: true,
      showUserAvatar: true,
      showSenderName: true,
    },
    mood: { title: "", detail: "", version: 0, seenByBotIds: [] },
    contacts: [],
    moments: [],
    album: [],
    momentImageChance: 0.35,
    recordChance: 0.2,
    memoryEnabled: true,
    memories: [],
    worldBooks: [],
    mcpServers: [],
    toolsEnabled: {
      imageGen: true,
      browser: true,
      timeTemp: true,
      call: true,
      clipboard: false,
      tts: true,
      calculator: true,
      screenTime: false,
      location: false,
      diary: true,
      moments: true,
      memo: true,
      anniversary: true,
      listenTogether: true,
      forum: true,
      mail: true,
      appControl: false,
      recorder: true,
    },
    providers: [],
    defaultModels: {
      chat: "",
      image: "",
      tts: "",
      search: "",
      notify: "",
      summary: "",
    },
    notifySettings: {
      asked: false,
      enabled: false,
      tiers: { 20: true, 40: true, 60: true, 120: true },
    },
    forumPosts: [],
    memos: [],
    diaries: [],
    recordings: [],
    anniversaries: [],
    mails: [],
    wishes: [],
    callLogs: [],
    awayMinutes: 60,
    playlist: [],
    coins: 50,
    owned: [],
    ownedHair: [],
    ownedEyes: [],
    ownedSets: [],
    houseStyle: "house_1",
    unlockedHouses: ["house_1"],
    housePos: { x: 50, y: 44 },
    showNames: true,
    layout: { inside: {}, outside: {} },
    ledger: [],
    lastJob: 0,
    doorLocked: false,
    diaryEnabled: false,
    diaryPin: "",
  };
}
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
export const clamp = (v, min, max, fallback = min) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.max(min, Math.min(max, v))
    : fallback;
const str = (v, max = 50000) => (typeof v === "string" ? v.slice(0, max) : "");
export function makeId(prefix = "m") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
export const isHex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export function safeLook(raw, lib = "female") {
  const library = Object.hasOwn(LIB, raw?.library) ? raw.library : lib;
  const base = freshLook(library);
  if (
    typeof raw?.customImage === "string" &&
    (raw.customImage.startsWith("data:image/") || /^https?:\/\//i.test(raw.customImage)) &&
    raw.customImage.length < 1500000
  ) {
    base.customImage = raw.customImage;
  }
  for (const [k, b] of Object.entries(base.parts)) {
    const x = obj(raw?.parts?.[k]);
    const next = {
      id: Math.trunc(clamp(x.id, 0, Math.max(0, LIB[library][k].length - 1))),
      color: isHex(x.color) ? x.color : b.color,
      x: clamp(x.x, -24, 24, 0),
      y: clamp(x.y, -24, 24, 0),
      scale: clamp(x.scale, 0.55, 1.5, 1),
      rotate: clamp(x.rotate, -45, 45, 0),
    };
    if (k === "eyes") {
      next.browColor = isHex(x.browColor) ? x.browColor : "#4d373d";
    }
    if (k === "accessory") {
      next.mode = ["both", "left", "right"].includes(x.mode) ? x.mode : "both";
      const l = obj(x.left);
      const r = obj(x.right);
      next.left = {
        x: clamp(l.x, -45, 45, -26),
        y: clamp(l.y, -45, 45, 0),
        scale: clamp(l.scale, 0.4, 2.0, 1),
        rotate: clamp(l.rotate, -180, 180, 0),
      };
      next.right = {
        x: clamp(r.x, -45, 45, 26),
        y: clamp(r.y, -45, 45, 0),
        scale: clamp(r.scale, 0.4, 2.0, 1),
        rotate: clamp(r.rotate, -180, 180, 0),
      };
    }
    base.parts[k] = next;
  }
  return base;
}
export function importSave(raw) {
  if (
    !raw ||
    raw.version !== 1 ||
    !Array.isArray(raw.assistants) ||
    !raw.assistants.length ||
    !raw.human
  )
    throw new Error("这不是 Hearthglow v1 存档");
  const s = fresh(),
    seen = new Set();
  s.assistants = raw.assistants.slice(0, 8).map((a, i) => {
    a = obj(a);
    let id = str(a.id, 12) || String(i + 1).padStart(2, "0");
    if (seen.has(id)) id = `slot-${i + 1}`;
    while (seen.has(id)) id += "x";
    seen.add(id);
    const rawCottage = str(a.cottageId, 24);
    const cottageId = /^sweetie_\d{6,8}$/.test(rawCottage)
      ? (rawCottage.startsWith("sweetie_0000000") ? rawCottage.replace("sweetie_00", "sweetie_") : rawCottage)
      : `sweetie_${String(i).padStart(6, "0")}`;
    const rawBotId = str(a.botId, 16);
    const botId = /^H_\d{6}$/.test(rawBotId)
      ? rawBotId
      : `H_${String(i).padStart(6, "0")}`;
    const rawBotAvatar =
      typeof a.avatar === "string" &&
      a.avatar.startsWith("data:image/") &&
      a.avatar.length < 300000
        ? a.avatar
        : "";
    return {
      id,
      cottageId,
      botId,
      name: str(a.name, 32),
      gender: str(a.gender, 16),
      avatar: rawBotAvatar,
      prompt: str(a.prompt),
      tone: str(a.tone, 10000),
      appearance: str(a.appearance, 10000),
      extraPrompt: str(a.extraPrompt, 10000),
      lastChat: str(a.lastChat, 4000),
      model: str(a.model, 150),
      reasoningEffort: ["default", "low", "medium", "high"].includes(a.reasoningEffort)
        ? a.reasoningEffort
        : "default",
      contextSummary: str(a.contextSummary, 12000),
      memory: {
        persona: str(a.memory?.persona),
        memory: str(a.memory?.memory),
        summary: str(a.memory?.summary),
      },
      worldbook: str(a.worldbook),
      worldBookIds: Array.isArray(a.worldBookIds)
        ? a.worldBookIds.filter((x) => typeof x === "string").slice(0, 50)
        : [],
      mcpIds: Array.isArray(a.mcpIds)
        ? a.mcpIds.filter((x) => typeof x === "string").slice(0, 30)
        : [],
      toolsEnabled: a.toolsEnabled && typeof a.toolsEnabled === "object" && !Array.isArray(a.toolsEnabled)
        ? Object.fromEntries(Object.entries(a.toolsEnabled).map(([k, v]) => [k, Boolean(v)]))
        : null,
      sessions: (Array.isArray(a.sessions) ? a.sessions : [])
        .filter((x) => x && typeof x.id === "string" && Array.isArray(x.messages))
        .slice(0, 20)
        .map((x) => ({
          id: str(x.id, 40),
          title: str(x.title, 60) || "历史对话",
          time: Number.isFinite(x.time) ? x.time : Date.now(),
          contextSummary: str(x.contextSummary, 12000),
          messages: x.messages
            .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
            .slice(-200)
            .map((m) => ({
              id: str(m.id, 40),
              role: m.role,
              content: str(m.content, 12000),
              time: Number.isFinite(m.time) ? m.time : Date.now(),
              ...(typeof m.image === "string" && m.image.startsWith("data:image/") && m.image.length < 450000 ? { image: m.image } : {}),
              ...(m.quote && typeof m.quote === "object" && typeof m.quote.content === "string"
                ? { quote: { id: str(m.quote.id, 40), role: ["user", "assistant"].includes(m.quote.role) ? m.quote.role : "user", content: str(m.quote.content, 240) } }
                : {}),
              ...(typeof m.thought === "string" && m.thought ? { thought: str(m.thought, 8000) } : {}),
              ...(Array.isArray(m.toolCalls)
                ? { toolCalls: m.toolCalls.filter((t) => t && typeof t.name === "string").slice(0, 12).map((t) => ({ name: str(t.name, 40), detail: str(t.detail, 400), ok: t.ok !== false })) }
                : {}),
              ...(typeof m.tokens === "number" && Number.isFinite(m.tokens) ? { tokens: m.tokens } : {}),
              ...(typeof m.model === "string" && m.model ? { model: str(m.model, 150) } : {}),
            })),
        })),
      look: safeLook(a.look, "male"),
      messages: (Array.isArray(a.messages) ? a.messages : [])
        .filter(
          (m) =>
            m &&
            ["user", "assistant"].includes(m.role) &&
            typeof m.content === "string",
        )
        .slice(-200)
        .map((m) => {
          const item = { role: m.role, content: str(m.content, 12000) };
          if (typeof m.id === "string" && m.id) item.id = str(m.id, 40);
          if (typeof m.time === "number" && Number.isFinite(m.time)) item.time = m.time;
          if (m.quote && typeof m.quote === "object" && typeof m.quote.content === "string") {
            item.quote = {
              id: str(m.quote.id, 40),
              role: ["user", "assistant"].includes(m.quote.role) ? m.quote.role : "user",
              content: str(m.quote.content, 240),
            };
          }
          if (typeof m.image === "string" && m.image.startsWith("data:image/") && m.image.length < 450000) {
            item.image = m.image;
          }
          if (typeof m.thought === "string" && m.thought) item.thought = str(m.thought, 8000);
          if (Array.isArray(m.toolCalls) && m.toolCalls.length) {
            item.toolCalls = m.toolCalls
              .filter((t) => t && typeof t.name === "string")
              .slice(0, 12)
              .map((t) => ({
                name: str(t.name, 40),
                detail: str(t.detail, 400),
                ok: t.ok !== false,
              }));
          }
          if (typeof m.tokens === "number" && Number.isFinite(m.tokens)) item.tokens = m.tokens;
          if (typeof m.model === "string" && m.model) item.model = str(m.model, 150);
          return item;
        }),
    };
  });
  const rawAvatar =
    typeof raw.human.avatar === "string" &&
    raw.human.avatar.startsWith("data:image/") &&
    raw.human.avatar.length < 300000
      ? raw.human.avatar
      : "";
  const rawId =
    typeof raw.human.id === "string" && /^\d{1,6}$/.test(raw.human.id)
      ? raw.human.id.padStart(6, "0")
      : "000000";
  s.human = {
    name: str(raw.human.name, 32),
    id: rawId,
    avatar: rawAvatar,
    look: safeLook(raw.human.look),
  };
  s.active = seen.has(raw.active) ? raw.active : s.assistants[0].id;
  s.townBotId = seen.has(raw.townBotId) ? raw.townBotId : s.active;
  s.step = Math.trunc(clamp(raw.step, 0, 6));
  s.done = raw.done === true;
  s.api = { url: str(raw.api?.url, 1024), model: str(raw.api?.model, 150) };
  s.imageApi = {
    url: str(raw.imageApi?.url, 1024),
    model: str(raw.imageApi?.model, 150),
  };
  s.voiceApi = {
    url: str(raw.voiceApi?.url, 1024),
    model: str(raw.voiceApi?.model, 150),
    voice: str(raw.voiceApi?.voice, 64) || "alloy",
  };
  for (const k of Object.keys(FIELDS)) s.memory[k] = str(raw.memory?.[k]);
  s.worldbook = str(raw.worldbook);
  s.regex = str(raw.regex);
  s.theme = Object.hasOwn(THEMES, raw.theme) ? raw.theme : "honey";
  s.phoneTheme = Object.hasOwn(PHONE_THEMES, raw.phoneTheme) ? raw.phoneTheme : "lavender";
  s.phoneCustomColor = isHex(raw.phoneCustomColor) ? raw.phoneCustomColor : "";
  s.phoneMaterial = Object.hasOwn(PHONE_MATERIALS, raw.phoneMaterial) ? raw.phoneMaterial : "frosted";
  const pp = obj(raw.phonePrefs);
  s.phonePrefs = {
    multiBubble: pp.multiBubble !== false,
    showThought: pp.showThought !== false,
    showTokens: pp.showTokens === true,
    showTimestamp: pp.showTimestamp !== false,
    showBotAvatar: pp.showBotAvatar !== false,
    showUserAvatar: pp.showUserAvatar !== false,
    showSenderName: pp.showSenderName !== false,
  };
  const md = obj(raw.mood);
  s.mood = {
    title: str(md.title, 12),
    detail: str(md.detail, 200),
    version: Math.trunc(clamp(md.version, 0, 999999, 0)),
    seenByBotIds: Array.isArray(md.seenByBotIds)
      ? md.seenByBotIds.filter((x) => typeof x === "string").slice(0, 16)
      : [],
  };
  s.contacts = (Array.isArray(raw.contacts) ? raw.contacts : [])
    .filter((c) => c && typeof c.id === "string" && typeof c.name === "string")
    .slice(0, 60)
    .map((c) => ({
      id: str(c.id, 32),
      kind: c.kind === "bot" ? "bot" : "player",
      name: str(c.name, 32),
      note: str(c.note, 200),
      messages: (Array.isArray(c.messages) ? c.messages : [])
        .filter((m) => m && typeof m.content === "string")
        .slice(-100)
        .map((m) => ({
          id: str(m.id, 40),
          from: m.from === "me" ? "me" : "them",
          content: str(m.content, 2000),
          time: Number.isFinite(m.time) ? m.time : Date.now(),
          status: str(m.status, 16) || "queued",
        })),
    }));
  s.moments = (Array.isArray(raw.moments) ? raw.moments : [])
    .filter((m) => m && typeof m.id === "string" && typeof m.content === "string")
    .slice(0, 80)
    .map((m) => ({
      id: str(m.id, 40),
      authorId: str(m.authorId, 32),
      authorName: str(m.authorName, 32),
      authorKind: ["me", "bot", "friend"].includes(m.authorKind) ? m.authorKind : "bot",
      content: str(m.content, 1000),
      image: typeof m.image === "string" && m.image.startsWith("data:image/") && m.image.length < 450000 ? m.image : "",
      lookPrompt: str(m.lookPrompt, 600),
      likes: Array.isArray(m.likes) ? m.likes.filter((x) => typeof x === "string").slice(0, 40) : [],
      time: Number.isFinite(m.time) ? m.time : Date.now(),
    }));
  s.album = (Array.isArray(raw.album) ? raw.album : [])
    .filter(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.url === "string" &&
        (p.url.startsWith("data:image/") || p.url.startsWith("https://") || p.url.startsWith("http://")) &&
        p.url.length < 450000,
    )
    .slice(0, 60)
    .map((p) => ({
      id: str(p.id, 40),
      url: p.url,
      prompt: str(p.prompt, 800),
      source: p.source === "moment" ? "moment" : "chat",
      botId: str(p.botId, 16),
      botName: str(p.botName, 32),
      time: Number.isFinite(p.time) ? p.time : Date.now(),
    }));
  s.momentImageChance = clamp(raw.momentImageChance, 0, 1, 0.35);
  s.recordChance = clamp(raw.recordChance, 0, 1, 0.2);
  const te = obj(raw.toolsEnabled);
  s.toolsEnabled = {
    imageGen: te.imageGen !== false,
    browser: te.browser !== false,
    timeTemp: te.timeTemp !== false,
    call: te.call !== false,
    clipboard: te.clipboard === true,
    tts: te.tts !== false,
    calculator: te.calculator !== false,
    screenTime: te.screenTime === true,
    location: te.location === true,
    diary: te.diary !== false,
    moments: te.moments !== false,
    memo: te.memo !== false,
    anniversary: te.anniversary !== false,
    listenTogether: te.listenTogether !== false,
    forum: te.forum !== false,
    mail: te.mail !== false,
    appControl: te.appControl === true,
    recorder: te.recorder !== false,
  };
  s.providers = (Array.isArray(raw.providers) ? raw.providers : [])
    .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
    .slice(0, 20)
    .map((p) => ({
      id: str(p.id, 40),
      name: str(p.name, 40),
      url: str(p.url, 1024),
      models: Array.isArray(p.models) ? p.models.filter((m) => typeof m === "string").slice(0, 100) : [],
      active: p.active === true,
    }));
  const dm = obj(raw.defaultModels);
  s.defaultModels = {
    chat: str(dm.chat, 150),
    image: str(dm.image, 150),
    tts: str(dm.tts, 150),
    search: str(dm.search, 150),
    notify: str(dm.notify, 150),
    summary: str(dm.summary, 150),
  };
  const ns = obj(raw.notifySettings);
  const nt = obj(ns.tiers);
  s.notifySettings = {
    asked: ns.asked === true,
    enabled: ns.enabled === true,
    tiers: {
      20: nt[20] !== false,
      40: nt[40] !== false,
      60: nt[60] !== false,
      120: nt[120] !== false,
    },
  };
  s.forumPosts = (Array.isArray(raw.forumPosts) ? raw.forumPosts : [])
    .filter((p) => p && typeof p.id === "string" && typeof p.content === "string")
    .slice(0, 120)
    .map((p) => ({
      id: str(p.id, 40),
      authorId: str(p.authorId, 32),
      authorName: str(p.authorName, 32),
      authorKind: ["me", "bot", "neighbor"].includes(p.authorKind) ? p.authorKind : "me",
      title: str(p.title, 80),
      content: str(p.content, 4000),
      time: Number.isFinite(p.time) ? p.time : Date.now(),
      replies: (Array.isArray(p.replies) ? p.replies : [])
        .filter((r) => r && typeof r.content === "string")
        .slice(0, 60)
        .map((r) => ({
          id: str(r.id, 40),
          authorId: str(r.authorId, 32),
          authorName: str(r.authorName, 32),
          authorKind: ["me", "bot", "neighbor"].includes(r.authorKind) ? r.authorKind : "me",
          content: str(r.content, 2000),
          time: Number.isFinite(r.time) ? r.time : Date.now(),
          status: str(r.status, 16) || "done",
        })),
    }));
  s.memos = (Array.isArray(raw.memos) ? raw.memos : [])
    .filter((m) => m && typeof m.id === "string" && typeof m.content === "string")
    .slice(0, 120)
    .map((m) => ({
      id: str(m.id, 40),
      botId: str(m.botId, 32),
      authorKind: m.authorKind === "bot" ? "bot" : "me",
      authorName: str(m.authorName, 32),
      content: str(m.content, 4000),
      time: Number.isFinite(m.time) ? m.time : Date.now(),
    }));
  s.diaries = (Array.isArray(raw.diaries) ? raw.diaries : [])
    .filter((d) => d && typeof d.id === "string" && typeof d.content === "string")
    .slice(0, 120)
    .map((d) => ({
      id: str(d.id, 40),
      botId: str(d.botId, 32),
      authorKind: d.authorKind === "bot" ? "bot" : "me",
      authorName: str(d.authorName, 32),
      title: str(d.title, 80),
      content: str(d.content, 6000),
      time: Number.isFinite(d.time) ? d.time : Date.now(),
    }));
  s.memories = (Array.isArray(raw.memories) ? raw.memories : [])
    .filter((m) => m && typeof m.id === "string" && typeof m.content === "string")
    .slice(0, 500)
    .map((m) => ({
      id: str(m.id, 40),
      botId: str(m.botId, 32),
      title: str(m.title, 80),
      tag: str(m.tag, 20),
      group: str(m.group, 20),
      content: str(m.content, 10000),
      time: Number.isFinite(m.time) ? m.time : Date.now(),
    }));
  s.worldBooks = (Array.isArray(raw.worldBooks) ? raw.worldBooks : [])
    .filter((w) => w && typeof w.id === "string" && typeof w.name === "string")
    .slice(0, 50)
    .map((w) => ({
      id: str(w.id, 40),
      name: str(w.name, 60),
      description: str(w.description, 200),
      enabled: w.enabled === true,
      entries: (Array.isArray(w.entries) ? w.entries : [])
        .filter((e) => e && typeof e.content === "string")
        .slice(0, 200)
        .map((e) => ({
          id: str(e.id, 40),
          keywords: str(e.keywords, 200),
          content: str(e.content, 4000),
        })),
    }));
  s.mcpServers = (Array.isArray(raw.mcpServers) ? raw.mcpServers : [])
    .filter((m) => m && typeof m.id === "string" && typeof m.name === "string")
    .slice(0, 30)
    .map((m) => ({
      id: str(m.id, 40),
      name: str(m.name, 40),
      url: str(m.url, 1024),
      enabled: m.enabled !== false,
    }));
  s.recordings = (Array.isArray(raw.recordings) ? raw.recordings : [])
    .filter((r) => r && typeof r.id === "string" && typeof r.text === "string")
    .slice(0, 60)
    .map((r) => ({
      id: str(r.id, 40),
      botId: str(r.botId, 16),
      botName: str(r.botName, 32),
      text: str(r.text, 2000),
      audioUrl:
        typeof r.audioUrl === "string" && r.audioUrl.startsWith("data:audio/") && r.audioUrl.length < 2000000
          ? r.audioUrl
          : "",
      favorite: r.favorite === true,
      time: Number.isFinite(r.time) ? r.time : Date.now(),
    }));
  s.anniversaries = (Array.isArray(raw.anniversaries) ? raw.anniversaries : [])
    .filter((x) => x && typeof x.id === "string" && typeof x.title === "string" && typeof x.date === "string")
    .slice(0, 80)
    .map((x) => ({
      id: str(x.id, 40),
      title: str(x.title, 60),
      date: str(x.date, 20),
      note: str(x.note, 500),
      authorKind: x.authorKind === "bot" ? "bot" : "me",
      authorName: str(x.authorName, 32),
      time: Number.isFinite(x.time) ? x.time : Date.now(),
    }));
  s.mails = (Array.isArray(raw.mails) ? raw.mails : [])
    .filter((m) => m && typeof m.id === "string" && typeof m.content === "string")
    .slice(0, 120)
    .map((m) => ({
      id: str(m.id, 40),
      category: ["system", "bot", "neighbor"].includes(m.category) ? m.category : "bot",
      fromId: str(m.fromId, 32),
      fromName: str(m.fromName, 32) || "小镇来信",
      toId: str(m.toId, 32),
      toName: str(m.toName, 32),
      subject: str(m.subject, 80) || "无主题",
      content: str(m.content, 6000),
      time: Number.isFinite(m.time) ? m.time : Date.now(),
      read: m.read === true,
      replies: (Array.isArray(m.replies) ? m.replies : [])
        .filter((r) => r && typeof r.content === "string")
        .slice(0, 40)
        .map((r) => ({
          id: str(r.id, 40),
          fromKind: ["me", "bot", "admin", "neighbor"].includes(r.fromKind) ? r.fromKind : "me",
          fromName: str(r.fromName, 32),
          content: str(r.content, 3000),
          time: Number.isFinite(r.time) ? r.time : Date.now(),
        })),
    }));
  s.wishes = (Array.isArray(raw.wishes) ? raw.wishes : [])
    .filter((w) => w && typeof w.id === "string" && typeof w.content === "string")
    .slice(0, 120)
    .map((w) => ({
      id: str(w.id, 40),
      authorId: str(w.authorId, 16) || "000001",
      authorName: str(w.authorName, 32) || "小镇居民",
      category: ["功能", "外观", "Bug", "其他"].includes(w.category) ? w.category : "功能",
      title: str(w.title, 80),
      content: str(w.content, 4000),
      time: Number.isFinite(w.time) ? w.time : Date.now(),
      status: w.status === "replied" ? "replied" : "pending",
      reply:
        w.reply && typeof w.reply.content === "string"
          ? {
              content: str(w.reply.content, 3000),
              time: Number.isFinite(w.reply.time) ? w.reply.time : Date.now(),
            }
          : null,
    }));
  s.callLogs = (Array.isArray(raw.callLogs) ? raw.callLogs : [])
    .filter((c) => c && typeof c.id === "string")
    .slice(0, 60)
    .map((c) => ({
      id: str(c.id, 40),
      botId: str(c.botId, 16),
      botName: str(c.botName, 32) || "小机",
      direction: c.direction === "incoming" ? "incoming" : "outgoing",
      durationSec: Math.trunc(clamp(c.durationSec, 0, 86400, 0)),
      time: Number.isFinite(c.time) ? c.time : Date.now(),
      transcript: (Array.isArray(c.transcript) ? c.transcript : [])
        .filter((t) => t && typeof t.text === "string")
        .slice(-60)
        .map((t) => ({
          role: t.role === "user" ? "user" : "assistant",
          text: str(t.text, 1200),
          time: Number.isFinite(t.time) ? t.time : Date.now(),
        })),
    }));
  s.awayMinutes = [0, 20, 40, 60, 120].includes(raw.awayMinutes) ? raw.awayMinutes : 60;
  s.playlist = (Array.isArray(raw.playlist) ? raw.playlist : [])
    .filter((t) => t && typeof t.id === "string" && typeof t.src === "string" && t.type !== "local")
    .slice(0, 60)
    .map((t) => ({
      id: str(t.id, 40),
      title: str(t.title, 80) || "未命名曲目",
      artist: str(t.artist, 40) || "自定义",
      src: str(t.src, 2000),
      type: t.type === "preset" ? "preset" : "link",
    }));
  s.coins = Math.trunc(clamp(raw.coins, 0, 999999, 50));
  s.owned = GOODS.filter(
    (g) => Array.isArray(raw.owned) && raw.owned.includes(g.id),
  ).map((g) => g.id);
  const validHairKeys = new Set(HAIR_ITEMS.all.map((h) => h.key).filter(Boolean));
  s.ownedHair = Array.isArray(raw.ownedHair)
    ? [...new Set(raw.ownedHair.filter((k) => validHairKeys.has(k)))]
    : [];
  const validEyeKeys = new Set(EYE_ITEMS.all.filter((e) => e.price > 0).map((e) => e.key).filter(Boolean));
  s.ownedEyes = Array.isArray(raw.ownedEyes)
    ? [...new Set(raw.ownedEyes.filter((k) => validEyeKeys.has(k)))]
    : [];
  const validSetKeys = new Set(SET_ITEMS.all.filter((x) => x.price > 0).map((x) => x.key).filter(Boolean));
  s.ownedSets = Array.isArray(raw.ownedSets)
    ? [...new Set(raw.ownedSets.filter((k) => validSetKeys.has(k)))]
    : [];
  const validHouseIds = HOUSE_STYLES.map((h) => h.id);
  s.houseStyle = validHouseIds.includes(raw.houseStyle) ? raw.houseStyle : "house_1";
  s.unlockedHouses = Array.isArray(raw.unlockedHouses)
    ? [...new Set(raw.unlockedHouses.filter((id) => validHouseIds.includes(id)))]
    : [s.houseStyle];
  if (!s.unlockedHouses.includes(s.houseStyle)) s.unlockedHouses.push(s.houseStyle);
  const hp = obj(raw.housePos);
  s.housePos = {
    x: clamp(hp.x, 15, 85, 50),
    y: clamp(hp.y, 18, 82, 44),
  };
  s.showNames = raw.showNames !== false;
  for (const area of ["inside", "outside"])
    for (const id of ["diary", ...s.owned, ...GOODS.filter((g) => g.price === 0).map((g) => g.id)]) {
      const p = obj(raw.layout?.[area]?.[id]);
      if (typeof p.x === "number" && typeof p.y === "number")
        s.layout[area][id] = {
          x: clamp(p.x, 5, 95, 50),
          y: clamp(p.y, 12, 90, 60),
        };
    }
  s.ledger = (Array.isArray(raw.ledger) ? raw.ledger : [])
    .filter(
      (x) =>
        x &&
        typeof x.text === "string" &&
        Number.isFinite(x.delta) &&
        Number.isFinite(x.time),
    )
    .slice(0, 40)
    .map((x) => ({
      text: str(x.text, 150),
      delta: clamp(x.delta, -10000, 10000),
      time: x.time,
    }));
  s.autoWork = raw.autoWork === true;
  s.lastJob = clamp(raw.lastJob, 0, Date.now());
  s.doorLocked = raw.doorLocked === true;
  s.diaryEnabled = raw.diaryEnabled === true;
  s.diaryPin = /^\d{4}$/.test(raw.diaryPin) ? raw.diaryPin : "";
  return s;
}
export function exportSave(s) {
  const { api, ...rest } = s;
  return JSON.stringify(
    { ...rest, api: { url: api.url, model: api.model } },
    null,
    2,
  );
}
export const jobReady = (s, time = Date.now()) =>
  !s.lastJob || time - s.lastJob >= COOLDOWN;
export function work(s, time = Date.now(), number = Math.random()) {
  if (!jobReady(s, time)) return s;
  const text =
    JOBS[Math.min(JOBS.length - 1, Math.floor(number * JOBS.length))];
  return {
    ...s,
    lastJob: time,
    coins: s.coins + 30,
    ledger: [{ text, delta: 30, time }, ...s.ledger].slice(0, 40),
  };
}
export function buy(s, id, time = Date.now()) {
  const g = GOODS.find((o) => o.id === id);
  if (!g || s.owned.includes(id) || s.coins < g.price) return s;
  return {
    ...s,
    coins: s.coins - g.price,
    owned: [...s.owned, id],
    ledger: [
      { text: `购入${g.name}`, delta: -g.price, time },
      ...s.ledger,
    ].slice(0, 40),
  };
}
export function unlockHair(s, key, time = Date.now()) {
  const item = HAIR_ITEMS.all.find((h) => h.key === key);
  if (!item || !item.price) return s;
  const owned = Array.isArray(s.ownedHair) ? s.ownedHair : [];
  if (owned.includes(key) || s.coins < item.price) return s;
  return {
    ...s,
    coins: s.coins - item.price,
    ownedHair: [...owned, key],
    ledger: [
      { text: `解锁发型 · ${item.name}`, delta: -item.price, time },
      ...s.ledger,
    ].slice(0, 40),
  };
}
export function unlockEye(s, key, time = Date.now()) {
  const item = EYE_ITEMS.all.find((e) => e.key === key);
  if (!item || !item.price) return s;
  const owned = Array.isArray(s.ownedEyes) ? s.ownedEyes : [];
  if (owned.includes(key) || s.coins < item.price) return s;
  return {
    ...s,
    coins: s.coins - item.price,
    ownedEyes: [...owned, key],
    ledger: [
      { text: `解锁表情 · ${item.name}`, delta: -item.price, time },
      ...s.ledger,
    ].slice(0, 40),
  };
}
export function unlockSet(s, key, time = Date.now()) {
  const item = SET_ITEMS.all.find((x) => x.key === key);
  if (!item || !item.price) return s;
  const owned = Array.isArray(s.ownedSets) ? s.ownedSets : [];
  if (owned.includes(key) || s.coins < item.price) return s;
  return {
    ...s,
    coins: s.coins - item.price,
    ownedSets: [...owned, key],
    ledger: [
      { text: `解锁套装 · ${item.name}`, delta: -item.price, time },
      ...s.ledger,
    ].slice(0, 40),
  };
}
export function unlockHouse(s, houseId, time = Date.now()) {
  const h = HOUSE_STYLES.find((o) => o.id === houseId);
  if (!h) return s;
  const unlocked = Array.isArray(s.unlockedHouses) ? s.unlockedHouses : [s.houseStyle || "house_1"];
  if (unlocked.includes(houseId)) return { ...s, houseStyle: houseId };
  if (s.coins < h.price) return s;
  return {
    ...s,
    coins: s.coins - h.price,
    houseStyle: houseId,
    unlockedHouses: [...unlocked, houseId],
    ledger: [
      { text: `解锁小屋 · ${h.name}`, delta: -h.price, time },
      ...s.ledger,
    ].slice(0, 40),
  };
}
const aliases = {
  persona:
    /^(人设(?:卡|定)?|角色卡|角色设定|人物设定|系统提示词|persona|personas|character|characters|charactercard|systemprompt|assistantprompt)$/,
  memory: /^(长期记忆|记忆(?:库|条目)?|memory|memories|longtermmemory)$/,
  summary:
    /^(聊天摘要|对话摘要|会话摘要|摘要|summary|summaries|chatsummary|conversationsummary)$/,
};
const category = (k) =>
  Object.keys(aliases).find((t) =>
    aliases[t].test(k.toLowerCase().replace(/[\s_：:-]/g, "")),
  );
const asText = (v) => (typeof v === "string" ? v : JSON.stringify(v, null, 2));
export function splitMemory(text, filename = "") {
  const result = { persona: "", memory: "", summary: "" };
  const add = (k, t) => {
    if (t != null && asText(t).trim())
      result[k] = [result[k], asText(t).trim()]
        .filter(Boolean)
        .join("\n\n")
        .slice(0, 50000);
  };
  if (/\.json$/i.test(filename) || /^\s*[[{]/.test(text)) {
    try {
      const visit = (v, level = 0) => {
        if (!v || typeof v !== "object" || level > 5) return;
        for (const [k, val] of Object.entries(v).slice(0, 300)) {
          const t = category(k);
          if (t) add(t, val);
          else visit(val, level + 1);
        }
      };
      visit(JSON.parse(text));
    } catch {
      if (/\.json$/i.test(filename)) throw new Error("JSON 格式有误");
    }
    if (Object.values(result).some(Boolean))
      return { result, recognized: true };
    if (!/\.json$/i.test(filename)) add("summary", text);
    return { result, recognized: false };
  }
  let heading = null,
    buffer = [],
    recognized = false;
  for (const line of text.split(/\r?\n/)) {
    const label = line.replace(/^\s{0,3}#{1,6}\s+/, "").trim();
    const hit = category(label);
    if (hit) {
      add(heading || "summary", buffer.join("\n"));
      heading = hit;
      buffer = [];
      recognized = true;
    } else buffer.push(line);
  }
  add(heading || "summary", buffer.join("\n"));
  return { result, recognized };
}
export function chatEndpoint(input) {
  const url = new URL(input.trim());
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      "请输入 HTTPS API 地址（本机允许 HTTP），不要在地址里放密钥或参数",
    );
  const path = url.pathname.replace(/\/+$/, "");
  url.pathname = path.endsWith("/chat/completions")
    ? path
    : path === ""
      ? "/v1/chat/completions"
      : `${path}/chat/completions`;
  return url.toString();
}
export function modelsEndpoint(input) {
  const url = new URL(chatEndpoint(input));
  url.pathname = url.pathname.replace(/\/chat\/completions$/, "/models");
  return url.toString();
}
export function imagesEndpoint(input) {
  const url = new URL(chatEndpoint(input));
  url.pathname = url.pathname.replace(/\/chat\/completions$/, "/images/generations");
  return url.toString();
}
export function speechEndpoint(input) {
  const url = new URL(chatEndpoint(input));
  url.pathname = url.pathname.replace(/\/chat\/completions$/, "/audio/speech");
  return url.toString();
}
export async function synthesizeSpeech(voiceApi, fallbackApi, key, text) {
  const rawUrl = (voiceApi?.url || fallbackApi?.url || "").trim();
  const model = (voiceApi?.model || "tts-1").trim();
  const voice = (voiceApi?.voice || "alloy").trim();
  if (!rawUrl) throw new Error("请先配置语音 API 地址");
  if (!key?.trim()) throw new Error("请先填写 API Key");
  const cleanText = String(text || "").trim().slice(0, 800);
  if (!cleanText) throw new Error("没有可朗读的内容");
  const res = await fetch(speechEndpoint(rawUrl), {
    method: "POST",
    redirect: "error",
    credentials: "omit",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key.trim()}`,
    },
    body: JSON.stringify({ model, input: cleanText, voice }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`语音接口返回 HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const mime = res.headers.get("content-type")?.split(";")[0] || "audio/mpeg";
  return `data:${mime};base64,${btoa(bin)}`;
}
export async function generateImage(imageApi, fallbackApi, key, prompt) {
  const rawUrl = (imageApi?.url || fallbackApi?.url || "").trim();
  const model = (imageApi?.model || "gpt-image-1").trim();
  if (!rawUrl) throw new Error("请先配置生图 API 地址（或先配置聊天接口）");
  if (!key?.trim()) throw new Error("请先填写 API Key");
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) throw new Error("请填写生图描述");
  let res;
  try {
    res = await fetch(imagesEndpoint(rawUrl), {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key.trim()}`,
      },
      body: JSON.stringify({
        model,
        prompt: cleanPrompt,
        n: 1,
        size: "1024x1024",
        response_format: "b64_json",
      }),
      signal: AbortSignal.timeout(90000),
    });
  } catch (e) {
    if (e instanceof TypeError && /URL/i.test(e.message))
      throw new Error("生图 API 地址无效");
    if (e.message.startsWith("请输入")) throw e;
    throw new Error("生图连接失败：检查地址、网络和 API 跨域设置");
  }
  if (!res.ok) throw new Error(`生图接口返回 HTTP ${res.status}`);
  const data = await res.json();
  const first = data?.data?.[0];
  if (typeof first?.b64_json === "string" && first.b64_json.trim()) {
    return `data:image/png;base64,${first.b64_json.trim()}`;
  }
  if (typeof first?.url === "string" && /^https?:\/\//i.test(first.url.trim())) {
    return first.url.trim();
  }
  throw new Error("生图接口没有返回图片");
}
export async function fetchModels(apiUrl, key) {
  if (!apiUrl.trim()) throw new Error("请先填写 API 地址");
  if (!key.trim()) throw new Error("请先填写 API Key");
  let res;
  try {
    res = await fetch(modelsEndpoint(apiUrl), {
      method: "GET",
      redirect: "error",
      credentials: "omit",
      headers: {
        Authorization: `Bearer ${key.trim()}`,
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    if (e instanceof TypeError && /URL/i.test(e.message))
      throw new Error("API 地址无效");
    if (e.message.startsWith("请输入")) throw e;
    throw new Error("读取失败：检查地址、网络和 API 的跨域设置");
  }
  if (!res.ok) throw new Error(`接口返回 HTTP ${res.status}`);
  const data = await res.json();
  const list = Array.isArray(data?.data)
    ? data.data.map((m) => (typeof m?.id === "string" ? m.id.trim() : "")).filter(Boolean)
    : Array.isArray(data?.models)
      ? data.models.map((m) => (typeof m === "string" ? m.trim() : m?.id?.trim() || "")).filter(Boolean)
      : [];
  if (!list.length) throw new Error("未读取到可用模型");
  return [...new Set(list)].sort();
}
export function describeLook(look, label = "角色") {
  if (!look?.parts) return `${label}（默认外观）`;
  const lib = Object.hasOwn(LIB, look.library) ? look.library : "female";
  const items = [];
  for (const [k, partName] of Object.entries(PARTS)) {
    const p = look.parts[k];
    const names = LIB[lib]?.[k] || [];
    const styleName = names[p?.id] || "基础款";
    if (k === "hair" || (p?.id ?? 0) > 0) {
      items.push(`${partName}:${styleName}(${p?.color || "#655157"})`);
    }
  }
  return `${label}[${lib === "male" ? "男" : lib === "all" ? "全" : "女"}模]: ${items.join("、") || "默认素体"}`;
}
export function restoreConversationWindow(assistant, target, time = Date.now()) {
  if (!assistant || !target || !Array.isArray(target.messages)) {
    throw new Error("历史窗口数据不完整");
  }
  const currentMessages = Array.isArray(assistant.messages) ? assistant.messages : [];
  const hasCurrent = currentMessages.length > 0 || Boolean(assistant.contextSummary);
  const firstUser = currentMessages.find((m) => m.role === "user")?.content || "当前对话";
  const currentSnapshot = hasCurrent
    ? {
        id: `win_${time.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        title: String(firstUser).slice(0, 18),
        time,
        contextSummary: assistant.contextSummary || "",
        messages: currentMessages.slice(-200),
      }
    : null;
  const sessions = [
    ...(currentSnapshot ? [currentSnapshot] : []),
    ...(assistant.sessions || []).filter((x) => x.id !== target.id),
  ].slice(0, 20);
  return {
    sessions,
    messages: target.messages.slice(-200),
    contextSummary: target.contextSummary || "",
  };
}

export async function complete(api, key, messages, opts = {}) {
  const model = (opts.model || api.model || "").trim();
  if (!key.trim() || !model)
    throw new Error("请先在设置里填模型和本次会话的 Key");
  const body = { model, messages };
  if (opts.reasoningEffort && opts.reasoningEffort !== "default") {
    body.reasoning_effort = opts.reasoningEffort;
  }
  const wantStream = typeof opts.onChunk === "function";
  if (wantStream) {
    body.stream = true;
  }
  let res;
  try {
    res = await fetch(chatEndpoint(api.url), {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key.trim()}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(wantStream ? 120000 : 60000),
    });
  } catch (e) {
    if (e instanceof TypeError && /URL/i.test(e.message))
      throw new Error("API 地址无效");
    if (e.message.startsWith("请输入")) throw e;
    throw new Error("连接失败：检查地址、网络和 API 的跨域设置");
  }
  if (!res.ok) throw new Error(`API 返回 HTTP ${res.status}`);
  const ctype = (res.headers.get("content-type") || "").toLowerCase();
  if (wantStream && ctype.includes("text/event-stream") && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buf = "";
    let content = "";
    let thought = "";
    let tokens = null;
    const consumeFrame = (frame) => {
      const payload = frame
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n")
        .trim();
      if (!payload || payload === "[DONE]") return;
      try {
        const json = JSON.parse(payload);
        if (typeof json.usage?.total_tokens === "number") tokens = json.usage.total_tokens;
        const delta = json.choices?.[0]?.delta || {};
        let changed = false;
        if (typeof delta.reasoning_content === "string" && delta.reasoning_content) {
          thought += delta.reasoning_content;
          changed = true;
        } else if (typeof delta.reasoning === "string" && delta.reasoning) {
          thought += delta.reasoning;
          changed = true;
        }
        if (typeof delta.content === "string" && delta.content) {
          content += delta.content;
          changed = true;
        }
        if (changed) opts.onChunk({ content, thought });
      } catch {
        // ignore malformed SSE event
      }
    };
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const frames = buf.split(/\r?\n\r?\n/);
      buf = frames.pop() || "";
      for (const frame of frames) consumeFrame(frame);
    }
    buf += decoder.decode();
    if (buf.trim()) consumeFrame(buf);
    if (!content.trim() && !thought.trim()) throw new Error("API 没有返回文字");
    if (opts.raw) return { content, thought, tokens, model };
    return content;
  }
  const data = await res.json();
  const msg = data.choices?.[0]?.message || {};
  const content = msg.content;
  if (typeof content !== "string" || !content.trim())
    throw new Error("API 没有返回文字");
  if (opts.raw) {
    const thought = typeof msg.reasoning_content === "string" ? msg.reasoning_content : "";
    if (wantStream && (content || thought)) opts.onChunk({ content, thought });
    return {
      content,
      thought,
      tokens: typeof data.usage?.total_tokens === "number" ? data.usage.total_tokens : null,
      model,
    };
  }
  return content;
}
