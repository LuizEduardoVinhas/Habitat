/** @type {import('tailwindcss').Config} */

// Tokens de identidade visual do Habitat: único lugar com valores de cor, raio e sombra.
// `colors` substitui a paleta padrão do Tailwind de propósito: classe de cor fora destes
// tokens (ex.: slate-500, red-700) não gera CSS, então não há como usar cor solta.
// Contrastes AA conferidos em docs de validação do pedaço (texto >= 4.5:1, bordas de campo >= 3:1).
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',
      // Verde profundo: cor principal, estrutura e navegação.
      brand: {
        50: '#eef5f0',
        100: '#d8eadf',
        200: '#b3d4c0',
        300: '#7fb397',
        600: '#2c6847',
        700: '#20553a',
        800: '#18432d',
        900: '#0f2e1f',
      },
      // Acento quente (terracota/coral): ação principal.
      accent: {
        50: '#fff3ed',
        100: '#ffe2d3',
        400: '#f08a5d',
        700: '#a8431a',
        800: '#873616',
      },
      // Âmbar: pendente/atenção.
      amber: {
        100: '#fdedc4',
        800: '#6e4700',
      },
      // Fundo claro quente.
      canvas: '#faf6f0',
      // Grafite: texto, bordas e neutros.
      ink: {
        50: '#f3f1ee',
        100: '#e9e5df',
        200: '#d9d3ca',
        400: '#8c8880',
        500: '#5e6369',
        700: '#3b4046',
        900: '#23272b',
      },
      danger: {
        50: '#fdf0ef',
        600: '#b3261e',
        700: '#8f1f19',
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        display: ['"Fraunces Variable"', 'Fraunces', 'Georgia', 'ui-serif', 'serif'],
      },
      borderRadius: {
        control: '0.875rem',
        card: '1.25rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(35 39 43 / 0.04), 0 10px 30px -14px rgb(35 39 43 / 0.16)',
        lift: '0 2px 4px rgb(35 39 43 / 0.05), 0 18px 40px -16px rgb(35 39 43 / 0.22)',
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
