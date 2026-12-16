// Audit round 3, batch 2: rate limiter, client IP, JSON-LD escaping, URL
// whitelist, decode guard, Umami proxy helpers. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSlidingWindowLimiter } from "../lib/sliding-window.ts";
import { clientIp, trustedProxyClientIp } from "../lib/client-ip.ts";
import { serializeJsonLd } from "../lib/json-ld.ts";
import { safeDecodeURIComponent, safeImageSrc, safeLinkHref } from "../lib/safe-url.ts";
import { readBodyLimited, resolveUmamiHost } from "../lib/umami-proxy.ts";

// --- F2-P1-02 / F2-P1-03 sliding window -------------------------------------
test("limiter: rejected hits are not recorded (check-then-record)", () => {
  const l = createSlidingWindowLimiter(1000);
  assert.equal(l.hit("a", 2, 0).allowed, true);
  assert.equal(l.hit("a", 2, 100).allowed, true);
  // Hammering while blocked must not extend the block.
  for (let t = 200; t < 1000; t += 50) assert.equal(l.hit("a", 2, t).allowed, false);
  // First hit (t=0) expires at 1000 -> one slot free again.
  assert.equal(l.hit("a", 2, 1001).allowed, true);
  assert.equal(l.hit("a", 2, 1002).allowed, false);
});

test("limiter: retryAfter counts from the oldest accepted hit", () => {
  const l = createSlidingWindowLimiter(60_000);
  l.hit("k", 1, 0);
  const r = l.hit("k", 1, 30_000);
  assert.equal(r.allowed, false);
  assert.equal(r.retryAfterSec, 30);
  assert.equal(l.retryAfter("k", 30_000), 30);
});

test("limiter: refund gives back the last hit", () => {
  const l = createSlidingWindowLimiter(1000);
  l.hit("k", 1, 0);
  assert.equal(l.hit("k", 1, 1).allowed, false);
  l.refund("k");
  assert.equal(l.hit("k", 1, 2).allowed, true);
});

test("limiter: expired keys are swept and key count is capped", () => {
  const l = createSlidingWindowLimiter(1000, 100);
  for (let i = 0; i < 100; i++) l.hit(`ip${i}`, 5, 0);
  assert.equal(l.size(), 100);
  // A flood of new keys inside the window never exceeds the cap (+1 pending).
  for (let i = 100; i < 1000; i++) l.hit(`ip${i}`, 5, 10);
  assert.ok(l.size() <= 101, `size ${l.size()}`);
  // After the window, the next hit sweeps everything stale.
  l.hit("fresh", 5, 5000);
  assert.equal(l.size(), 1);
});

// --- F2-P1-04 client IP -----------------------------------------------------
const H = (o: Record<string, string>) => new Headers(o);

test("clientIp: Vercel single-value headers win, junk is skipped", () => {
  assert.equal(clientIp(H({ "x-real-ip": "203.0.113.5", "x-forwarded-for": "1.1.1.1, 203.0.113.5" })), "203.0.113.5");
  assert.equal(clientIp(H({ "x-real-ip": "not-an-ip", "x-vercel-forwarded-for": "198.51.100.7" })), "198.51.100.7");
  assert.equal(clientIp(H({ "x-forwarded-for": " 198.51.100.9 , 10.0.0.1" })), "198.51.100.9");
  assert.equal(clientIp(H({ "x-forwarded-for": "999.1.1.1" })), "");
  assert.equal(clientIp(H({ "x-real-ip": "2001:db8::1" })), "2001:db8::1");
  assert.equal(clientIp(H({})), "");
});

test("clientIp: proxy header only trusted with the right key", () => {
  const prev = process.env.JD_PROXY_KEY;
  process.env.JD_PROXY_KEY = "s3cret";
  try {
    const base = { "x-real-ip": "47.1.1.1", "x-jd-client-ip": "36.2.2.2" };
    assert.equal(clientIp(H({ ...base, "x-jd-proxy-key": "s3cret" })), "36.2.2.2");
    assert.equal(clientIp(H({ ...base, "x-jd-proxy-key": "wrong!" })), "47.1.1.1");
    assert.equal(clientIp(H(base)), "47.1.1.1");
    assert.equal(trustedProxyClientIp(H({ "x-jd-proxy-key": "s3cret", "x-jd-client-ip": "evil" })), null);
  } finally {
    if (prev === undefined) delete process.env.JD_PROXY_KEY;
    else process.env.JD_PROXY_KEY = prev;
  }
});

// --- F5-P1-01 JSON-LD -------------------------------------------------------
test("serializeJsonLd escapes script breakers but round-trips", () => {
  const data = { name: "a</script><script>alert(1)</script>", note: "x<!--y & z w " };
  const out = serializeJsonLd(data);
  assert.ok(!out.includes("<"), out);
  assert.ok(!out.includes(">"), out);
  assert.ok(!out.includes(" ") && !out.includes(" "));
  assert.deepEqual(JSON.parse(out), data);
});

// --- F5-P1-02 URL whitelist -------------------------------------------------
test("safeLinkHref allows http(s)/mailto/tel/relative only", () => {
  for (const ok of ["/en/products", "#faq", "https://jdradiator.com", "http://x.org/a", "mailto:a@b.com", "tel:+86123", "./a", "?q=1"]) {
    assert.equal(safeLinkHref(ok), ok, ok);
  }
  for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "java\nscript:alert(1)", " javascript:x", "data:text/html,x", "vbscript:x", "//evil.com", "/\\evil.com", "file:///etc/passwd", "products/x", ""]) {
    assert.equal(safeLinkHref(bad), null, JSON.stringify(bad));
  }
});

test("safeImageSrc allows http(s) and /paths only", () => {
  assert.equal(safeImageSrc("/assets/blog/a.jpg"), "/assets/blog/a.jpg");
  assert.equal(safeImageSrc("https://cdn.example.com/a.png"), "https://cdn.example.com/a.png");
  for (const bad of ["data:image/svg+xml,<svg>", "javascript:x", "//evil.com/a.png", "mailto:a@b", "a.png"]) {
    assert.equal(safeImageSrc(bad), null, bad);
  }
});

test("every existing blog link / image target passes the whitelist (no content change)", () => {
  const src = readFileSync(new URL("../lib/blog.ts", import.meta.url), "utf8");
  const links = [...src.matchAll(/(!?)\[[^\]]+\]\(([^)\s]+)\)/g)].filter((m) => !m[2].startsWith("${"));
  assert.ok(links.length > 100, `found ${links.length}`);
  for (const [, bang, url] of links) {
    const ok = bang ? safeImageSrc(url) : safeLinkHref(url);
    assert.equal(ok, url, url);
  }
});

// --- F5-P1-03 decode guard --------------------------------------------------
test("safeDecodeURIComponent never throws", () => {
  assert.equal(safeDecodeURIComponent("jd%2050"), "jd 50");
  assert.equal(safeDecodeURIComponent("%E0%A4%A"), null);
  assert.equal(safeDecodeURIComponent("100%"), null);
});

// --- F1-P1-09 / F1-P1-10 Umami proxy ---------------------------------------
test("resolveUmamiHost: https origin from env, else fallback", () => {
  const fb = "https://fallback.trycloudflare.com";
  assert.equal(resolveUmamiHost(undefined, fb), fb);
  assert.equal(resolveUmamiHost("  ", fb), fb);
  assert.equal(resolveUmamiHost("https://umami.example.com/", fb), "https://umami.example.com");
  assert.equal(resolveUmamiHost("http://umami.example.com", fb), fb);
  assert.equal(resolveUmamiHost("https://u:p@umami.example.com", fb), fb);
  assert.equal(resolveUmamiHost("not a url", fb), fb);
});

test("readBodyLimited caps body size", async () => {
  const mk = (body: string, headers: Record<string, string> = {}) =>
    new Request("https://x/api/send", { method: "POST", body, headers });
  assert.equal(await readBodyLimited(mk('{"a":1}'), 100), '{"a":1}');
  assert.equal(await readBodyLimited(mk("x".repeat(101)), 100), null);
  assert.equal(await readBodyLimited(mk("x", { "content-length": "5000" }), 100), null);
  assert.equal(await readBodyLimited(new Request("https://x/", { method: "POST" }), 100), "");
});
