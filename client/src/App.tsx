import { useEffect, useState } from 'react'

// Placeholder home screen. Replace with routing (login, feed, profile, chat).
function App() {
  const [status, setStatus] = useState('checking...')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { status: string }) => setStatus(data.status))
      .catch(() => setStatus('server unreachable'))
  }, [])

  return (
    <main className="app">
      <h1>TripMate</h1>
      <p>Share trips in Israel.</p>
      <p className="status">Server: {status}</p>
    </main>
  )
}

export default App
