/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy editor palette (for backward compatibility)
        editor: {
          bg: 'var(--ctp-base)',
          sidebar: 'var(--ctp-mantle)',
          panel: 'var(--ctp-crust)',
          text: 'var(--ctp-text)',
          muted: 'var(--ctp-subtext0)',
          accent: 'var(--ctp-mauve)',
          'accent-hover': 'var(--ctp-lavender)',
        },
        // Catppuccin colors using CSS variables
        ctp: {
          rosewater: 'var(--ctp-rosewater)',
          flamingo: 'var(--ctp-flamingo)',
          pink: 'var(--ctp-pink)',
          mauve: 'var(--ctp-mauve)',
          red: 'var(--ctp-red)',
          maroon: 'var(--ctp-maroon)',
          peach: 'var(--ctp-peach)',
          yellow: 'var(--ctp-yellow)',
          green: 'var(--ctp-green)',
          teal: 'var(--ctp-teal)',
          sky: 'var(--ctp-sky)',
          sapphire: 'var(--ctp-sapphire)',
          blue: 'var(--ctp-blue)',
          lavender: 'var(--ctp-lavender)',
          text: 'var(--ctp-text)',
          subtext1: 'var(--ctp-subtext1)',
          subtext0: 'var(--ctp-subtext0)',
          overlay2: 'var(--ctp-overlay2)',
          overlay1: 'var(--ctp-overlay1)',
          overlay0: 'var(--ctp-overlay0)',
          surface2: 'var(--ctp-surface2)',
          surface1: 'var(--ctp-surface1)',
          surface0: 'var(--ctp-surface0)',
          base: 'var(--ctp-base)',
          mantle: 'var(--ctp-mantle)',
          crust: 'var(--ctp-crust)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
