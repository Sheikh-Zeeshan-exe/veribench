/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'vb-bg': '#0a0a0f',
        'vb-card': '#111118',
        'vb-card-hover': '#16161f',
        'vb-border': '#2a2a3a',
        'vb-text': '#f0f0f5',
        'vb-text-secondary': '#8888aa',
        'vb-text-muted': '#555577',
        'vb-green': '#22d3a0',
        'vb-blue': '#60a5fa',
        'vb-red': '#f87171',
        'vb-yellow': '#fbbf24',
      },
      fontFamily: {
        'mono': ['JetBrains Mono', 'Courier New', 'monospace'],
        'heading': ['Sora', 'system-ui', 'sans-serif'],
        'body': ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
