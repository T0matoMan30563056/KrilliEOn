/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}', '../shared/**/*.js'],
  theme: {
    borderRadius: {
      none: '0px',
      sm: '0px',
      DEFAULT: '0px',
      md: '0px',
      lg: '0px',
      xl: '0px',
      '2xl': '0px',
      '3xl': '0px',
      full: '0px',
    },
    extend: {
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        display: ['"Press Start 2P"', '"Silkscreen"', 'monospace'],
        sans: ['"Silkscreen"', '"VT323"', 'monospace'],
        vt: ['"VT323"', 'monospace'],
        mono: ['"Press Start 2P"', 'monospace'],
      },
      colors: {
        abyss: {
          950: '#020813',
          900: '#061529',
          800: '#0b2442',
          700: '#103761',
        },
        eo: {
          coral: '#ff6b4a',
          glow: '#ffa38c',
        },
        bio: {
          cyan: '#00f5d4',
        },
      },
    },
  },
  plugins: [],
};
