const color = name => `rgb(var(${name}))`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    // Remove the following screen breakpoint or add other breakpoints
    // if one breakpoint is not enough for you
    screens: {
      sm: "640px",
    },

    extend: {
      textColor: {
        skin: {
          base: color("--color-text-base"),
          accent: color("--color-accent"),
          inverted: color("--color-fill"),
        },
      },
      backgroundColor: {
        skin: {
          fill: color("--color-fill"),
          accent: color("--color-accent"),
          inverted: color("--color-text-base"),
          card: color("--color-card"),
          "card-muted": color("--color-card-muted"),
        },
      },
      outlineColor: {
        skin: {
          fill: color("--color-accent"),
        },
      },
      borderColor: {
        skin: {
          line: color("--color-border"),
          fill: color("--color-text-base"),
          accent: color("--color-accent"),
        },
      },
      fill: {
        skin: {
          base: color("--color-text-base"),
          accent: color("--color-accent"),
        },
        transparent: "transparent",
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "system-ui", "sans-serif"],
        display: ["Bai Jamjuree", "IBM Plex Sans", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },

      typography: {
        DEFAULT: {
          css: {
            pre: {
              color: false,
            },
            code: {
              color: false,
            },
          },
        },
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
