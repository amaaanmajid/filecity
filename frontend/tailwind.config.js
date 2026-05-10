/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        city: {
          bg: '#0a0a0f',
          panel: '#111118',
          border: '#1e1e2e',
          accent: '#6366f1',
          muted: '#4b5563',
        },
      },
    },
  },
  plugins: [],
}
