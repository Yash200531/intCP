import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: {
          DEFAULT: 'var(--primary)',
          focus: 'var(--primary-focus)',
          'on-dark': 'var(--primary-on-dark)',
        },
        ink: {
          DEFAULT: 'var(--ink)',
          'muted-80': 'var(--ink-muted-80)',
          'muted-48': 'var(--ink-muted-48)',
        },
        canvas: {
          DEFAULT: 'var(--canvas)',
          parchment: 'var(--canvas-parchment)',
        },
        surface: {
          pearl: 'var(--surface-pearl)',
          'tile-1': 'var(--surface-tile-1)',
          'tile-2': 'var(--surface-tile-2)',
          'tile-3': 'var(--surface-tile-3)',
          black: 'var(--surface-black)',
        },
        'on-primary': 'var(--on-primary)',
        'on-dark': 'var(--on-dark)',
        'body-muted': 'var(--body-muted)',
        divider: {
          soft: 'var(--divider-soft)',
        },
        hairline: 'var(--hairline)',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        text: ['var(--font-text)'],
        mono: ['var(--font-mono)'],
        fragment: ['var(--font-fragment)', 'var(--font-mono)'],
      },
      borderRadius: {
        none: 'var(--radius-none)',
        xs: 'var(--radius-xs)',
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        pill: 'var(--radius-pill)',
        full: 'var(--radius-full)',
      },
      spacing: {
        xxs: 'var(--space-xxs)',
        xs: 'var(--space-xs)',
        sm: 'var(--space-sm)',
        md: 'var(--space-md)',
        lg: 'var(--space-lg)',
        xl: 'var(--space-xl)',
        xxl: 'var(--space-xxl)',
        section: 'var(--space-section)',
      },
      maxWidth: {
        container: 'var(--container-max)',
        wide: 'var(--container-wide)',
      },
      boxShadow: {
        product: 'var(--shadow-product)',
      },
    },
  },
  plugins: [],
};

export default config;
