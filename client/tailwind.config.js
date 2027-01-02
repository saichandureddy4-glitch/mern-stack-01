/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          50: '#f7f3ff',
          100: '#efe8ff',
          200: '#e1d4ff',
          400: '#9a7def',
          600: '#6745d9',
          700: '#5533bc',
          800: '#45258f',
        },
        stone: {
          50: '#f9f8fc',
          100: '#f2eff7',
          200: '#e7e2ef',
          300: '#d9d2e5',
          400: '#a39ab5',
          500: '#797088',
          600: '#665d77',
          700: '#534963',
          800: '#393047',
          900: '#211832',
        },
      },
      boxShadow: {
        card: '0 2px 4px rgba(39, 22, 71, 0.025)',
        modal: '0 22px 52px -14px rgba(39, 22, 71, 0.25)',
      },
    },
  },
  plugins: [],
};
