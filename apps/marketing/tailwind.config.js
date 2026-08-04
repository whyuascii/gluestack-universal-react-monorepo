/** @type {import('tailwindcss').Config} */
// Shared design tokens from @app/tailwind-config (starter theme).
import createTailwindConfig from "@app/tailwind-config";

export default createTailwindConfig({
  content: [
    "./app/**/*.{html,js,jsx,ts,tsx,mdx}",
    "./components/**/*.{html,js,jsx,ts,tsx,mdx}",
    "./src/**/*.{html,js,jsx,ts,tsx,mdx}",
  ],
  important: "html",
});
