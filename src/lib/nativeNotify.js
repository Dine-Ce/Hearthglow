// 原生本地通知桥接：直接走 Capacitor 运行时插件，零打包依赖
const AWAY_IDS = [2020, 2040, 2060, 2120];
const TIER_DEFAULT_COPY = {
  20: (name) => ({
    title: `${name} 想问问你去哪了`,
    body: "才离开二十分钟，我这边就已经开始留意门口了",
  }),
  40: (name) => ({
    title: `${name} 正在催你回小镇`,
    body: "四十分钟没见着人，忙完了记得先回我一句",
  }),
  60: (name) => ({
    title: `${name} 给你塞了封新信`,
    body: "离开满一小时了，我写了点东西放进信箱，回来记得看",
  }),
  120: (name) => ({
    title: `${name} 在等你回来`,
    body: "都两小时了，信箱里给你留了封长点的信，别再把我晾着了",
  }),
};

export function getLocalNotificationsPlugin() {
  try {
    return window?.Capacitor?.Plugins?.LocalNotifications || null;
  } catch {
    return null;
  }
}

export function hasNativeNotify() {
  return Boolean(getLocalNotificationsPlugin());
}

export async function requestNativeNotifyPermission() {
  const plugin = getLocalNotificationsPlugin();
  if (plugin?.requestPermissions) {
    try {
      const res = await plugin.requestPermissions();
      return res?.display === "granted";
    } catch {
      return false;
    }
  }
  if (typeof Notification !== "undefined" && Notification.requestPermission) {
    try {
      return (await Notification.requestPermission()) === "granted";
    } catch {
      return false;
    }
  }
  return true;
}

export async function cancelAwayNotifications() {
  const plugin = getLocalNotificationsPlugin();
  if (!plugin?.cancel) return false;
  try {
    await plugin.cancel({
      notifications: AWAY_IDS.map((id) => ({ id })),
    });
    return true;
  } catch {
    return false;
  }
}

export async function scheduleAwayNotifications({ tiers = {}, assistants = [], fallbackName = "小机" } = {}) {
  const plugin = getLocalNotificationsPlugin();
  if (!plugin?.schedule) return false;
  const enabledMins = [20, 40, 60, 120].filter((m) => tiers?.[m] !== false);
  if (!enabledMins.length) {
    await cancelAwayNotifications();
    return false;
  }
  const pool = Array.isArray(assistants) && assistants.length ? assistants : [{ name: fallbackName }];
  const now = Date.now();
  const notifications = enabledMins.map((mins) => {
    const chosen = pool[Math.floor(Math.random() * pool.length)] || { name: fallbackName };
    const name = chosen.name || fallbackName;
    const copy = (TIER_DEFAULT_COPY[mins] || TIER_DEFAULT_COPY[20])(name);
    return {
      id: 2000 + mins,
      title: copy.title,
      body: copy.body,
      schedule: { at: new Date(now + mins * 60 * 1000) },
      extra: { mins, hasMail: mins >= 60, botId: chosen.id || "" },
    };
  });
  try {
    await cancelAwayNotifications();
    await plugin.schedule({ notifications });
    return true;
  } catch {
    return false;
  }
}
