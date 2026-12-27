import React, { useState, useMemo } from "react";
import { makeId } from "../state.js";
import { parseLrc, getActiveLyricLine, fetchLyricsOnline } from "../lib/tools.js";

// 内置预设的几首轻柔日系氛围小曲（免流量/离线白噪音兜底）
export const DEFAULT_TRACKS = [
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

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function MusicModule({ ctx }) {
  const { s, tell, music } = ctx;
  const [linkInput, setLinkInput] = useState("");
  const [showLyrics, setShowLyrics] = useState(false);
  const [lrcInput, setLrcInput] = useState("");
  const [lyricsMap, setLyricsMap] = useState({});
  const [fetchingLrc, setFetchingLrc] = useState(false);

  if (!music) {
    return <div className="hgShellNote">全局播放器未初始化</div>;
  }

  const {
    playlist,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    loopMode,
    togglePlay,
    playTrack,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleLoopMode,
    addTracks,
    removeTrack,
  } = music;

  const listenOn = s?.toolsEnabled?.listenTogether !== false;
  const rawLrc = currentTrack ? lyricsMap[currentTrack.id] || "" : "";
  const parsedLrc = useMemo(() => parseLrc(rawLrc), [rawLrc]);
  const activeLyric = useMemo(
    () => getActiveLyricLine(parsedLrc, currentTime),
    [parsedLrc, currentTime],
  );

  async function handleFetchLyrics() {
    if (!currentTrack || fetchingLrc) return;
    setFetchingLrc(true);
    try {
      const lrc = await fetchLyricsOnline(currentTrack.title, currentTrack.artist === "本地音频" ? "" : currentTrack.artist);
      if (lrc) {
        setLyricsMap((prev) => ({ ...prev, [currentTrack.id]: lrc }));
        setLrcInput(lrc);
        tell?.("已找到并加载歌词");
      } else {
        tell?.("未搜到现成歌词，可以手动粘贴 LRC");
      }
    } catch {
      tell?.("歌词拉取失败，可手动粘贴");
    } finally {
      setFetchingLrc(false);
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
    addTracks(newItems, true);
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
    addTracks([newTrack], false);
    setLinkInput("");
    tell?.("已添加外链音频");
  }

  function openNeteaseApp() {
    window.location.href = "orpheus://";
    tell?.("正在尝试拉起网易云音乐…");
  }

  return (
    <div className="hgModStack">
      {/* 正在播放唱片大卡片 */}
      <div className="hgGlassCard hgStack" style={{ alignItems: "center", textAlign: "center", padding: "18px 12px" }}>
        <div className={"hgMusicDisk" + (isPlaying ? " spinning" : "")}>
          <span className="hgMusicDiskCore" />
        </div>
        <b>{currentTrack ? currentTrack.title : "未选择曲目"}</b>
        <small style={{ opacity: 0.8, marginBottom: "6px" }}>
          {currentTrack ? currentTrack.artist : "随身听"} · 全局不断音
        </small>

        {/* 进度条 */}
        <div className="hgMusicProgress">
          <input
            type="range"
            className="hgMusicRange"
            min={0}
            max={duration || 100}
            step={0.5}
            value={Math.min(currentTime, duration || 100)}
            onChange={(e) => seek(Number(e.target.value))}
            disabled={!duration}
            aria-label="播放进度"
          />
          <div className="hgMusicTimes">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* 播控按钮 */}
        <div className="hgModRow" style={{ gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="hgGlassBtn" onClick={prevTrack} aria-label="上一首">
            ⏮
          </button>
          <button
            type="button"
            className="hgGlassBtn on"
            style={{ padding: "8px 22px", fontSize: "15px" }}
            onClick={togglePlay}
          >
            {isPlaying ? "⏸ 暂停" : "▶ 播放"}
          </button>
          <button type="button" className="hgGlassBtn" onClick={nextTrack} aria-label="下一首">
            ⏭
          </button>
          <button
            type="button"
            className="hgGlassBtn"
            onClick={toggleLoopMode}
            title={loopMode === "one" ? "当前：单曲循环" : "当前：列表循环"}
          >
            {loopMode === "one" ? "🔂 单曲" : "🔁 列表"}
          </button>
        </div>

        {/* 音量与网易云 */}
        <div className="hgMusicVolRow" style={{ marginTop: "10px" }}>
          <span>音量</span>
          <input
            type="range"
            className="hgMusicRange"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="音量"
          />
          <span>{Math.round(volume * 100)}%</span>
        </div>

        <button
          type="button"
          className="hgGlassBtn full"
          style={{ marginTop: "10px" }}
          onClick={openNeteaseApp}
          title="拉起网易云音乐客户端"
        >
          🎵 打开网易云音乐
        </button>
        {listenOn && currentTrack && (
          <div className="hgStack" style={{ width: "100%", marginTop: "10px", gap: "6px" }}>
            <div className="hgModRow" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <small style={{ opacity: 0.9, fontWeight: 700, flex: 1, textAlign: "left" }}>
                {activeLyric || (rawLrc ? "♪ 歌词已加载，播放中同步" : "♪ 一起听 · 暂未加载歌词")}
              </small>
              <button
                type="button"
                className="hgMiniDelBtn"
                onClick={() => {
                  setShowLyrics((v) => !v);
                  setLrcInput(rawLrc);
                }}
              >
                {showLyrics ? "收起歌词" : "歌词"}
              </button>
            </div>
            {showLyrics && (
              <div className="hgStack" style={{ gap: "6px", textAlign: "left" }}>
                <div className="hgModRow">
                  <button
                    type="button"
                    className="hgGlassBtn"
                    disabled={fetchingLrc}
                    onClick={handleFetchLyrics}
                  >
                    {fetchingLrc ? "搜索中…" : "自动匹配歌词"}
                  </button>
                  <button
                    type="button"
                    className="hgGlassBtn on"
                    onClick={() => {
                      setLyricsMap((prev) => ({ ...prev, [currentTrack.id]: lrcInput }));
                      tell?.("歌词已保存");
                    }}
                  >
                    保存 LRC
                  </button>
                </div>
                <textarea
                  className="hgSettingInput"
                  rows={4}
                  placeholder="粘贴 [00:12.34] 格式的 LRC 歌词…"
                  value={lrcInput}
                  onChange={(e) => setLrcInput(e.target.value)}
                />
              </div>
            )}
          </div>
        )}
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
          const isCur = trk.id === currentTrack?.id;
          return (
            <div
              key={trk.id}
              className={"hgGlassCard hgConvRow" + (isCur ? " on" : "")}
              style={{ cursor: "pointer", borderColor: isCur ? "var(--ink)" : undefined }}
              onClick={() => playTrack(trk.id)}
            >
              <span style={{ fontSize: "18px" }}>{isCur && isPlaying ? "🔊" : "🎵"}</span>
              <span className="hgConvMeta">
                <b>{trk.title}</b>
                <small>{trk.artist} · {trk.type === "preset" ? "内置" : trk.type === "local" ? "本地" : "外链"}</small>
              </span>
              {trk.type !== "preset" && (
                <button
                  type="button"
                  className="hgMiniDelBtn"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeTrack(trk.id);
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
