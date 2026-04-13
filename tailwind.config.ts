import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#081018",
        steel: "#0f1c29",
        mist: "#9db0c3",
        ember: "#f2994a",
        signal: "#6dd3ff",
        hold: "#b7f171",
      },
      boxShadow: {
        panel: "0 24px 80px rgba(0, 0, 0, 0.35)",
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "ui-sans-serif", "system-ui"],
        display: ["'Cormorant Garamond'", "ui-serif", "Georgia"],
      },
    },
  },
  plugins: [],
} satisfies Config;
