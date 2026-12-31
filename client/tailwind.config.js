/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        paper: '#F7F5F0',
        sand: '#EFECE4',
        pine: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          600: '#15803D',
          700: '#166534',
          800: '#14532D',
          900: '#0D3B20',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(28, 25, 23, 0.04)',
        modal: '0 24px 48px -12px rgba(28, 25, 23, 0.22)',
      },
    },
  },
  plugins: [],
};
