import type { Config } from "tailwindcss";

// Every color is a CSS variable set per theme in globals.css.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        page: token("page"),
        surface: token("surface"),
        raised: token("raised"),
        fg: token("fg"),
        "fg-2": token("fg-2"),
        "fg-3": token("fg-3"),
        accent: token("accent"),
        "on-accent": token("on-accent"),
        danger: token("danger"),
        warn: token("warn"),
        ok: token("ok"),
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
