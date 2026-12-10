/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        noor: {
          background: '#080808',
          surface: '#141414',
          card: '#1B1B1B',
          'card-hover': '#232323',
          border: '#2A2A2A',
          gold: {
            light: '#E2C98E',
            DEFAULT: '#C6A15B',
            dark: '#9A7B3F',
          },
          ink: {
            primary: '#F5F1E8',
            secondary: '#A7A29A',
          },
          success: '#5FA97F',
          warning: '#D9A441',
          error: '#C75C5C',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        arabic: ['"Noto Naskh Arabic"', 'Amiri', 'serif'],
      },
      boxShadow: {
        gold: '0 0 24px rgba(198, 161, 91, 0.15)',
        'gold-sm': '0 0 12px rgba(198, 161, 91, 0.12)',
      },
    },
  },
  plugins: [],
};
