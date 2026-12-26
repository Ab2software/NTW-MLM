/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          yellow: '#FACC15',
          gold: '#EAB308',
          black: '#0A0A0A',
        },
      },
    },
  },
  plugins: [],
};
