/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#D12026',
        dark: {
          bg: '#121212',
          nav: '#2F343F',
        },
        light: {
          footer: '#F9F9F9',
        },
        gray: {
          text: '#555555',
          subtitle: '#515151',
          border: '#E2E2E2',
        },
      },
      fontFamily: {
        sans: ['SolaimanLipi', 'Hind Siliguri', 'Noto Sans Bengali', 'Inter', 'sans-serif'],
        bengali: ['SolaimanLipi', 'SutonnyMJ', 'GolestaBorno', 'BenSenHandwriting', 'sans-serif'],
        display: ['Raleway', 'AnekBangla', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        marquee: 'marquee 25s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
}
