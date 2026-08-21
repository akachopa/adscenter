/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["Outfit", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          950: "#070908",
          900: "#0c1110",
          800: "#141a18",
          700: "#1c2421",
          600: "#2a3531",
        },
        lime: {
          300: "#e2f99a",
          400: "#c8f542",
          500: "#b4e21a",
        },
        clay: {
          400: "#e8a87c",
          500: "#d4895a",
        },
      },
      boxShadow: {
        glow: "0 0 40px rgba(200,245,66,0.12)",
      },
    },
  },
  plugins: [],
};
