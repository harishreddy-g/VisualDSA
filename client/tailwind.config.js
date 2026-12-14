/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Existing utilities use slate for surfaces and cyan for the primary accent.
      // Keep success, warning, and error colors independent of the brand palette.
      colors: {
        slate: {
          50: '#faf9ff', 100: '#f6f3ff', 200: '#e7e3f5', 300: '#d5d0e8',
          400: '#b3aecb', 500: '#9790b2', 600: '#72698f', 700: '#4a4166',
          800: '#332d4b', 900: '#171429', 950: '#0b0916',
        },
        cyan: {
          50: '#faf6ff', 100: '#f1e4ff', 200: '#e3c4ff', 300: '#d4abff',
          400: '#bf90fa', 500: '#ac77f3', 600: '#8c51dc', 700: '#693ab8',
          800: '#4d2c89', 900: '#352259', 950: '#201236',
        },
      },
    },
  },
  plugins: [],
};
