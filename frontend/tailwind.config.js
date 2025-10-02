/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
          sans: ["Chakra Petch", "sans-serif"],
    thai: ["Chakra Petch", "sans-serif"], 
      },
      colors: {
        primary: {
          DEFAULT: "#ef4444",
        },
        secondary: {
          DEFAULT: "#000000",
        },
      },
    },
  },
  plugins: [],
};
