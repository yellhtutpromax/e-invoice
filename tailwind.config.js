/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'theme-color': '#0080FF', // logo green original #1433d6
        'theme-secondary': '#0A2A4F'
      },
      width: {
        'theme-container': '80%',
        'mobile-container': '95%'
      },
      screens: {
        sm: '200px',       // Small starts at 640px
        md: '800px',       // Medium starts at 768px
        lg: '1500px',      // Large starts at 1024px
        // xl: '1500px',      // XL starts at 1280px
        '2xl': '1920px', // Add custom breakpoint
      },
      backgroundImage: {
        'custom-gradient': 'linear-gradient(180deg, rgba(255, 4, 60, 0.00) 0%, #2463EB 100%)',
        'custom-transparent': 'rgba(255, 255, 255, 0.30)'
      },
      textAlign: ['rtl'],
    },
  },
  plugins: [],
  variants: {
    extend: {
      textAlign: ['rtl'],
      animation: {
        fadeInUp: 'fadeInUp 0.6s ease-out forwards',
        fadeIn: 'fadeIn 0.4s ease-out',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
      }
    }
  }
}
