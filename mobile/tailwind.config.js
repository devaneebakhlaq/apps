/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#10B981',
        primaryBright: '#34D399',
        secondary: '#D1FAE5',
        canvas: {
          light: '#EEF5F2',
          dark: '#05090A',
        },
        surface: {
          light: 'rgba(255,255,255,0.62)',
          dark: 'rgba(255,255,255,0.06)',
        },
        ink: {
          primary: '#0B1F17',
          muted: 'rgba(11,31,23,0.58)',
          light: '#F2FBF7',
          lightMuted: 'rgba(226,240,234,0.58)',
        },
      },
      fontFamily: {
        sora: ['Sora_700Bold'],
        'sora-semibold': ['Sora_600SemiBold'],
        jakarta: ['PlusJakartaSans_400Regular'],
        'jakarta-medium': ['PlusJakartaSans_500Medium'],
        'jakarta-semibold': ['PlusJakartaSans_600SemiBold'],
        'jakarta-bold': ['PlusJakartaSans_700Bold'],
      },
    },
  },
  plugins: [],
};
