import axios from 'axios'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    || (import.meta.env.DEV
      ? 'http://localhost:5000/api'
      : 'https://devtrack-heak.onrender.com/api'),
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export function errorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong'
}

export default http
