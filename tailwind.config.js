/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: '#000000',
        paper: '#ffffff',
        fog: '#f5f5f7',
        accent: '#2997ff',
        tangerine: '#ff7700',
        graphite: '#6e6e73',
        slate: '#1d1d1f',
        border: '#d2d2d7',
      },
      fontFamily: {
        sans: ['"SF Pro Text"', '"SF Pro Display"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 15px 45px rgba(15, 23, 42, 0.08)',
        glow: '0 20px 60px rgba(41, 151, 255, 0.25)',
      },
      borderRadius: {
        brand: '24px',
      },
    },
  },
  plugins: [],
}
