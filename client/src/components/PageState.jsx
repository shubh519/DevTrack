import { AlertCircle, LoaderCircle } from 'lucide-react'

export function LoadingState({ label = 'Loading data…' }) {
  return <div className="page-state"><LoaderCircle className="spin" size={22} /><span>{label}</span></div>
}

export function ErrorState({ message, onRetry }) {
  return <div className="page-state page-state-error"><AlertCircle size={21} /><span>{message}</span>{onRetry && <button className="button button-outline button-small" onClick={onRetry}>Try again</button>}</div>
}

export function EmptyState({ title, description, action }) {
  return <div className="empty-state"><div className="empty-state-icon">✳</div><h3>{title}</h3><p>{description}</p>{action}</div>
}
