import axios from 'axios'

const http = axios.create({
  // In production, always use the Vercel same-origin proxy. This prevents
  // stale VITE_API_URL values from sending browser requests directly to Render
  // and triggering cross-origin CORS failures.
  baseURL: import.meta.env.DEV
    ? (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
    : '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export function errorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong'
}

export default http
