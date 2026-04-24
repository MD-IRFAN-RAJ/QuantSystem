/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#04060d',
        panel: '#0b1220',
        accent: '#00d4b6',
        caution: '#ffc857',
        danger: '#ff5c8a',
        surface: '#10131a',
        'surface-dim': '#10131a',
        'on-surface': '#e1e2eb'
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace']
      },
      boxShadow: {
        neon: '0 0 0 1px rgba(0, 212, 182, 0.2), 0 12px 40px rgba(0, 0, 0, 0.4)'
      }
    }
  },
  plugins: []
};
