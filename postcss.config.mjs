import path from "node:path";

const config = {
  plugins: {
    "@tailwindcss/postcss": {},
    // rgba() fallbacks for color-mix() opacity utilities (iOS/Safari < 16.2).
    // Absolute path: Turbopack resolves plugin names from .next/build, so anchor on cwd (= project root for next build/dev).
    [path.join(process.cwd(), "scripts/postcss/colormix-fallback.cjs")]: {},
  },
};

export default config;
