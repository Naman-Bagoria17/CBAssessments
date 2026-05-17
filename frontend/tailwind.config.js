/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cbRed: '#d32f2f',
        cbGreen: '#2e7d32',
        cbBeige: '#f5f5dc',
        cbDark: '#1a1a1a',
        cbLight: '#ffffff',
      },
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
