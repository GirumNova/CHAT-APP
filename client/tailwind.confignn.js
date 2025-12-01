/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Extend theme with your custom dark theme colors
      colors: {
        'bg-primary': '#0f0f1e',
        'bg-secondary': '#1a1a2e',
        'bg-tertiary': '#16213e',
        'bg-hover': '#2a2a3e',
        'text-primary': '#e4e4e7',
        'text-secondary': '#a1a1aa',
        'text-muted': '#71717a',
        'accent-primary': '#6366f1',
        'accent-hover': '#818cf8',
        'accent-secondary': '#8b5cf6',
        'border-color': '#27272a',
      },
    },
  },
  plugins: [],
}

