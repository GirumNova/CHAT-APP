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
        /* App Backgrounds */
        'bg-primary': '#1C1E21',     // Whole app background
        'bg-secondary': '#282B2E',   // Panels, chat list, inputs
        'bg-tertiary': '#2F3336',    // Headers, toolbars
        'bg-hover': '#34383C',       // Hover states

        /* Text */
        'text-primary': '#FFFFFF',  // Main content
        'text-secondary': '#D1D5DB',// Secondary text
        'text-muted': '#A0A3A6',    // Timestamps, placeholders

        /* Accent */
        'accent-primary': '#00A3FF', // Send button, links, focus
        'accent-hover': '#0090E6',
        'accent-secondary': '#4DAEFF',

        /* Borders */
        'border-color': '#2F3336',
      },
    },
  },
  plugins: [],
}

