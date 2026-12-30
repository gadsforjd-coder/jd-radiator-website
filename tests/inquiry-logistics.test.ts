// 运输物流 filter (珊 2026-12-30). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyLogistics, detectLogistics, hasPurchaseIntent, logisticsLedgerNote, LOGISTICS_STATUS } from "../lib/inquiry-logistics.ts";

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

// 店小二 2026-12-30: company/email hit + purchase intent → pushed, 台账 noted.
test("logistics-named distributor asking for a price list is NOT blocked (suspect)", () => {
  const b = {
    company: "Altyn Trade & Logistics LLP",
    email: "buyer@altyn.kz",
    message: "Please send price list for 22K radiators",
  };
  assert.equal(detectLogistics(b), null);
  assert.deepEqual(classifyLogistics(b), {
    action: "suspect",
    hit: { field: "公司名", term: "logistics" },
  });
  // email-only hit with intent, Chinese and Russian intent words
  for (const [email, message] of [
    ["sales@asia-logistic.ru", "Интересует прайс на панельные радиаторы"],
    ["ops@xx-cargo.cn", "请报价22型600x1000，起订量多少"],
    ["info@kz-freight.kz", "We are distributor, MOQ for 33 type?"],
  ]) {
    assert.equal(classifyLogistics({ email, message })?.action, "suspect", message);
  }
});

test("N1118 message (no intent words) is still blocked on the company name", () => {
  const msg = "Здравствуйте! Можем организовать доставку ваших образцов из Китая в Россию.";
  assert.equal(hasPurchaseIntent(msg), false);
  assert.equal(classifyLogistics({ company: "N1118 Cargo", message: msg })?.action, "block");
});

test("N1118 original Chinese wording blocks with the company left blank", () => {
  const hit = detectLogistics({ company: "", email: "a@gmail.com", message: "我们是做运输的，专跑俄罗斯" });
  assert.equal(hit?.field, "留言");
  for (const message of ["我司做物流，中俄专线", "本公司是跑货运的", "我们专门做货代"]) {
    assert.equal(detectLogistics({ message })?.field, "留言", message);
  }
  // buyers: different clause / not a self-introduction
  for (const message of ["我们是做暖通工程的，运输怎么安排？", "我们做进口，物流自己安排"]) {
    assert.equal(detectLogistics({ message }), null, message);
  }
});

test("a logistics pitch mentioning price still blocks; 货运代理 is not dealer intent", () => {
  assert.equal(
    classifyLogistics({ company: "Silk Road Logistics", message: "We are a logistics company, best price to Moscow" })?.action,
    "block",
  );
  assert.equal(hasPurchaseIntent("提供中俄货运代理"), false);
  assert.equal(hasPurchaseIntent("想做你们哈萨克斯坦代理"), true);
});

// 店小二 2026-12-30 round 2: logistics firms buying radiators must never block.
test("logistics firms buying our products are NOT blocked", () => {
  const cases: Record<string, string>[] = [
    { company: "天津XX物流有限公司", message: "我们仓库需要暖气片200组，多少钱" },
    { company: "ABC Logistics LLP", message: "We need 300 panel radiators for our new warehouse, how much?" },
    { company: "ТОО Карго Сервис", message: "Нужны радиаторы 22 тип 500 шт, сколько стоит?" },
    { company: "", message: "Мы логистическая компания, интересует покупка радиаторов для склада" },
    { company: "", message: "我们是做物流园区项目的，需要暖气片" },
  ];
  for (const b of cases) {
    assert.notEqual(classifyLogistics(b)?.action, "block", JSON.stringify(b));
  }
  // 物流园 alone (no product word) is not a carrier either
  assert.equal(detectLogistics({ message: "我们是做物流园区项目的" }), null);
  assert.equal(detectLogistics({ company: "天津某物流园管理有限公司" }), null);
});

test("cargo pitches still block (price words or our product addressed to us)", () => {
  const pitches: Record<string, string>[] = [
    { message: "We offer cargo services from China to Russia, best price" },
    { message: "Мы карго компания, доставим ваши радиаторы в Москву" },
    { message: "We are a freight forwarder, we can ship your radiators to Almaty" },
    { company: "N1118 Cargo", message: "Если вам нужна доставка грузов из Китая — пишите" },
    { company: "N1118 Cargo", message: "Здравствуйте! Можем организовать доставку ваших образцов из Китая в Россию." },
  ];
  for (const b of pitches) {
    assert.equal(classifyLogistics(b)?.action, "block", JSON.stringify(b));
  }
});

// 店小二 round 3: buyers say "your products" all the time; only a transport
// verb right before it marks a carrier pitch.
test("buyers naming 'your' products are NOT blocked; carriers shipping them are", () => {
  for (const b of [
    { company: "Kaz Logistics", message: "Interested in your towel rails for our hotel project" },
    { company: "X Cargo", message: "интересуют ваши радиаторы" },
    { company: "某某物流", message: "对贵司的暖气片很感兴趣" },
  ]) {
    assert.notEqual(classifyLogistics(b)?.action, "block", JSON.stringify(b));
  }
  for (const b of [
    { company: "X Cargo", message: "We can ship your radiators to Almaty" },
    { company: "X Cargo", message: "Доставим ваши радиаторы в Москву" },
    { company: "某某物流", message: "可以运输贵司的暖气片到莫斯科" },
  ]) {
    assert.equal(classifyLogistics(b)?.action, "block", JSON.stringify(b));
  }
});
