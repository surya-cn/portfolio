import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: {
          primary: "var(--bg-primary)",
          secondary: "var(--bg-secondary)",
          card: "var(--bg-card)",
        },
        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
        },
        accent: {
          cyan: "var(--accent-cyan)",
          purple: "var(--accent-purple)",
          yellow: "var(--accent-yellow)",
        },
        border: {
          DEFAULT: "var(--border)",
          glow: "var(--border-glow)",
        },
      },
      fontFamily: {
        heading: ["var(--font-press-start)", "cursive", "sans-serif"],
        mono: ["var(--font-vt323)", "monospace"],
        // Production portfolio (scoped via .site-root): Sora display, Figtree text, Martian Mono data
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        site: ["var(--font-text)", "ui-sans-serif", "system-ui", "sans-serif"],
        "site-mono": ["var(--font-data)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        'pixel': '4px 4px 0px 0px var(--accent-purple)',
        'pixel-hover': '6px 6px 0px 0px var(--accent-purple)',
        'pixel-yellow': '4px 4px 0px 0px var(--accent-yellow)',
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;
