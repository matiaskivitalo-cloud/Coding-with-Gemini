/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        atlas: {
          bg: '#0b1220',
          slate: '#0f172a',
          panel: 'rgba(15, 23, 42, 0.78)',
          border: 'rgba(148, 163, 184, 0.22)',
          cyan: '#22d3ee',
          amber: '#f59e0b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glass: '0 12px 36px rgba(2, 6, 23, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        'glow-cyan': '0 0 22px rgba(34, 211, 238, 0.28), 0 12px 32px rgba(2, 6, 23, 0.7)',
        'glow-amber': '0 0 22px rgba(245, 158, 11, 0.26), 0 12px 32px rgba(2, 6, 23, 0.7)',
      },
    },
  },
  plugins: [],
};
