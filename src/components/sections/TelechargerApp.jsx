'use client'

import { useEffect, useState } from 'react'

// Visible seulement quand un lien d'APK est enregistré dans l'administration.
export default function TelechargerApp() {
  const [disponible, setDisponible] = useState(false)
  useEffect(() => {
    fetch('/api/mobile/disponible')
      .then((r) => r.json())
      .then((d) => setDisponible(d.disponible === true))
      .catch(() => {})
  }, [])
  if (!disponible) return null

  return (
    <section style={{ padding: '2.5rem 1rem' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', borderRadius: 24, padding: '2rem', background: '#151A2D', color: '#fff', display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ maxWidth: 560 }}>
          <h2 style={{ margin: 0, color: '#fff' }}>EduBF sur ton téléphone</h2>
          <p style={{ margin: '0.5rem 0 0', opacity: 0.85 }}>Télécharge l’application Android et garde tes sujets pour les lire sans Internet.</p>
        </div>
        <a href="/api/mobile/telecharger" rel="nofollow" style={{ padding: '0.85rem 1.6rem', borderRadius: 999, background: '#F59E0B', color: '#fff', fontWeight: 800, textDecoration: 'none' }}>
          Télécharger l’application
        </a>
      </div>
    </section>
  )
}
