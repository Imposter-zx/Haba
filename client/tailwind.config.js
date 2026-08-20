/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        haba: {
          terracotta: '#E76F51',
          sand: '#F4A261',
          saffron: '#E9C46A',
          teal: '#2A9D8F',
          indigo: '#264653',
          majorelle: '#1D3557',
          gold: '#FFD166',
          ruby: '#E63946'
        }
      },
      fontFamily: {
        display: ['Cinzel', 'Trajan Pro', 'serif', 'sans-serif'],
        game: ['Montserrat', 'system-ui', 'sans-serif']
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(231, 111, 81, 0.6)' },
          '50%': { boxShadow: '0 0 30px rgba(230, 57, 70, 0.95)' }
        },
        heartbeat: {
          '0%, 100%': { transform: 'scale(1)' },
          '15%': { transform: 'scale(1.15)' },
          '30%': { transform: 'scale(1)' },
          '45%': { transform: 'scale(1.25)' }
        }
      },
      animation: {
        'pulse-glow': 'pulseGlow 1.5s infinite ease-in-out',
        'heartbeat': 'heartbeat 0.8s infinite ease-in-out'
      }
    },
  },
  plugins: [],
}
