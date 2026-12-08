/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#172033",
        muted: "#748097",
        brand: {
          50: "#eff2ff",
          100: "#e1e7ff",
          500: "#6658e8",
          600: "#5546d8",
          700: "#4638b8",
        },
      },
      boxShadow: {
        soft: "0 18px 55px rgba(29, 42, 75, 0.08)",
      },
    },
  },
  plugins: [],
};
