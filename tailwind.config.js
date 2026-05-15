/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f3f8f4',
          100: '#e2efe4',
          500: '#2f6b3d',
          700: '#1f4a2a'
        }
      }
    }
  },
  plugins: []
};
