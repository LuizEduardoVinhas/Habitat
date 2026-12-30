/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          100: '#dcebe1',
          600: '#33704d',
          700: '#24583b',
          800: '#1b452e',
        },
        sand: {
          50: '#f7f8f3',
        },
      },
      boxShadow: {
        card: '0 20px 60px -32px rgb(23 33 27 / 0.3)',
      },
    },
  },
  plugins: [],
}
