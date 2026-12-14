/**
 * PostCSS plugin: rgba() fallbacks for Tailwind v4 opacity modifiers on old Safari (<16.2).
 *
 * Tailwind emits `.x\/30{prop:var(--c)} @supports (color:color-mix(in lab,red,red)){.x\/30{prop:color-mix(in oklab, var(--c) 30%, transparent)}}`.
 * Browsers without color-mix() get the fully opaque base color (e.g. solid orange icon tiles).
 * For every such declaration whose variable resolves to a hex value (from :root or @theme / :root,:host),
 * we insert `.x\/30{prop:rgba(r,g,b,.3)}` right before the @supports block. Modern browsers still use color-mix.
 */
const HEX = /^#([0-9a-f]{3,8})$/i;
const MIX = /color-mix\(in oklab,\s*var\((--[\w-]+)\)\s+([\d.]+)%,\s*transparent\)/g;

function hexToRgb(hex) {
  let h = hex.slice(1);
  if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const plugin = () => ({
  postcssPlugin: "colormix-fallback",
  OnceExit(root, { postcss }) {
    const vars = {};
    root.walkRules((rule) => {
      if (!/(^|,)\s*(:root|:host)\b/.test(rule.selector)) return;
      rule.walkDecls(/^--/, (d) => {
        const v = d.value.trim();
        if (HEX.test(v) && !vars[d.prop]) vars[d.prop] = v; // first (hex) definition wins; later lab() overrides are inside @supports
      });
    });
    const missing = new Set();
    let added = 0;
    root.walkAtRules("supports", (at) => {
      if (!/color-mix/.test(at.params)) return;
      const fallbacks = [];
      at.each((rule) => {
        if (rule.type !== "rule") return;
        const decls = [];
        rule.walkDecls((d) => {
          if (!d.value.includes("color-mix(")) return;
          let ok = true;
          const value = d.value.replace(MIX, (_, v, pct) => {
            const hex = vars[v];
            if (!hex) { ok = false; missing.add(v); return _; }
            const [r, g, b] = hexToRgb(hex);
            return `rgba(${r}, ${g}, ${b}, ${+(parseFloat(pct) / 100).toFixed(4)})`;
          });
          if (ok && !value.includes("color-mix(")) decls.push(postcss.decl({ prop: d.prop, value, important: d.important }));
        });
        if (decls.length) fallbacks.push(postcss.rule({ selector: rule.selector, nodes: decls }));
      });
      if (fallbacks.length) { at.before(fallbacks); added += fallbacks.length; }
    });
    // Gradients: Tailwind sets --tw-gradient-position:"to right in oklab". The "in <colorspace>"
    // interpolation hint is Safari 16.2+; older Safari drops the whole background-image.
    // Emit the plain direction by default and restore "in oklab" behind @supports.
    let grads = 0;
    root.walkDecls("--tw-gradient-position", (d) => {
      const m = d.value.match(/^(.*?)\s+in\s+oklab$/);
      if (!m || d.parent.type !== "rule") return;
      const rule = d.parent;
      if (rule.parent && rule.parent.type === "atrule" && /gradient\(in /.test(rule.parent.params)) return;
      d.value = m[1];
      const sup = postcss.atRule({ name: "supports", params: "(background-image:linear-gradient(in lab, red, red))" });
      sup.append(postcss.rule({ selector: rule.selector, nodes: [postcss.decl({ prop: d.prop, value: `${m[1]} in oklab` })] }));
      rule.after(sup);
      grads++;
    });
    if (process.env.COLORMIX_FALLBACK_DEBUG) {
      console.log(`[colormix-fallback] vars=${Object.keys(vars).length} rules=${added} gradients=${grads} unresolved=${[...missing].join(",") || "none"}`);
    }
  },
});
plugin.postcss = true;
module.exports = plugin;
