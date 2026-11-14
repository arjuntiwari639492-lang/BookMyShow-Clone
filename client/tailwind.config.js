/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff1f2',
          100: '#ffe4e6',
          500: '#f84464', // BookMyShow iconic pinkish-red
          600: '#e0284b',
          700: '#c41d3d',
          800: '#9f1a35',
        },
        darkNav: {
          800: '#333545',
          900: '#22243a',
        },
        subnav: '#1f2533',
        premier: {
          800: '#2b3147',
          900: '#1a1a24',
        },
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
