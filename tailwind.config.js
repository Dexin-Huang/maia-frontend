/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        'sci-head': ['var(--font-orbitron)', 'sans-serif'],
        'sci-body': ['var(--font-rajdhani)', 'sans-serif'],
      },
      colors: {
        'glass-white': 'rgba(255, 255, 255, 0.7)',
        'holo-cyan': '#00f0ff',
      },
      backgroundImage: {
        'grid-white': 'radial-gradient(circle, rgba(0,0,0,0.1) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
}
