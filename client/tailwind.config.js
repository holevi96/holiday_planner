/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Szabi-típus színek
        mandatory: { bg: "#fecaca", fg: "#b91c1c", dot: "#ef4444" }, // piros
        taken: { bg: "#bfdbfe", fg: "#1d4ed8", dot: "#3b82f6" }, // kék
        planned: { bg: "#fef08a", fg: "#a16207", dot: "#eab308" }, // sárga
        bank: { bg: "#bbf7d0", fg: "#15803d", dot: "#22c55e" }, // zöld
        extra: { bg: "#e9d5ff", fg: "#7e22ce", dot: "#a855f7" }, // lila (extra munka)
      },
    },
  },
  plugins: [],
};
