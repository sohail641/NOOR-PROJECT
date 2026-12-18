/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        noor: {
          background: '#F4EFE1',
          surface: '#FCF8EE',
          card: '#FFFDFA',
          'card-hover': '#F5F1E8',
          input: '#F4EFE4',
          border: '#DDD0BA',
          sidebar: {
            DEFAULT: '#473C33',
            border: '#645447',
            muted: '#E0D0BA',
            light: '#FBF4E6',
          },
          olive: {
            DEFAULT: '#ABC270',
            soft: '#ECF0DB',
            dark: '#8AA44C',
          },
          amber: {
            DEFAULT: '#FEC868',
            hover: '#F5B94E',
          },
          gold: {
            light: '#FEC868',
            DEFAULT: '#B8862D',
            dark: '#8C641E',
          },
          ink: {
            primary: '#473C33',
            secondary: '#635447',
          },
          success: '#4F7A46',
          warning: '#C98A2C',
          error: '#B54B4B',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        arabic: ['"Noto Naskh Arabic"', 'Amiri', 'serif'],
      },
      boxShadow: {
        card: '0 2px 10px rgba(71, 60, 51, 0.04)',
        'card-hover': '0 8px 20px rgba(71, 60, 51, 0.08)',
        gold: '0 8px 24px rgba(254, 200, 104, 0.22)',
        'gold-sm': '0 2px 10px rgba(71, 60, 51, 0.06)',
      },
    },
  },
  plugins: [],
};
