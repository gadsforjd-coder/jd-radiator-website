// 运输物流 filter (珊 2026-12-30). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectLogistics, logisticsLedgerNote, LOGISTICS_STATUS } from "../lib/inquiry-logistics.ts";

// INQ-20261230-030833-6B — must be blocked.
test("N1118 Cargo (INQ-20261230-030833-6B) is blocked on the company name", () => {
  const hit = detectLogistics({
    company: "N1118 Cargo",
    email: "info@example.com",
    message: "Здравствуйте! Можем организовать доставку ваших образцов из Китая в Россию.",
  });
  assert.deepEqual(hit, { field: "公司名", term: "cargo" });
  assert.equal(logisticsLedgerNote(hit!), "无效·运输物流 · 命中公司名「cargo」");
  assert.ok(!logisticsLedgerNote(hit!).includes("待发送")); // resend patrol must skip it
  assert.ok(logisticsLedgerNote(hit!).startsWith(LOGISTICS_STATUS));
});

test("company name / email hits in all three languages", () => {
  const cases: [Record<string, string>, string, string][] = [
    [{ company: "Silk Road Logistics LLC" }, "公司名", "logistics"],
    [{ company: "ABC Freight Forwarding" }, "公司名", "freight"],
    [{ company: "义乌中俄货运专线" }, "公司名", "货运"],
    [{ company: "深圳某某货代" }, "公司名", "货代"],
    [{ company: "ООО «Карго Экспресс»" }, "公司名", "карго"],
    [{ company: "ТК Грузоперевозки-Восток" }, "公司名", "грузоперевоз"],
    [{ email: "sales@n1118cargo.com" }, "邮箱", "cargo"],
    [{ email: "freight.team@gmail.com" }, "邮箱", "freight"],
    [{ email: "ops@asia-logistic.ru" }, "邮箱", "logistics"],
  ];
  for (const [b, field, term] of cases) {
    assert.deepEqual(detectLogistics(b), { field, term }, JSON.stringify(b));
  }
});

test("message self-introductions / service pitches are blocked", () => {
  const msgs = [
    "Hello, we are a professional logistics company from Guangzhou",
    "Hi, I am a shipping agent in Ningbo",
    "We are freight forwarder, door to door to Moscow",
    "We offer door to door freight forwarding services",
    "您好，我们是专业中俄物流专线",
    "本公司提供中俄专线运输服务",
    "Мы — карго компания, доставка из Китая",
    "Мы занимаемся грузоперевозками из Китая в Россию",
    "Наша логистическая компания поможет",
    "Предлагаем услуги доставки грузов",
  ];
  for (const message of msgs) {
    const hit = detectLogistics({ company: "", email: "a@gmail.com", message });
    assert.equal(hit?.field, "留言", message);
  }
});

// Real buyers ask about freight all the time — never block these.
test("buyer freight questions are NOT blocked", () => {
  const msgs = [
    "Please quote CIF Almaty, shipping by rail",
    "We are interested in 500 pcs, please advise sea freight to Riga",
    "We are a distributor. What is the freight cost to Tashkent?",
    "We use our own freight forwarder in China",
    "Our forwarder will collect in Tianjin, please quote FOB",
    "We are importer in Uzbekistan, need price incl. freight to Tashkent",
    "海运到哈萨克斯坦运费多少？",
    "我们公司在阿拉木图，物流怎么安排？",
    "Мы дистрибьютор, интересует стоимость доставки груза до Москвы",
    "Сколько стоит доставка до Алматы? Логистику организуем сами.",
  ];
  for (const message of msgs) {
    assert.equal(
      detectLogistics({ company: "Almaty Heat LLP", email: "buyer@heat.kz", message }),
      null,
      message,
    );
  }
});

test("empty / missing fields → not blocked", () => {
  assert.equal(detectLogistics({}), null);
  assert.equal(detectLogistics({ company: "  ", email: "", message: "" }), null);
});
