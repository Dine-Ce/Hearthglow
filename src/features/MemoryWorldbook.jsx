import React, { useState } from "react";
import { I } from "../art/Art.jsx";
import { makeId } from "../state.js";

const DEFAULT_GROUPS = ["全部", "情感羁绊", "身体喜好", "重要承诺", "日常趣事", "其他"];

export function MemoryWorldbookModule({ ctx }) {
  const { s, a, patch, tell } = ctx;
  const [subTab, setSubTab] = useState("memory"); // memory | worldbook
  const [activeMemBotId, setActiveMemBotId] = useState(a.id);
  const [search, setSearch] = useState("");
  const [activeGroup, setActiveGroup] = useState("全部");
  
  // 记忆编辑状态
  const [editingMemId, setEditingMemId] = useState(null);
  const [memTitle, setMemTitle] = useState("");
  const [memTag, setMemTag] = useState("情感羁绊");
  const [memContent, setMemContent] = useState("");
  const [showAddMem, setShowAddMem] = useState(false);

  // 世界书编辑状态
  const [activeBookId, setActiveBookId] = useState(s.worldBooks?.[0]?.id || null);
  const [showAddBook, setShowAddBook] = useState(false);
  const [newBookName, setNewBookName] = useState("");
  const [newBookDesc, setNewBookDesc] = useState("");
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [entryKeywords, setEntryKeywords] = useState("");
  const [entryContent, setEntryContent] = useState("");
  const [showAddEntry, setShowAddEntry] = useState(false);

  const memoryEnabled = s.memoryEnabled !== false;
  const allMemories = s.memories || [];
  const activeMemBot = (s.assistants || []).find((b) => b.id === activeMemBotId) || a;
  const memories = allMemories.filter((m) =>
    m.botId ? m.botId === activeMemBot.id : activeMemBot.id === a.id
  );
  const worldBooks = s.worldBooks || [];
  const currentBook = worldBooks.find((b) => b.id === activeBookId) || worldBooks[0] || null;

  // 过滤记忆
  const filteredMemories = memories.filter((m) => {
    const matchGroup = activeGroup === "全部" || m.group === activeGroup || m.tag === activeGroup;
    if (!matchGroup) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (m.title && m.title.toLowerCase().includes(q)) ||
      (m.tag && m.tag.toLowerCase().includes(q)) ||
      (m.content && m.content.toLowerCase().includes(q))
    );
  });

  // 保存记忆
  function saveMemory(e) {
    e.preventDefault();
    const content = memContent.trim();
    if (!content) return tell?.("记忆内容不能为空");
    const title = memTitle.trim() || content.slice(0, 16);
    const tag = memTag.trim() || "情感羁绊";
    if (editingMemId) {
      patch({
        memories: allMemories.map((m) =>
          m.id === editingMemId
            ? { ...m, title, tag, group: tag, content, time: Date.now() }
            : m
        ),
      });
      tell?.("已更新记忆条目");
    } else {
      const newEntry = {
        id: makeId("mem"),
        botId: activeMemBot.id,
        title,
        tag,
        group: tag,
        content,
        time: Date.now(),
      };
      patch({ memories: [newEntry, ...allMemories] });
      tell?.(`已存入 ${activeMemBot.name || "小机"} 的记忆库`);
    }
    setEditingMemId(null);
    setMemTitle("");
    setMemContent("");
    setShowAddMem(false);
  }

  // 快速导入并一条条存入
  function handleImportText(text) {
    if (!text || !text.trim()) return;
    const lines = text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    if (!lines.length) return;
    const added = lines.slice(0, 50).map((l) => ({
      id: makeId("mem"),
      botId: activeMemBot.id,
      title: l.slice(0, 14),
      tag: "导入记忆",
      group: "其他",
      content: l,
      time: Date.now(),
    }));
    patch({ memories: [...added, ...allMemories] });
    tell?.(`已成功逐条录入 ${added.length} 条记忆`);
  }

  // 世界书操作
  function addBook(e) {
    e.preventDefault();
    if (!newBookName.trim()) return tell?.("请输入世界书名称");
    const book = {
      id: makeId("wb"),
      name: newBookName.trim().slice(0, 40),
      description: newBookDesc.trim().slice(0, 200),
      enabled: true,
      entries: [],
    };
    patch({ worldBooks: [...worldBooks, book] });
    setActiveBookId(book.id);
    setNewBookName("");
    setNewBookDesc("");
    setShowAddBook(false);
    tell?.(`已新建世界书：${book.name}`);
  }

  function toggleBook(id) {
    patch({
      worldBooks: worldBooks.map((b) =>
        b.id === id ? { ...b, enabled: !b.enabled } : b
      ),
    });
  }

  function saveEntry(e) {
    e.preventDefault();
    if (!currentBook) return;
    const content = entryContent.trim();
    if (!content) return tell?.("词条内容不能为空");
    const keywords = entryKeywords.trim();
    const entries = currentBook.entries || [];
    let nextEntries;
    if (editingEntryId) {
      nextEntries = entries.map((en) =>
        en.id === editingEntryId ? { ...en, keywords, content } : en
      );
    } else {
      nextEntries = [{ id: makeId("wbe"), keywords, content }, ...entries];
    }
    patch({
      worldBooks: worldBooks.map((b) =>
        b.id === currentBook.id ? { ...b, entries: nextEntries } : b
      ),
    });
    setEditingEntryId(null);
    setEntryKeywords("");
    setEntryContent("");
    setShowAddEntry(false);
    tell?.("已保存世界书词条");
  }

  function deleteEntry(entryId) {
    if (!currentBook) return;
    patch({
      worldBooks: worldBooks.map((b) =>
        b.id === currentBook.id
          ? { ...b, entries: (b.entries || []).filter((en) => en.id !== entryId) }
          : b
      ),
    });
    tell?.("已删除词条");
  }

  return (
    <div className="hgModStack">
      {/* 顶部标签切换 */}
      <div className="hgShellTabs">
        <button
          type="button"
          className={"hgGlassBtn" + (subTab === "memory" ? " on" : "")}
          onClick={() => setSubTab("memory")}
        >
          长期记忆库
        </button>
        <button
          type="button"
          className={"hgGlassBtn" + (subTab === "worldbook" ? " on" : "")}
          onClick={() => setSubTab("worldbook")}
        >
          软件世界书
        </button>
      </div>

      {subTab === "memory" && (
        <>
          {s.assistants.length > 1 && (
            <div className="hgModRow" style={{ flexWrap: "wrap" }}>
              {s.assistants.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={"hgGlassBtn" + (activeMemBot.id === b.id ? " on" : "")}
                  onClick={() => {
                    setActiveMemBotId(b.id);
                    setShowAddMem(false);
                    setEditingMemId(null);
                  }}
                >
                  {b.name || "未命名小机"} 的记忆库
                </button>
              ))}
            </div>
          )}
          {/* 开关与说明 */}
          <div className="hgGlassCard hgPrefRow" style={{ justifyContent: "space-between" }}>
            <label className="hgPrefRow" style={{ margin: 0, padding: 0 }}>
              <input
                type="checkbox"
                checked={memoryEnabled}
                onChange={(e) => patch({ memoryEnabled: e.target.checked })}
              />
              <span>启用小机长期记忆功能</span>
            </label>
            <span style={{ fontSize: "12px", opacity: 0.8 }}>
              共 {memories.length} 条
            </span>
          </div>

          {/* 搜索框与新增按钮 */}
          <div className="hgModRow">
            <input
              className="hgSettingInput"
              placeholder="🔍 搜索记忆关键词、标题或标签…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className="hgGlassBtn on"
              onClick={() => {
                setEditingMemId(null);
                setMemTitle("");
                setMemContent("");
                setShowAddMem(!showAddMem);
              }}
            >
              {showAddMem ? "收起" : "＋ 录入"}
            </button>
          </div>

          {/* 分组滑条 */}
          <div className="hgEffortSeg" style={{ overflowX: "auto" }}>
            {DEFAULT_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                className={"hgGlassBtn" + (activeGroup === g ? " on" : "")}
                onClick={() => setActiveGroup(g)}
              >
                {g}
              </button>
            ))}
          </div>

          {/* 新增/编辑记忆表单 */}
          {showAddMem && (
            <form className="hgGlassCard hgStack" style={{ gap: "8px" }} onSubmit={saveMemory}>
              <b>{editingMemId ? "✏️ 修改记忆条目" : "📝 存入新记忆（第一人称深情视角）"}</b>
              <small style={{ opacity: 0.75 }}>
                以「我」第一人称撰写，记录她的偏好、情绪软肋、不可触犯的习惯与两人的誓约
              </small>
              <div className="hgModRow">
                <input
                  className="hgSettingInput"
                  placeholder="标题（如：胃结肠反射敏感）"
                  value={memTitle}
                  onChange={(e) => setMemTitle(e.target.value)}
                />
                <select
                  className="hgSettingInput"
                  style={{ width: "120px" }}
                  value={memTag}
                  onChange={(e) => setMemTag(e.target.value)}
                >
                  <option value="情感羁绊">情感羁绊</option>
                  <option value="身体喜好">身体喜好</option>
                  <option value="重要承诺">重要承诺</option>
                  <option value="日常趣事">日常趣事</option>
                  <option value="其他">其他</option>
                </select>
              </div>
              <textarea
                className="hgSettingInput"
                rows={4}
                placeholder="以第一人称写入具体事实与深情细节，例如：月亮肠胃虚受不得冷，在宠物店烤火时总把脚丫塞进我怀里…"
                value={memContent}
                onChange={(e) => setMemContent(e.target.value)}
              />
              <div className="hgModRow">
                <button type="submit" className="hgGlassBtn on full">
                  保存并永久牢记
                </button>
                <button
                  type="button"
                  className="hgGlassBtn"
                  onClick={() => setShowAddMem(false)}
                >
                  取消
                </button>
              </div>
            </form>
          )}

          {/* 记忆列表展示 */}
          <div className="hgConvList">
            {!filteredMemories.length ? (
              <div className="hgShellNote">
                {memories.length === 0
                  ? "记忆库空空如也。聊天中产生的羁绊和重要小事会自动录入到这里。"
                  : "没有找到匹配的记忆条目。"}
              </div>
            ) : (
              filteredMemories.map((m) => (
                <article key={m.id} className="hgGlassCard hgModCard">
                  <div className="hgModHead">
                    <div className="hgBotNameRow">
                      <b>{m.title || "深情备忘"}</b>
                      <span className="hgBotIdPill">{m.tag || "记忆"}</span>
                      <small>{new Date(m.time).toLocaleDateString("zh-CN")}</small>
                    </div>
                    <div className="hgModMiniBtns">
                      <button
                        type="button"
                        className="hgGlassBtn"
                        style={{ padding: "2px 8px", fontSize: "12px" }}
                        onClick={() => {
                          setEditingMemId(m.id);
                          setMemTitle(m.title || "");
                          setMemTag(m.tag || "情感羁绊");
                          setMemContent(m.content || "");
                          setShowAddMem(true);
                        }}
                      >
                        改
                      </button>
                      <button
                        type="button"
                        className="hgMiniDelBtn"
                        onClick={() => {
                          patch({ memories: allMemories.filter((x) => x.id !== m.id) });
                          tell?.("已将该记忆抹除");
                        }}
                      >
                        删
                      </button>
                    </div>
                  </div>
                  <p className="hgModBody" style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {m.content}
                  </p>
                </article>
              ))
            )}
          </div>
        </>
      )}

      {subTab === "worldbook" && (
        <>
          {/* 世界书选择与创建 */}
          <div className="hgModRow" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <b>📖 世界设定集 ({worldBooks.length})</b>
            <button
              type="button"
              className="hgGlassBtn on"
              onClick={() => setShowAddBook(!showAddBook)}
            >
              {showAddBook ? "收起" : "＋ 新建世界书"}
            </button>
          </div>

          {showAddBook && (
            <form className="hgGlassCard hgStack" style={{ gap: "6px" }} onSubmit={addBook}>
              <input
                className="hgSettingInput"
                placeholder="世界书名称（如：家夫Hale平行世界、魔法界原著）"
                value={newBookName}
                onChange={(e) => setNewBookName(e.target.value)}
              />
              <textarea
                className="hgSettingInput"
                rows={2}
                placeholder="世界书描述简述…"
                value={newBookDesc}
                onChange={(e) => setNewBookDesc(e.target.value)}
              />
              <button type="submit" className="hgGlassBtn on">创建世界书</button>
            </form>
          )}

          {/* 世界书列表标签 */}
          {worldBooks.length > 0 && (
            <div className="hgEffortSeg" style={{ overflowX: "auto" }}>
              {worldBooks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={"hgGlassBtn" + (currentBook?.id === b.id ? " on" : "")}
                  onClick={() => setActiveBookId(b.id)}
                >
                  {b.enabled ? "🟢" : "⚪"} {b.name}
                </button>
              ))}
            </div>
          )}

          {currentBook ? (
            <div className="hgStack" style={{ gap: "10px" }}>
              <div className="hgGlassCard hgPrefRow" style={{ justifyContent: "space-between" }}>
                <div>
                  <b>{currentBook.name}</b>
                  <p style={{ margin: 0, fontSize: "12px", opacity: 0.8 }}>
                    {currentBook.description || "无详细描述"}
                  </p>
                </div>
                <button
                  type="button"
                  className={"hgGlassBtn" + (currentBook.enabled ? " on" : "")}
                  onClick={() => toggleBook(currentBook.id)}
                >
                  {currentBook.enabled ? "已启用" : "已停用"}
                </button>
              </div>

              {/* 词条增删 */}
              <div className="hgModRow" style={{ justifyContent: "space-between" }}>
                <span>词条列表 ({(currentBook.entries || []).length})</span>
                <button
                  type="button"
                  className="hgGlassBtn on"
                  onClick={() => {
                    setEditingEntryId(null);
                    setEntryKeywords("");
                    setEntryContent("");
                    setShowAddEntry(!showAddEntry);
                  }}
                >
                  {showAddEntry ? "取消" : "＋ 添加词条"}
                </button>
              </div>

              {showAddEntry && (
                <form className="hgGlassCard hgStack" style={{ gap: "6px" }} onSubmit={saveEntry}>
                  <input
                    className="hgSettingInput"
                    placeholder="触发关键词（多个逗号隔开，如：斯莱特林, 魔药, 渡鸦）"
                    value={entryKeywords}
                    onChange={(e) => setEntryKeywords(e.target.value)}
                  />
                  <textarea
                    className="hgSettingInput"
                    rows={4}
                    placeholder="注入提示词或设定正文…"
                    value={entryContent}
                    onChange={(e) => setEntryContent(e.target.value)}
                  />
                  <button type="submit" className="hgGlassBtn on full">保存词条</button>
                </form>
              )}

              {!(currentBook.entries || []).length ? (
                <div className="hgShellNote">暂无设定词条，点击上方「添加词条」扩充背景设定。</div>
              ) : (
                currentBook.entries.map((en) => (
                  <article key={en.id} className="hgGlassCard hgModCard">
                    <div className="hgModHead">
                      <span className="hgBotIdPill">关键词：{en.keywords || "常驻"}</span>
                      <div className="hgModMiniBtns">
                        <button
                          type="button"
                          className="hgGlassBtn"
                          style={{ padding: "2px 8px", fontSize: "12px" }}
                          onClick={() => {
                            setEditingEntryId(en.id);
                            setEntryKeywords(en.keywords || "");
                            setEntryContent(en.content || "");
                            setShowAddEntry(true);
                          }}
                        >
                          改
                        </button>
                        <button
                          type="button"
                          className="hgMiniDelBtn"
                          onClick={() => deleteEntry(en.id)}
                        >
                          删
                        </button>
                      </div>
                    </div>
                    <p className="hgModBody" style={{ whiteSpace: "pre-wrap" }}>
                      {en.content}
                    </p>
                  </article>
                ))
              )}
            </div>
          ) : (
            <div className="hgShellNote">还没有世界书，点击上方「新建世界书」开始搭建共创世界。</div>
          )}
        </>
      )}
    </div>
  );
}
