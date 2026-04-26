/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          base: '#121414',
          surface: '#1A1C1C',
          elevated: '#1E2020',
          muted: '#282A2B',
          border: '#333535',
        },
        gold: {
          DEFAULT: '#E9C349',
          container: '#AF8D11',
          dim: '#8B7210',
        },
        text: {
          primary: '#E2E2E2',
          secondary: '#C4C7C7',
          muted: '#8E9192',
        },
      },
      fontFamily: {
        serif: ['Noto Serif', 'Georgia', 'serif'],
        sans: ['Epilogue', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
