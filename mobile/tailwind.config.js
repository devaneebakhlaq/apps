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
        primary: '#16A36A',
        secondary: '#E9F7EF',
        canvas: {
          light: '#F8FAFC',
          dark: '#101714',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#1A2520',
        },
        ink: {
          primary: '#17221D',
          muted: '#758078',
          light: '#F1F5F3',
          lightMuted: '#9BA8A1',
        },
      },
    },
  },
  plugins: [],
};
