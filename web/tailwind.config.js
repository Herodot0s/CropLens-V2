const plugin = require('tailwindcss/plugin');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1200px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Botanical tokens for crop foliage and agricultural context
        botanical: {
          chlorophyll: "hsl(var(--botanical-chlorophyll))",
          foliar: "hsl(var(--botanical-foliar))",
          sprout: "hsl(var(--botanical-sprout))",
          canopy: "hsl(var(--botanical-canopy))",
          amber: "hsl(var(--botanical-amber))",
          soil: "hsl(var(--botanical-soil))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
        },
        // CropLens Redwood Botanical System Tokens (DESIGN.md)
        // 6-Rung Botanical Neutral Ladder with RGB Channel Alpha Support
        canvas: {
          DEFAULT: "rgb(var(--canvas-rgb, 255 255 255) / <alpha-value>)",
          soft: "rgb(var(--canvas-soft-rgb, 250 249 245) / <alpha-value>)",
          tint: "rgb(var(--canvas-tint-rgb, 244 243 236) / <alpha-value>)",
          warm: "rgb(var(--canvas-warm-rgb, 236 233 223) / <alpha-value>)",
        },
        "canvas-soft": "rgb(var(--canvas-soft-rgb, 250 249 245) / <alpha-value>)",
        "canvas-tint": "rgb(var(--canvas-tint-rgb, 244 243 236) / <alpha-value>)",
        "canvas-warm": "rgb(var(--canvas-warm-rgb, 236 233 223) / <alpha-value>)",
        hairline: "rgb(var(--hairline-rgb, 207 202 191) / <alpha-value>)",
        divider: "rgb(var(--divider-rgb, 213 208 197) / <alpha-value>)",
        "field-border": "rgb(var(--field-border-rgb, 184 179 167) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--ink-rgb, 20 24 19) / <alpha-value>)",
          deep: "rgb(var(--ink-deep-rgb, 27 33 26) / <alpha-value>)",
        },
        "ink-deep": "rgb(var(--ink-deep-rgb, 27 33 26) / <alpha-value>)",

        // Brand Mark (QCU Leaf Green) & Action Charcoal (Primary / Pressed / On-Primary)
        "brand-mark": "rgb(var(--brand-mark-rgb, 21 128 61) / <alpha-value>)",
        "mast-forest": "rgb(var(--mast-forest-rgb, 20 66 34) / <alpha-value>)",
        "mast-cta": "rgb(var(--mast-cta-rgb, 254 240 138) / <alpha-value>)",
        "mast-cta-hover": "rgb(var(--mast-cta-hover-rgb, 254 249 195) / <alpha-value>)",
        "action-charcoal": {
          DEFAULT: "rgb(var(--action-charcoal-rgb, 42 46 42) / <alpha-value>)",
          primary: "rgb(var(--action-charcoal-rgb, 42 46 42) / <alpha-value>)",
          pressed: "rgb(var(--primary-pressed-rgb, 62 68 62) / <alpha-value>)",
          "primary-pressed": "rgb(var(--primary-pressed-rgb, 62 68 62) / <alpha-value>)",
          foreground: "rgb(var(--on-primary-rgb, 255 255 255) / <alpha-value>)",
          "on-primary": "rgb(var(--on-primary-rgb, 255 255 255) / <alpha-value>)",
        },
        "primary-pressed": "rgb(var(--primary-pressed-rgb, 62 68 62) / <alpha-value>)",
        "on-primary": "rgb(var(--on-primary-rgb, 255 255 255) / <alpha-value>)",

        // Accents & Band Colors
        "accent-gold": {
          DEFAULT: "rgb(var(--accent-gold-rgb, 240 204 113) / <alpha-value>)",
          soft: "rgb(var(--accent-gold-soft-rgb, 247 224 161) / <alpha-value>)",
        },
        "accent-gold-soft": "rgb(var(--accent-gold-soft-rgb, 247 224 161) / <alpha-value>)",
        "band-forest": "rgb(var(--band-forest-rgb, 44 72 52) / <alpha-value>)",
        "band-teal": "rgb(var(--band-teal-rgb, 214 229 219) / <alpha-value>)",

        // Semantic Roles
        link: "rgb(var(--link-rgb, 27 110 78) / <alpha-value>)",
        focus: "rgb(var(--focus-rgb, 27 110 78) / <alpha-value>)",
        error: "rgb(var(--error-rgb, 214 59 37) / <alpha-value>)",
        "disabled-ink": "rgb(var(--disabled-ink-rgb, 171 166 158) / <alpha-value>)",

        // Botanical Semantic Roles: Etiology Categories & Crop Species Accents
        etiology: {
          "healthy-bg": "rgb(var(--etiology-healthy-bg-rgb, 232 243 236) / <alpha-value>)",
          "healthy-border": "rgb(var(--etiology-healthy-border-rgb, 140 194 161) / <alpha-value>)",
          "healthy-ink": "rgb(var(--etiology-healthy-ink-rgb, 20 83 45) / <alpha-value>)",
          "healthy-accent": "rgb(var(--etiology-healthy-accent-rgb, 21 128 61) / <alpha-value>)",
          "fungal-bg": "rgb(var(--etiology-fungal-bg-rgb, 250 238 219) / <alpha-value>)",
          "fungal-border": "rgb(var(--etiology-fungal-border-rgb, 217 173 107) / <alpha-value>)",
          "fungal-ink": "rgb(var(--etiology-fungal-ink-rgb, 107 62 8) / <alpha-value>)",
          "fungal-accent": "rgb(var(--etiology-fungal-accent-rgb, 180 83 9) / <alpha-value>)",
          "bacterial-bg": "rgb(var(--etiology-bacterial-bg-rgb, 251 233 230) / <alpha-value>)",
          "bacterial-border": "rgb(var(--etiology-bacterial-border-rgb, 224 155 144) / <alpha-value>)",
          "bacterial-ink": "rgb(var(--etiology-bacterial-ink-rgb, 136 27 15) / <alpha-value>)",
          "bacterial-accent": "rgb(var(--etiology-bacterial-accent-rgb, 214 59 37) / <alpha-value>)",
          "viral-bg": "rgb(var(--etiology-viral-bg-rgb, 241 235 248) / <alpha-value>)",
          "viral-border": "rgb(var(--etiology-viral-border-rgb, 184 163 214) / <alpha-value>)",
          "viral-ink": "rgb(var(--etiology-viral-ink-rgb, 67 35 113) / <alpha-value>)",
          "viral-accent": "rgb(var(--etiology-viral-accent-rgb, 109 40 217) / <alpha-value>)",
        },
        crop: {
          "tomato-bg": "rgb(var(--crop-tomato-bg-rgb, 250 234 232) / <alpha-value>)",
          "tomato-border": "rgb(var(--crop-tomato-border-rgb, 220 160 155) / <alpha-value>)",
          "tomato-ink": "rgb(var(--crop-tomato-ink-rgb, 153 36 27) / <alpha-value>)",
          "eggplant-bg": "rgb(var(--crop-eggplant-bg-rgb, 242 234 247) / <alpha-value>)",
          "eggplant-border": "rgb(var(--crop-eggplant-border-rgb, 191 163 209) / <alpha-value>)",
          "eggplant-ink": "rgb(var(--crop-eggplant-ink-rgb, 81 33 105) / <alpha-value>)",
          "okra-bg": "rgb(var(--crop-okra-bg-rgb, 230 242 237) / <alpha-value>)",
          "okra-border": "rgb(var(--crop-okra-border-rgb, 142 191 176) / <alpha-value>)",
          "okra-ink": "rgb(var(--crop-okra-ink-rgb, 19 92 64) / <alpha-value>)",
        },
      },
      fontFamily: {
        serif: ["Georgia", "Times New Roman", "serif"],
        sans: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "Consolas", "monospace"],
      },
      borderRadius: {
        none: "0px",
        xs: "4px",
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "15px",
        full: "9999px",
      },
      spacing: {
        section: "48px",
        gutter: "72px",
      },
      boxShadow: {
        zero: "0 0 #0000",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height, var(--height, auto))" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height, var(--height, auto))" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-out": {
          from: { opacity: "1" },
          to: { opacity: "0" },
        },
        "zoom-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "zoom-out": {
          from: { opacity: "1", transform: "scale(1)" },
          to: { opacity: "0", transform: "scale(0.95)" },
        },
        "slide-in-from-top": {
          from: { transform: "translateY(-100%)" },
          to: { transform: "translateY(0)" },
        },
        "slide-in-from-bottom": {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
        "slide-out-to-right": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(100%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        "accordion-up": "accordion-up 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-in": "fade-in 0.15s ease-out",
        "fade-out": "fade-out 0.15s ease-in",
        "zoom-in": "zoom-in 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
        "zoom-out": "zoom-out 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
        "slide-in-from-top": "slide-in-from-top 0.2s ease-out",
        "slide-in-from-bottom": "slide-in-from-bottom 0.2s ease-out",
        "slide-out-to-right": "slide-out-to-right 0.2s ease-in",
      },
    },
  },
  plugins: [
    plugin(function ({ addVariant, matchVariant }) {
      // Direct boolean / presence state variants
      addVariant('data-selected', ['&[data-selected]', '&[data-state="checked"]', '&[data-state="active"]']);
      addVariant('data-disabled', ['&[data-disabled]', '&[aria-disabled="true"]', '&[disabled]']);
      addVariant('data-highlighted', '&[data-highlighted]');
      addVariant('data-focus', '&[data-focus]');
      addVariant('data-active', '&[data-active]');

      // Dynamic match variants for data-state and data-orientation
      matchVariant('data-state', (value) => `&[data-state="${value}"]`);
      matchVariant('data-orientation', (value) => `&[data-orientation="${value}"]`);

      // Shortcut static state variants
      addVariant('data-state-open', '&[data-state="open"]');
      addVariant('data-state-closed', '&[data-state="closed"]');
      addVariant('data-state-active', '&[data-state="active"]');
      addVariant('data-state-inactive', '&[data-state="inactive"]');
      addVariant('data-state-checked', '&[data-state="checked"]');
      addVariant('data-state-unchecked', '&[data-state="unchecked"]');
      addVariant('data-state-indeterminate', '&[data-state="indeterminate"]');
      addVariant('data-orientation-horizontal', '&[data-orientation="horizontal"]');
      addVariant('data-orientation-vertical', '&[data-orientation="vertical"]');

      // Group variants
      addVariant('group-data-selected', [':merge(.group)[data-selected] &', ':merge(.group)[data-state="checked"] &', ':merge(.group)[data-state="active"] &']);
      addVariant('group-data-disabled', [':merge(.group)[data-disabled] &', ':merge(.group)[disabled] &']);
      addVariant('group-data-state-open', ':merge(.group)[data-state="open"] &');
      addVariant('group-data-state-closed', ':merge(.group)[data-state="closed"] &');
    }),
  ],
};