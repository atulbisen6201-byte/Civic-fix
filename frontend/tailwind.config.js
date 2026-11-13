/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0f5f7',
          100: '#dce7ea',
          200: '#b9cfd4',
          300: '#92b4bc',
          400: '#6f959c',
          500: '#577877', // Secondary Accent Muted Teal
          600: '#416669',
          700: '#335c5f',
          800: '#295255', // Brand Primary Deep Teal
          900: '#1e3e40',
          950: '#112324',
        },
        navy: {
          50: '#f0f5f7',
          100: '#e2ebed',
          200: '#c5d7db',
          300: '#a2bec4',
          400: '#7e9fa6',
          500: '#577877',
          600: '#3d5958',
          700: '#2b4240',
          800: '#1f3330',
          900: '#162623', // Primary Typography
          950: '#0c1715',
        },
        teal: {
          DEFAULT: '#295255',
          primary: '#295255',
          accent: '#577877',
          muted: '#577877',
          light: '#F0F5F7',
          dark: '#162623',
        },
        surface: {
          DEFAULT: '#ffffff', // White for cards
          card: '#ffffff',
          soft: '#F0F5F7',    // Light background for page surfaces
          muted: '#E6EFF2',
          lightGreen: '#f0f5f7',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        inter: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(15, 23, 42, 0.05)',
        'card': '0 4px 6px -1px rgba(15, 23, 42, 0.06), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        'elevated': '0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      }
    },
  },
  plugins: [],
}
