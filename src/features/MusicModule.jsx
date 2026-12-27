import React, { useState, useRef, useEffect } from "react";
import { I } from "../art/Art.jsx";
import { makeId } from "../state.js";

// 内置预设的几首轻柔日系氛围小曲（免流量/离线白噪音兜底）
const DEFAULT_TRACKS = [
  {
    id: "track_cafe",
    title: "阳台午后的手碟与风铃",
    artist: "Hearthglow Ambient",
    src: "https://actions.google.com/sounds/v1/weather/wind_in_trees.ogg",
    type: "preset",
  },
  {
    id: "track_rain",
    title: "小镇窗边的温润细雨",
    artist: "Cozy Hearth",
    src: "https://actions.google.com/sounds/v1/weather/light_rain.ogg",
    type: "preset",
  },
];

export function MusicModule({ ctx }) {
  const { s, a, patch, tell } = ctx;
  const [playlist, setPlaylist] = useState(() => s.playlist || DEFAULT_TRACKS);
  const [currentId, setCurrentId] = useState(playlist[0]?.id || null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [linkInput, setLinkInput] = useState("");
  const audioRef = useRef(null);

  const currentTrack = playlist.find((t) => t.id === currentId) || playlist[0] || null;

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
  }, [volume]);

  function togglePlay() {
    if (!audioRef.current || !currentTrack) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {
        tell?.("播放受阻，请确保音频有效");
      });
    }
  }

  function handleImportLocal(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const newItems = files.map((file) => ({
      id: makeId("trk"),
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: "本地音频",
      src: URL.createObjectURL(file),
      type: "local",
    }));
    const nextList = [...newItems, ...playlist];
    setPlaylist(nextList);
    patch({ playlist: nextList.filter((x) => x.type !== "local") }); // 本地 blob 仅当次运行有效
    setCurrentId(newItems[0].id);
    tell?.(`已导入 ${newItems.length} 首本地音乐`);
  }

  function handleAddLink(e) {
    e.preventDefault();
    const url = linkInput.trim();
    if (!url) return;
    const newTrack = {
      id: makeId("trk"),
      title: `自定义音频 ${playlist.length + 1}`,
      artist: "网络流",
      src: url,
      type: "link",
    };
    const nextList = [newTrack, ...playlist];
    setPlaylist(nextList);
    patch({ playlist: nextList.filter((x) => x.type !== "local") });
    setLinkInput("");
    tell?.("已添加外链音频");
  }

  function openNeteaseApp() {
    window.location.href = "orpheus://";
    tell?.("正在尝试拉起网易云音乐…");
  }

  return (
    <div className="hgModStack">
      {/* 隐形全局音频节点 */}
      {currentTrack && (
        <audio
          ref={audioRef}
          src={currentTrack.src}
          loop
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* 正在播放唱片大卡片 */}
      <div className="hgGlassCard hgStack" style={{ alignItems: "center", textAlign: "center", padding: "18px 12px" }}>
        <div
          className={"hgMusicDisk" + (isPlaying ? " spinning" : "")}
          style={{
            width: "120px",
            height: "120px",
            borderRadius: "50%",
            background: "radial-gradient(circle, #2d2633 40%, #151119 70%, #3e3247 100%)",
            border: "4px solid rgba(255,255,255,0.45)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "12px",
            position: "relative",
          }}
        >
          <span
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "var(--card)",
              border: "2px solid #ecd8de",
            }}
          />
        </div>
        <b>{currentTrack ? currentTrack.title : "未选择曲目"}</b>
        <small style={{ opacity: 0.8, marginBottom: "8px" }}>
          {currentTrack ? currentTrack.artist : "随身听"} · 全局流转
        </small>

        {/* 播控按钮 */}
        <div className="hgModRow" style={{ gap: "12px" }}>
          <button
            type="button"
            className="hgGlassBtn on"
            style={{ padding: "8px 24px", fontSize: "15px" }}
            onClick={togglePlay}
          >
            {isPlaying ? "⏸ 暂停" : "▶ 播放"}
          </button>
          <button
            type="button"
            className="hgGlassBtn"
            onClick={openNeteaseApp}
            title="拉起网易云音乐客户端"
          >
            🎵 打开网易云
          </button>
        </div>
      </div>

      {/* 导入与外链 */}
      <div className="hgModRow">
        <label className="hgGlassBtn on full hgImgPickBtn">
          📂 导入本地音乐 (MP3/FLAC)
          <input
            type="file"
            accept="audio/*"
            multiple
            onChange={handleImportLocal}
          />
        </label>
      </div>

      <form className="hgGlassCard hgModRow" onSubmit={handleAddLink}>
        <input
          className="hgSettingInput"
          placeholder="粘贴音频直接外链…"
          value={linkInput}
          onChange={(e) => setLinkInput(e.target.value)}
        />
        <button type="submit" className="hgGlassBtn on" style={{ flexShrink: 0 }}>
          添加
        </button>
      </form>

      {/* 播放列表 */}
      <div className="hgConvList">
        <small style={{ opacity: 0.75, padding: "0 4px" }}>播放列表 ({playlist.length})</small>
        {playlist.map((trk) => {
          const isCur = trk.id === currentId;
          return (
            <div
              key={trk.id}
              className={"hgGlassCard hgConvRow" + (isCur ? " on" : "")}
              style={{ cursor: "pointer", borderColor: isCur ? "var(--ink)" : undefined }}
              onClick={() => {
                setCurrentId(trk.id);
                setIsPlaying(false);
              }}
            >
              <span style={{ fontSize: "18px" }}>{isCur && isPlaying ? "🔊" : "🎵"}</span>
              <span className="hgConvMeta">
                <b>{trk.title}</b>
                <small>{trk.artist} · {trk.type === "preset" ? "内置" : "自选"}</small>
              </span>
              {trk.type !== "preset" && (
                <button
                  type="button"
                  className="hgMiniDelBtn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlaylist(playlist.filter((x) => x.id !== trk.id));
                  }}
                >
                  删
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
