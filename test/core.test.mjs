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
  assert.equal(l.parts.hair.id, 1);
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
test("接口地址校验与补全", () => {
  assert.equal(
    chatEndpoint("https://example.com/v1"),
    "https://example.com/v1/chat/completions",
  );
  assert.throws(() => chatEndpoint("https://example.com/?key=oops"));
  assert.throws(() => chatEndpoint("http://example.com"));
});
