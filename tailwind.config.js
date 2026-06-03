/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./screens/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Black & Gold Brand Theme
        primary: {
          50: '#fef9e7',
          100: '#fdf3ce',
          200: '#fbe79d',
          300: '#f9db6c',
          400: '#e8c968',
          500: '#D4AF37',  // Main Gold
          600: '#B8941F',  // Dark Gold
          700: '#9a7a19',
          800: '#7d6114',
          900: '#5f4910',
        },
        gold: {
          light: '#E8C968',
          DEFAULT: '#D4AF37',
          dark: '#B8941F',
        },
        black: {
          DEFAULT: '#000000',
          light: '#1a1a1a',
          lighter: '#262626',
        },
        // Status colors for service calls
        status: {
          urgent: '#ef4444',    // Red
          pending: '#D4AF37',   // Gold
          active: '#10b981',    // Green
          completed: '#6b7280', // Gray
        }
      },
      spacing: {
        // Fire-Boltt Dream optimized spacing (in dp)
        'safe': '16px',        // Screen margins
        'touch': '48px',       // Minimum touch target
        'touch-lg': '56px',    // Optimal touch target
        'item': '64px',        // List item height
        'header': '56px',      // Header height
        'icon-sm': '24px',     // Small icons
        'icon-md': '32px',     // Medium icons
        'icon-lg': '48px',     // Large icons
      },
      width: {
        'watch': '206px',      // Watch width in dp
        'usable': '174px',     // Usable width (with margins)
      },
      height: {
        'watch': '249px',      // Watch height in dp
        'touch': '48px',       // Touch target
        'touch-lg': '56px',    // Large touch target
        'item': '64px',        // List item
      },
      maxWidth: {
        'watch': '190px',      // Max content width
      },
      borderRadius: {
        'watch': '24px',       // Corner safe zone radius
      },
      fontSize: {
        'xs': '10px',          // Labels
        'sm': '12px',          // Secondary
        'base': '14px',        // Body
        'lg': '16px',          // Emphasis
        'xl': '18px',          // Headers
        '2xl': '20px',         // Titles
      },
    },
  },
  plugins: [],
}

