/** @type {import('tailwindcss').Config} */

// Tokens oficiais da identidade visual do Habitat (docs/visual-identity.md).
// `colors` substitui a paleta padrão do Tailwind de propósito: qualquer cor fora destes
// tokens não gera CSS, evitando cor solta nos componentes.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      nature: {
        botanic: '#1E4D3B',
        amber: '#D8AC3D',
      },
      languages: {
        navy: '#365B63',
      },
      humanities: {
        terracotta: '#A85F3B',
      },
      boutique: {
        bg: '#FBF7EF',
        text: '#24362F',
      },
      botanic: {
        soft: '#E1EDE6',
      },
      amber: {
        soft: '#F6EFD9',
        ink: '#8A6A14',
      },
      navy: {
        soft: '#E8EDF4',
      },
      terracotta: {
        soft: '#F6EAE4',
      },
      danger: {
        soft: '#F6E1E1',
        ink: '#9B2C2C',
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        display: ['"Lexend Variable"', 'Lexend', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(36 54 47 / 0.05), 0 10px 28px -14px rgb(36 54 47 / 0.14)',
        lift: '0 2px 6px rgb(36 54 47 / 0.06), 0 18px 36px -16px rgb(36 54 47 / 0.2)',
      },
      keyframes: {
        enter: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        enter: 'enter 180ms ease-out both',
      },
    },
  },
  plugins: [],
}
