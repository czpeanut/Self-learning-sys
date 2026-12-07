import type { Config } from 'tailwindcss'

// 視覺「自習有方向」（品牌提案 B · AI STUDY NAVIGATOR）：暖白底、墨黑字、電光藍主色、螢光綠強調、活力橙點綴；
// 鮮明撞色（平塗、不用漸層）、俐落排版、墨黑描邊＋硬陰影的主元件、圓角卡片、導航拍檔（藍色三角吉祥物）
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 主色：電光藍 #3155FF（重點行動）
        brand: { 50: '#eef2ff', 100: '#dce9ff', 500: '#3155ff', 600: '#2443e0', 700: '#1a33b8' },
        lime: { DEFAULT: '#d5f544', soft: '#effbc2', deep: '#9bb81a' },
        tangerine: { DEFAULT: '#ff7a3d', soft: '#fff0e8' },
        ink: { DEFAULT: '#17201f', soft: '#46504f', muted: '#6b7372' },
        paper: '#f7f4eb',
        line: { DEFAULT: '#e6e1d4', strong: '#cfc8b6' },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', '-apple-system', 'PingFang TC', 'Microsoft JhengHei', 'sans-serif'],
        // 標題：Noto Sans TC 900（厚重有力）；數字：Archivo（清晰俐落）
        head: ['Archivo', '"Noto Sans TC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { sm: '6px', DEFAULT: '8px', md: '10px', lg: '12px', xl: '16px', '2xl': '20px', '3xl': '26px' },
      boxShadow: {
        card: '0 1px 0 rgba(23, 32, 31, 0.04)',
        lift: '0 14px 30px -20px rgba(23, 32, 31, 0.45)',
        hard: '0 4px 0 #17201f',
        'hard-sm': '0 3px 0 #17201f',
      },
    },
  },
  plugins: [],
}
export default config
