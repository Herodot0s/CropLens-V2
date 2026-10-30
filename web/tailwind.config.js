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
        // High-glare outdoor sunlight contrast tokens
        sunlight: {
          border: "hsl(var(--sunlight-glare-border))",
          contrast: "hsl(var(--sunlight-contrast-bg))",
          ring: "hsl(var(--sunlight-ring))",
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
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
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