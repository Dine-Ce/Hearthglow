import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  work,
  buy,
  COOLDOWN,
  splitMemory,
  exportSave,
  importSave,
  chatEndpoint,
  safeLook,
  PHONE_THEMES,
  PHONE_MATERIALS,
  buildThemeStyle,
  restoreConversationWindow,
  complete,
} from "../src/state.js";
test("工作冷却限制和购买防连点", () => {
  let s = work(fresh(), 50000, 0);
  assert.equal(s.coins, 80);
  assert.equal(work(s, 50000 + COOLDOWN - 1), s);
  s = work(s, 50000 + COOLDOWN);
  assert.equal(s.coins, 110);
  s = work(s, 50000 + COOLDOWN * 2);
  assert.equal(s.coins, 140);
  s = work(s, 50000 + COOLDOWN * 3);
  assert.equal(s.coins, 170);
  s = buy(s, "sofa");
  assert.equal(s.coins, 20);
  assert.equal(buy(s, "sofa"), s);
  assert.equal(buy(s, "coat"), s);
  assert.equal(buy(s, "missing"), s);
});
test("外观尺寸、摆件、聊天和工作状态能往返；不包含 key", () => {
  let s = work(fresh(), 50000, 0);
  s = buy(s, "plant");
  s.api.key = "not-for-disk";
  s.autoWork = true;
  s.human.look.parts.hair.rotate = 27;
  s.layout.inside = { plant: { x: 45, y: 56 }, diary: { x: 20, y: 30 } };
  s.assistants[0].messages = [{ role: "user", content: "你好" }];
  const json = exportSave(s);
  assert(!json.includes("not-for-disk"));
  let r = importSave(JSON.parse(json));
  assert.deepEqual(r.layout, s.layout);
  assert.equal(r.autoWork, true);
  assert.equal(r.human.look.parts.hair.rotate, 27);
  assert.deepEqual(r.assistants, s.assistants);
});
test("拒绝其他格式存档，约束来自文件的数值和色值", () => {
  assert.throws(() => importSave({}));
  const l = safeLook({
    library: "no",
    parts: { hair: { color: "url()", scale: 250, id: 13 } },
  });
  assert.equal(l.parts.hair.scale, 1.5);
  assert.equal(l.parts.hair.id, 6);
  assert.match(l.parts.hair.color, /^#/);
});
test("记忆字段和 Markdown 标题分栏，不认识的文字待复核", () => {
  assert.deepEqual(
    splitMemory("# 人设卡\n甲\n## 长期记忆\n乙\n# 聊天摘要\n丙").result,
    { persona: "甲", memory: "乙", summary: "丙" },
  );
  assert.equal(
    splitMemory(
      '{"profile":{"systemPrompt":"名字","memory":"记忆"}}',
      "data.json",
    ).result.persona,
    "名字",
  );
  assert(!splitMemory("散文", "memo.txt").recognized);
  assert.throws(() => splitMemory("{", "a.json"));
});
test("全局装扮默认毛玻璃，预设与自定义颜色均安全生效并能存档", () => {
  const s = fresh();
  assert.equal(s.phoneTheme, "lavender");
  assert.equal(s.phoneMaterial, "frosted");
  assert.equal(PHONE_MATERIALS.frosted, "毛玻璃");
  const preset = buildThemeStyle("mist", "");
  assert.ok(preset["--bg"]);
  const custom = buildThemeStyle("lavender", "#8a6dcc");
  assert.equal(custom["--pg-accent"]?.startsWith("#"), true);
  assert.equal(buildThemeStyle("lavender", "url()") ["--pg-accent"], buildThemeStyle("lavender", "")["--pg-accent"]);
  s.phoneCustomColor = "#8a6dcc";
  const restored = importSave(JSON.parse(exportSave(s)));
  assert.equal(restored.phoneCustomColor, "#8a6dcc");
  assert.equal(PHONE_THEMES.lavender.tint, "#c9b8e8");
});

test("角色卡自己的记忆、世界书和历史窗口媒体会完整存档", () => {
  const s = fresh();
  const bot = s.assistants[0];
  bot.memory = { persona: "卡内人设", memory: "卡内记忆", summary: "卡内摘要" };
  bot.worldbook = "卡内世界书";
  bot.sessions = [{
    id: "win_1",
    title: "带图历史",
    time: 10,
    contextSummary: "历史摘要",
    messages: [
      { id: "u1", role: "user", content: "看图", time: 11, image: "data:image/png;base64,AA", quote: { role: "assistant", content: "图呢" } },
      { id: "a1", role: "assistant", content: "工具回执", time: 12, thought: "思考", tokens: 17, toolCalls: [{ name: "搜索", detail: "已完成", ok: true }] },
    ],
  }];
  const restored = importSave(JSON.parse(exportSave(s)));
  assert.deepEqual(restored.assistants[0].memory, bot.memory);
  assert.equal(restored.assistants[0].worldbook, bot.worldbook);
  assert.equal(restored.assistants[0].sessions[0].messages[0].image, "data:image/png;base64,AA");
  assert.deepEqual(restored.assistants[0].sessions[0].messages[0].quote, { id: "", role: "assistant", content: "图呢" });
  assert.equal(restored.assistants[0].sessions[0].messages[1].toolCalls[0].name, "搜索");
  assert.equal(restored.assistants[0].sessions[0].messages[1].tokens, 17);
});

test("切换历史窗口会把当前窗口自动存回历史，不丢当前对话", () => {
  const assistant = {
    id: "01",
    name: "小机",
    contextSummary: "当前摘要",
    sessions: [{ id: "older", title: "更旧窗口", time: 1, contextSummary: "", messages: [{ role: "user", content: "旧" }] }],
    messages: [
      { id: "u1", role: "user", content: "当前窗口第一句", time: 10, image: "data:image/png;base64,AA", quote: { role: "user", content: "引用" } },
      { id: "a1", role: "assistant", content: "当前回复", time: 11, thought: "思考", toolCalls: [{ name: "搜索", detail: "结果" }], tokens: 12 },
    ],
  };
  const target = {
    id: "target",
    title: "目标窗口",
    time: 2,
    contextSummary: "目标摘要",
    messages: [{ id: "t1", role: "user", content: "目标消息", time: 3 }],
  };
  const result = restoreConversationWindow(assistant, target, 100);
  assert.equal(result.messages[0].content, "目标消息");
  assert.equal(result.contextSummary, "目标摘要");
  assert.equal(result.sessions.length, 2);
  assert.ok(result.sessions.some((x) => x.id === "older"));
  const savedCurrent = result.sessions.find((x) => x.id !== "older");
  assert.equal(savedCurrent.messages[0].image, "data:image/png;base64,AA");
  assert.deepEqual(savedCurrent.messages[0].quote, { role: "user", content: "引用" });
  assert.equal(savedCurrent.messages[1].toolCalls[0].name, "搜索");
  assert.equal(savedCurrent.contextSummary, "当前摘要");
});

test("流式聊天处理跨 chunk SSE、正文与思考片段", async () => {
  const originalFetch = globalThis.fetch;
  const encoder = new TextEncoder();
  const chunks = [
    'data: {"choices":[{"delta":{"reasoning_content":"想"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"你好"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"呀"}}]}\n\n',
    'data: [DONE]\n\n',
  ].join("");
  const bytes = encoder.encode(chunks);
  globalThis.fetch = async () => new Response(new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7));
      controller.close();
    },
  }), { status: 200, headers: { "content-type": "text/event-stream" } });
  try {
    const seen = [];
    const result = await complete(
      { url: "https://example.com/v1", model: "test-model" },
      "test-key",
      [{ role: "user", content: "hi" }],
      { raw: true, onChunk: (chunk) => seen.push(chunk) },
    );
    assert.equal(result.content, "你好呀");
    assert.equal(result.thought, "想");
    assert.equal(seen.at(-1).content, "你好呀");
    assert.equal(seen.at(-1).thought, "想");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("接口地址校验与补全", () => {
  assert.equal(
    chatEndpoint("https://example.com/v1"),
    "https://example.com/v1/chat/completions",
  );
  assert.throws(() => chatEndpoint("https://example.com/?key=oops"));
  assert.throws(() => chatEndpoint("http://example.com"));
});
