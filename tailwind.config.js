import tailwindcssAnimate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],

  theme: {
    extend: {
      fontFamily: {
        sans: ["Geist Variable", "Kantumruy Pro Variable", "Kantumruy Pro", "Battambang", "Siemreap", "Suwannaphum", "sans-serif"], 
        khmer: ["Kantumruy Pro Variable", "Kantumruy Pro", "Battambang", "Siemreap", "Suwannaphum", "sans-serif"],  
      },
      lineHeight: {
        "khmer": "1.9",       
        "khmer-heading": "2", 
      },
      fontSize: {
        base: 'var(--app-font-size)',
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '500',
        bold: '600',
        extrabold: '600',
        black: '700',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      // បន្ថែម Keyframes និង Animation សម្រាប់អក្សររត់នៅទីនេះ
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'marquee-reverse': {
          '0%': { transform: 'translateX(-50%)' },
          '100%': { transform: 'translateX(0%)' },
        },
      },
      animation: {
        marquee: 'marquee 8s linear infinite',
        'marquee-reverse': 'marquee-reverse 8s linear infinite',
      },
      colors: {
        brand: {
          navy: '#0B132B',
          gold: '#D4AF37',
          silver: '#94A3B8',
        },
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)'
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)'
        },
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)'
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)'
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)'
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)'
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)'
        },
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        chart: {
          '1': 'var(--chart-1)',
          '2': 'var(--chart-2)',
          '3': 'var(--chart-3)',
          '4': 'var(--chart-4)',
          '5': 'var(--chart-5)'
        }
      }
    },
  },

  plugins: [tailwindcssAnimate],
};