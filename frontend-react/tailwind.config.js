/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Subtle Ocean-Teal Accent System
        ocean: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
          900: "#134e4a",
          950: "#042f2e",
        },
        // Strict specification theme tokens
        light: {
          bg: "#FFFFFF",
          sidebar: "#F9F9F9",
          text: "#202123",
          muted: "#6B7280",
          border: "#E5E7EB",
          input: "#F4F4F4",
        },
        dark: {
          bg: "#212121",
          sidebar: "#171717",
          text: "#ECECEC",
          muted: "#A1A1AA",
          border: "#353535",
          input: "#303030",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Inter",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Fira Code",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      maxWidth: {
        chat: "800px",
      },
    },
  },
  plugins: [],
}
