import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#09090f",
        panel: "#141424",
        muted: "#1d1d33",
        accent: "#6d5efc"
      },
      boxShadow: {
        glow: "0 0 24px rgba(109, 94, 252, 0.35)"
      }
    }
  },
  plugins: []
};

export default config;
