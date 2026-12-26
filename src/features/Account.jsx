import React, { useState } from "react";
import { I } from "../art/Art.jsx";
import { importSave } from "../state.js";
import {
  signUpWithEmail,
  signInWithPassword,
  sendEmailOtp,
  verifyEmailOtp,
  signOut,
  uploadCloudSave,
  downloadCloudSave,
  refreshSession,
} from "../supabase.js";

export function Account({ ctx }) {
  const { s, a, session, setSession, restore, tell } = ctx;
  const [mode, setMode] = useState("password"); // password | signup | otp
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncInfo, setSyncInfo] = useState("");

  const cottageId = a?.cottageId || "sweetie_00000000";

  async function withSessionRetry(fn) {
    try {
      return await fn(session);
    } catch (err) {
      if (session?.refresh_token && /401|jwt|expired|过期/i.test(String(err.message))) {
        const next = await refreshSession(session.refresh_token);
        setSession(next);
        return await fn(next);
      }
      throw err;
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      tell("请输入正确的邮箱地址");
      return;
    }
    setBusy(true);
    try {
      if (mode === "password") {
        if (!password) {
          tell("请输入密码");
          return;
        }
        const sess = await signInWithPassword(cleanEmail, password);
        setSession(sess);
        setPassword("");
        tell("登录成功");
      } else if (mode === "signup") {
        if (password.length < 6) {
          tell("密码至少 6 位");
          return;
        }
        const res = await signUpWithEmail(cleanEmail, password);
        if (res.session) {
          setSession(res.session);
          setPassword("");
          tell("注册并登录成功");
        } else {
          tell("注册邮件已发送，请去邮箱点确认链接或切到验证码登录");
          setMode("otp");
        }
      } else {
        if (!otpSent) {
          await sendEmailOtp(cleanEmail);
          setOtpSent(true);
          tell("验证码已发送到邮箱");
        } else {
          if (!otp.trim()) {
            tell("请输入邮箱收到的验证码");
            return;
          }
          const sess = await verifyEmailOtp(cleanEmail, otp);
          setSession(sess);
          setOtp("");
          setOtpSent(false);
          tell("验证登录成功");
        }
      }
    } catch (err) {
      tell(err.message || "操作失败");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload() {
    setBusy(true);
    try {
      const row = await withSessionRetry((sess) => uploadCloudSave(sess, s));
      const ts = row?.updated_at
        ? new Date(row.updated_at).toLocaleString("zh-CN")
        : "刚刚";
      setSyncInfo(`上次同步：${ts}`);
      tell("存档已上传到云端");
    } catch (err) {
      tell(err.message || "上传失败");
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload() {
    setBusy(true);
    try {
      const row = await withSessionRetry((sess) => downloadCloudSave(sess));
      if (!row?.save_data) {
        tell("云端还没有这个账号的存档，可以先点上传");
        return;
      }
      const restored = importSave(row.save_data);
      restore(restored);
      const ts = row.updated_at
        ? new Date(row.updated_at).toLocaleString("zh-CN")
        : "";
      setSyncInfo(ts ? `已从云端恢复：${ts}` : "已从云端恢复");
    } catch (err) {
      tell(err.message || "读取失败");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await signOut(session?.access_token);
      setSession(null);
      setSyncInfo("");
      tell("已退出登录");
    } finally {
      setBusy(false);
    }
  }

  if (session?.user) {
    return (
      <div className="stack">
        <div className="accountCard">
          <span className="eyebrow">已登录 · 云端账号</span>
          <b className="accountEmail">{session.user.email}</b>
          <small>小屋编号：{cottageId}</small>
          {syncInfo && <small>{syncInfo}</small>}
        </div>
        <div className="row">
          <button
            type="button"
            className="primary grow"
            disabled={busy}
            onClick={handleUpload}
          >
            <I n="save" size={16} />
            {busy ? "同步中…" : "上传云存档"}
          </button>
          <button
            type="button"
            className="soft grow"
            disabled={busy}
            onClick={handleDownload}
          >
            <I n="load" size={16} />
            从云端恢复
          </button>
        </div>
        <button type="button" disabled={busy} onClick={handleLogout}>
          退出登录
        </button>
        <small className="caption">
          云端存档不会上传 API Key；换手机后登录同一个邮箱即可恢复小屋和记忆
        </small>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="seg">
        <button
          type="button"
          className={mode === "password" ? "on" : ""}
          onClick={() => {
            setMode("password");
            setOtpSent(false);
          }}
        >
          密码登录
        </button>
        <button
          type="button"
          className={mode === "signup" ? "on" : ""}
          onClick={() => {
            setMode("signup");
            setOtpSent(false);
          }}
        >
          注册账号
        </button>
        <button
          type="button"
          className={mode === "otp" ? "on" : ""}
          onClick={() => setMode("otp")}
        >
          验证码
        </button>
      </div>
      <form className="stack" onSubmit={handleSubmit}>
        <label>
          邮箱
          <input
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
          />
        </label>
        {mode !== "otp" ? (
          <label>
            密码
            <input
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder={mode === "signup" ? "至少 6 位密码" : "输入密码"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
          </label>
        ) : (
          otpSent && (
            <label>
              邮箱验证码
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="输入收到的数字验证码"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                disabled={busy}
              />
            </label>
          )
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy
            ? "处理中…"
            : mode === "password"
              ? "登录"
              : mode === "signup"
                ? "注册"
                : otpSent
                  ? "验证并登录"
                  : "发送验证码"}
        </button>
        {mode === "otp" && otpSent && (
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await sendEmailOtp(email.trim());
                tell("已重新发送验证码");
              } catch (err) {
                tell(err.message || "发送失败");
              } finally {
                setBusy(false);
              }
            }}
          >
            重新发送验证码
          </button>
        )}
      </form>
      <small className="caption">
        登录后可将本地小屋、装扮和记忆同步到云端（不含 API Key）
      </small>
    </div>
  );
}
