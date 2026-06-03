import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "var(--bg)",
          elevated: "var(--bg-elevated)",
          overlay: "var(--bg-overlay)",
        },
        surface: {
          DEFAULT: "var(--surface)",
          hover: "var(--surface-hover)",
        },
        border: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        ink: {
          DEFAULT: "var(--text-primary)",
          dim: "var(--text-secondary)",
          mute: "var(--text-muted)",
          faint: "var(--text-faint)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          strong: "var(--accent-strong)",
          soft: "var(--accent-soft)",
        },
        good: "var(--success)",
        warn: "var(--warning)",
        bad: "var(--danger)",
        cool: "var(--signal-cool)",
        violet: "var(--signal-violet)",
      },
      fontFamily: {
        sans: ["Montserrat", "system-ui", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "monospace"],
        display: ["Montserrat", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        tightest: "-0.05em",
        editorial: "-0.035em",
        wide: "0.05em",
        wider: "0.16em",
      },
      borderRadius: {
        none: "0",
        sm: "6px",
        DEFAULT: "8px",
        md: "10px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
        "3xl": "26px",
      },
      boxShadow: {
        card: "0 1px 2px -1px rgba(16, 24, 40, 0.04), 0 2px 6px -1px rgba(16, 24, 40, 0.05), 0 0 0 1px rgba(16, 24, 40, 0.02)",
        "card-hover":
          "0 2px 4px -2px rgba(16, 24, 40, 0.06), 0 10px 24px -6px rgba(16, 24, 40, 0.12), 0 0 0 1px rgba(48, 128, 255, 0.12)",
        lifted:
          "0 12px 34px -10px rgba(16, 24, 40, 0.18), 0 2px 8px -2px rgba(16, 24, 40, 0.08)",
        glow: "0 0 0 1px rgba(48, 128, 255, 0.25), 0 8px 24px -8px rgba(48, 128, 255, 0.38)",
      },
    },
  },
  plugins: [],
};

export default config;
