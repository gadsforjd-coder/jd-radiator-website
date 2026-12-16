// Trademark & patent data follows the 2026-12-16 enterprise report verbatim
// (owner 珊 2026-12-16: 「商标信息和专利信息，按照报告为准，不考虑是否到期」).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TRADEMARKS, PATENTS, patentTypeCounts } from "../lib/ip-records.ts";

const LOCALES = ["zh", "en", "es", "ru", "mn"] as const;
const read = (p: string) => readFileSync(p, "utf8");

test("credentials data: 19 trademarks and 47 patents, unique numbers", () => {
  assert.equal(TRADEMARKS.length, 19);
  assert.equal(PATENTS.length, 47);
  assert.equal(new Set(TRADEMARKS.map((t) => t.reg)).size, 19);
  assert.equal(new Set(PATENTS.map((p) => p.pub)).size, 47);
});

test("patent type breakdown per report: 3 invention / 34 utility / 10 design", () => {
  assert.deepEqual(patentTypeCounts(), { invention: 3, utility: 34, design: 10 });
});

test("report rows spot-check (first/last, wrapped names, row 42 artifact)", () => {
  assert.deepEqual(TRADEMARKS[0], { name: "九鼎散热器 JIUDING RADIATOR", reg: "87381923", cls: "11", applied: "2025-09-01" });
  assert.equal(TRADEMARKS[7].cls, "06");
  assert.equal(TRADEMARKS[13].name, "JIULONGSHENGDING TOP GRADE RADIATORS");
  assert.equal(TRADEMARKS[13].reg, "13503043");
  assert.equal(TRADEMARKS[16].name, "MENGTELAIER MRT");
  assert.deepEqual(TRADEMARKS[18], { name: "九鼎;NINE TRIPODS", reg: "3367242", cls: "11", applied: "2002-11-13" });
  assert.deepEqual(PATENTS[0], { title: "一种散热器打磨装置", pub: "CN123039914A", type: "invention", date: "2026-11-06" });
  assert.equal(PATENTS[41].title, "一种单搭散热器及其制备方法");
  assert.equal(PATENTS[42].title, "一种用于搭焊式散热器上的支管及其制备方法");
  assert.deepEqual(PATENTS[46], { title: "一种钢管柱形散热器", pub: "CN201034421", type: "utility", date: "2008-03-12" });
});

test("dictionaries state the report counts; no stale 7-mark title", () => {
  for (const l of LOCALES) {
    const c = JSON.parse(read(`dictionaries/${l}.json`)).credentials;
    assert.match(c.tmTitle, /19/, l);
    assert.match(c.tmIntro, /19/, l);
    for (const n of ["47", "3", "34", "10"]) assert.ok(c.patentIntro.includes(n), `${l} patentIntro ${n}`);
    assert.ok(!("patentPending" in c) && !("tm5" in c), l);
  }
  const page = read("app/[lang]/credentials/page.tsx");
  assert.ok(page.includes("String(TRADEMARKS.length)") && !page.includes('num: "7"'));
});

test("trademarks page and brand-protection render/point to the full report list", () => {
  const tm = read("app/[lang]/trademarks/page.tsx");
  assert.ok(tm.includes("TRADEMARKS.map") && !/\bmarks: \[/.test(tm));
  assert.ok(!tm.includes("5 most commonly used") && !tm.includes("常用的 5 件"));
  for (const l of LOCALES) {
    const bp = JSON.parse(read(`content/brand-protection/${l}.json`));
    assert.match(bp.tmOthers, /19/, l);
    assert.ok(!bp.tmOthers.includes("蒙特利尔"), l);
  }
});
