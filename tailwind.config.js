/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        noor: {
          background: '#F4EFE1',
          surface: {
            DEFAULT: '#FCF8EE',
            remembrance: '#FFF6E7',
            'remembrance-hover': '#FCF0DB',
            badge: '#F5E7CC',
          },
          card: '#FFFDFA',
          'card-hover': '#F5F1E8',
          input: '#F4EFE4',
          border: {
            DEFAULT: '#DDD0BA',
            button: '#CBB99E',
            accent: '#B56E3B',
          },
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
            hero: '#B0C972',
            'hero-hover': '#A8C268',
            'active-border': '#8C9E64',
            progress: '#506428',
            'progress-track': '#DED7C5',
          },
          amber: {
            DEFAULT: '#FEC868',
            hover: '#F5B94E',
            terracotta: '#FDA769',
          },
          gold: {
            light: '#FEC868',
            DEFAULT: '#B8862D',
            dark: '#8C641E',
          },
          ink: {
            primary: '#473C33',
            secondary: '#635447',
            deep: '#3B3129',
            slash: '#806E57',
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
        card: '0 4px 14px rgba(71, 60, 51, 0.06)',
        'card-hover': '0 14px 30px rgba(71, 60, 51, 0.11)',
        gold: '0 8px 24px rgba(254, 200, 104, 0.22)',
        'gold-sm': '0 2px 10px rgba(71, 60, 51, 0.06)',
      },
    },
  },
  plugins: [],
};
