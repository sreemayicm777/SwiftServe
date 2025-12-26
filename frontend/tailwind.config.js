/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    red: '#E23744',     // Zomato Red
                    orange: '#FC8019',  // Swiggy Orange
                    black: '#1C1C1C',
                    gray: '#696969'
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'], // Modern font
            }
        },
    },
    plugins: [],
}
