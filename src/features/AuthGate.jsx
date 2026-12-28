import React, { useState, useEffect } from "react";
import { SoftSparkle } from "../Avatar.jsx";
import { I } from "../art/Art.jsx";
import { importSave } from "../state.js";
import {
  signInWithPassword,
  sendEmailOtp,
  verifyEmailOtp,
  updateUserPassword,
  downloadCloudSave,
  claimTownIdentity,
  isHumanIdTaken,
  syncTownProfile,
} from "../supabase.js";

const ADMIN_EMAILS = new Set(["2015888673@qq.com", "1656841782@qq.com"]);

async function allocateUniqueHumanId(sess, existingId = "") {
  const userEmail = String(sess?.user?.email || "").trim().toLowerCase();
  if (ADMIN_EMAILS.has(userEmail)) return "000000";
  const cleanExisting = String(existingId || "").trim();
  if (/^\d{6}$/.test(cleanExisting) && cleanExisting !== "000000") {
    const taken = await isHumanIdTaken(sess, cleanExisting, sess?.user?.id || "");
    if (!taken) return cleanExisting;
  }
  for (let i = 0; i < 10; i++) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    const taken = await isHumanIdTaken(sess, candidate, sess?.user?.id || "");
    if (!taken) return candidate;
  }
  return String(Date.now() % 900000 + 100000);
}

// 进游戏前的统一淡紫卡片：登录（邮箱+密码） / 注册（邮箱+验证码+设置密码）
export function AuthGate({ ctx }) {
  const { setSession, setS, restore, tell } = ctx;
  const [mode, setMode] = useState("login"); // login | register
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  function validEmail(v) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());
  }

  async function afterLogin(sess, welcomeMsg) {
    setSession(sess);
    let identity = null;
    try {
      identity = await claimTownIdentity(sess);
    } catch {
      // 网络波动或尚未执行 SQL 时先不阻断登录
    }
    const userEmail = String(sess?.user?.email || "").trim();
    const isAdminEmail = ADMIN_EMAILS.has(userEmail.toLowerCase());
    let remoteSave = null;
    try {
      const row = await downloadCloudSave(sess);
      if (row?.save_data) remoteSave = importSave(row.save_data);
    } catch {
      // 云端暂无存档或网络波动时保留本地进度
    }
    const seedId = isAdminEmail
      ? "000000"
      : identity?.human_id && identity.human_id !== "000000"
        ? identity.human_id
        : remoteSave?.human?.id && remoteSave.human.id !== "000000"
          ? remoteSave.human.id
          : "";
    const finalHumanId = await allocateUniqueHumanId(sess, seedId);
    const applyIdentity = (saveObj) => {
      const next = { ...saveObj, human: { ...saveObj.human, id: finalHumanId } };
      if (Array.isArray(next.assistants) && next.assistants.length > 0) {
        next.assistants = next.assistants.map((bot, idx) =>
          idx === 0
            ? {
                ...bot,
                cottageId: identity?.cottage_id || bot.cottageId,
                botId: identity?.initial_bot_id || bot.botId,
              }
            : bot,
        );
      }
      return next;
    };
    const targetSave = remoteSave ? applyIdentity(remoteSave) : null;
    const firstBot = targetSave?.assistants?.[0] || {};
    try {
      await syncTownProfile(sess, {
        humanId: finalHumanId,
        email: userEmail,
        displayName: targetSave?.human?.name || "",
        cottageId: identity?.cottage_id || firstBot.cottageId || "",
        initialBotId: identity?.initial_bot_id || firstBot.botId || "",
      });
    } catch {
      // 实时同步失败不阻塞进入小镇
    }
    if (targetSave) {
      restore(targetSave);
      tell("欢迎回来，已同步云端小镇");
      return;
    }
    if (setS) {
      setS((prev) => applyIdentity(prev));
    }
    tell(welcomeMsg);
  }

  async function handleSendOtp() {
    const cleanEmail = email.trim();
    if (!validEmail(cleanEmail)) {
      tell("请输入正确的邮箱地址");
      return;
    }
    setBusy(true);
    try {
      await sendEmailOtp(cleanEmail);
      setOtpSent(true);
      setCooldown(60);
      tell("验证码已发送，请去邮箱查收");
    } catch (err) {
      tell(err.message || "验证码发送失败");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!validEmail(cleanEmail)) {
      tell("请输入正确的邮箱地址");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") {
        if (!password) {
          tell("请输入密码");
          return;
        }
        const sess = await signInWithPassword(cleanEmail, password);
        setPassword("");
        await afterLogin(sess, "登录成功，欢迎回家");
      } else {
        if (!otpSent) {
          tell("请先点击获取验证码");
          return;
        }
        if (!otp.trim()) {
          tell("请输入邮箱收到的验证码");
          return;
        }
        if (password.length < 6) {
          tell("请设置至少 6 位登录密码");
          return;
        }
        const sess = await verifyEmailOtp(cleanEmail, otp);
        await updateUserPassword(sess.access_token, password);
        setPassword("");
        setOtp("");
        setOtpSent(false);
        await afterLogin(sess, "注册成功，欢迎入住 Hearthglow");
      }
    } catch (err) {
      tell(err.message || "操作失败，请再试一次");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="onboarding fullStage authGate">
      <section className="identityScene authScene">
        <SoftSparkle className="bgSp bgSp1" />
        <SoftSparkle className="bgSp bgSp2" />
        <SoftSparkle className="bgSp bgSp3" />
        <SoftSparkle className="bgSp bgSp4" />

        <div className="idCardShell authCardShell">
          <div className="idCardBody authCardBody">
            <span className="laceCorner tl" aria-hidden="true" />
            <span className="laceCorner tr" aria-hidden="true" />
            <span className="laceCorner bl" aria-hidden="true" />
            <span className="laceCorner br" aria-hidden="true" />

            <div className="idCardHead">
              <div className="idHeadLeft">
                <span className="idBrand">Hearthglow</span>
                <span className="idSub">
                  {mode === "login"
                    ? "小镇通行证 · Sign In"
                    : "居民登记 · Register"}
                </span>
              </div>
              <span className="idStamp" aria-hidden="true">
                <I n="spark" size={12} />
                {mode === "login" ? "LOGIN" : "JOIN"}
              </span>
            </div>

            <div className="authTabs" role="tablist" aria-label="登录或注册">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "on" : ""}
                disabled={busy}
                onClick={() => {
                  setMode("login");
                  setOtpSent(false);
                }}
              >
                登录
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={mode === "register" ? "on" : ""}
                disabled={busy}
                onClick={() => setMode("register")}
              >
                注册
              </button>
            </div>

            <form className="authForm" onSubmit={handleSubmit}>
              <label className="idNameBox authField">
                <span className="idLabel">邮箱</span>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={busy}
                />
              </label>

              {mode === "register" && (
                <div className="authOtpRow">
                  <label className="idNameBox authField grow">
                    <span className="idLabel">验证码</span>
                    <input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="输入邮箱验证码"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      disabled={busy}
                    />
                  </label>
                  <button
                    type="button"
                    className="authOtpBtn"
                    disabled={busy || cooldown > 0}
                    onClick={handleSendOtp}
                  >
                    {cooldown > 0 ? `${cooldown}s` : otpSent ? "重发" : "获取"}
                  </button>
                </div>
              )}

              <label className="idNameBox authField">
                <span className="idLabel">
                  {mode === "login" ? "密码" : "设置密码"}
                </span>
                <input
                  type="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  placeholder={
                    mode === "login" ? "输入登录密码" : "至少 6 位密码"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                />
              </label>

              <div className="idMiniDecor" aria-hidden="true">
                <span>♡</span>
                <span className="dashLine" />
                <span>✿</span>
              </div>

              <button
                type="submit"
                className="pinkPrimary authSubmitBtn"
                disabled={busy}
              >
                <span>
                  {busy
                    ? "请稍候…"
                    : mode === "login"
                      ? "登录 · 进入小镇"
                      : "验证并注册"}
                </span>
                <I n="next" size={17} />
              </button>
            </form>

            <div className="idCardFoot">
              <span className="idSeal">
                {mode === "login"
                  ? "✦ 下次打开可直接用邮箱和密码登录"
                  : "✦ 每个邮箱仅限注册一次，注册后直达小镇"}
              </span>
              <span className="idTinyRibbon" aria-hidden="true">
                🎀
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
