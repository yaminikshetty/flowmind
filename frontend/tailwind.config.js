/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: "#09090b",
        foreground: "#fafafa",
        card: {
          DEFAULT: "#18181b",
          foreground: "#fafafa"
        },
        popover: {
          DEFAULT: "#09090b",
          foreground: "#fafafa"
        },
        primary: {
          DEFAULT: "#6366f1", // indigo accent
          foreground: "#ffffff"
        },
        secondary: {
          DEFAULT: "#27272a",
          foreground: "#fafafa"
        },
        muted: {
          DEFAULT: "#27272a",
          foreground: "#a1a1aa"
        },
        accent: {
          DEFAULT: "#8b5cf6", // violet accent
          foreground: "#fafafa"
        },
        border: "#27272a",
        input: "#27272a",
        ring: "#d4d4d8",
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
