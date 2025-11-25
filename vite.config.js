import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  
  // This 'base' property is CRITICAL for deployment to GitHub Pages.
  // It tells Vite that all assets (JS, CSS) should be referenced relative
  // to your repository's sub-path on GitHub (e.g., https://user.github.io/my-trade-app/).
  // You MUST ensure 'my-trade-app' exactly matches your GitHub repository name.
  base: '/Trade-Calculator/', 
})