const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export async function scanPath(path, depth = 4) {
  const res = await fetch(`${BASE}/api/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, depth }),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Scan failed')
  }
  return res.json()
}

export async function fetchGraph() {
  const res = await fetch(`${BASE}/api/graph`)
  if (!res.ok) throw new Error('Failed to fetch graph')
  return res.json()
}

export async function sendChat(message, history) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Chat failed')
  }
  return res.json()
}

export async function fetchNode(id) {
  const res = await fetch(`${BASE}/api/node/${encodeURIComponent(id)}`)
  if (!res.ok) return null
  return res.json()
}
