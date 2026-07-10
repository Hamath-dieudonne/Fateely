export function daysUntil(iso: string) {
  const target = new Date(iso)
  const diff = target.getTime() - Date.now()
  return Math.round(diff / (1000 * 60 * 60 * 24))
}

export function deadlineLabel(iso: string) {
  const d = daysUntil(iso)
  if (d < 0) return `${Math.abs(d)}d overdue`
  if (d === 0) return 'Due today'
  if (d === 1) return 'Due tomorrow'
  return `Due in ${d}d`
}

export function timeUntil(iso: string) {
  const target = new Date(iso)
  const diff = target.getTime() - NOW.getTime()
  if (diff < 0) return 'Passed'
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  if (days > 0) return `${days}d ${hours}h left`
  return `${hours}h left`
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}
