import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Brand palette
        canvas:    "#0D0F12",
        surface:   "#13161B",
        panel:     "#181C23",
        border:    "#252A35",
        muted:     "#3A4152",
        dim:       "#6B7280",
        // Accent
        cyan:      "#00E5CC",
        "cyan-dim":"#00B5A0",
        // Signal colors
        disruption:"#FF4444",
        warning:   "#F59E0B",
        healthy:   "#22C55E",
        neutral:   "#8B9CB8",
      },
      fontFamily: {
        mono: ["var(--font-ibm-plex-mono)", "ui-monospace", "monospace"],
        sans: ["var(--font-dm-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        "flow-dash": {
          "0%":   { strokeDashoffset: "100" },
          "100%": { strokeDashoffset: "0" },
        },
        "pulse-ring": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%":       { opacity: "0.5", transform: "scale(1.15)" },
        },
        "slide-in-right": {
          "0%":   { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)",    opacity: "1" },
        },
        "fade-up": {
          "0%":   { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "flow-dash":      "flow-dash 1.5s linear infinite",
        "pulse-ring":     "pulse-ring 2s ease-in-out infinite",
        "slide-in-right": "slide-in-right 0.3s ease-out",
        "fade-up":        "fade-up 0.4s ease-out",
      },
    },
  },
  plugins: [],
};
export default config;
