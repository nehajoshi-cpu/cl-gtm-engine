// Backend URL — set VITE_BACKEND_URL in Netlify environment variables
// In dev this is proxied via vite.config.js to localhost:8000
// In production this points to your Railway backend URL
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || '/api'

// Anthropic API key — set VITE_ANTHROPIC_KEY in Netlify environment variables
export const ANTHROPIC_KEY = import.meta.env.VITE_ANTHROPIC_KEY || ''
