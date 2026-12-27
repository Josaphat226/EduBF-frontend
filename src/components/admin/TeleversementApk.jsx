'use client'

import { useState } from 'react'
import { api } from '@/lib/api'

const LIMITE = 50 * 1024 * 1024

function envoyer(url, fichier, progres) {
  return new Promise((resoudre, rejeter) => {
    const corps = new FormData()
    corps.append('cacheControl', '3600')
    corps.append('', new Blob([fichier], { type: 'application/vnd.android.package-archive' }))
    const x = new XMLHttpRequest()
    x.open('PUT', url)
    x.upload.onprogress = (e) => e.lengthComputable && progres(Math.round((e.loaded / e.total) * 100))
    x.onload = () => (x.status < 300 ? resoudre() : rejeter(new Error('Envoi refusé par le stockage (' + x.status + ').')))
    x.onerror = () => rejeter(new Error('Envoi interrompu. Vérifie ta connexion.'))
    x.send(corps)
  })
}

export default function TeleversementApk({ buildActuel, onFini }) {
  const [fichier, setFichier] = useState(null)
  const [build, setBuild] = useState('')
  const [progres, setProgres] = useState(null)
  const [message, setMessage] = useState({ texte: '', ok: true })

  async function publier(e) {
    e.preventDefault()
    const numero = Number(build)
    if (!fichier || !fichier.name.toLowerCase().endsWith('.apk')) return setMessage({ texte: 'Choisis un fichier .apk', ok: false })
    if (fichier.size > LIMITE) return setMessage({ texte: 'Fichier de ' + (fichier.size / 1048576).toFixed(1) + ' Mo : la limite est de 50 Mo.', ok: false })
    if (numero < buildActuel) return setMessage({ texte: 'Ce build est plus ancien que le build actuel (' + buildActuel + ').', ok: false })
    setMessage({ texte: '', ok: true })
    setProgres(0)
    try {
      const { data } = await api.post('/admin/mobile/apk/preparer', { build: numero })
      await envoyer(data.url, fichier, setProgres)
      await api.post('/admin/mobile/apk/valider', { chemin: data.chemin })
      setMessage({ texte: 'APK publié. Le bouton du site le propose maintenant.', ok: true })
      onFini()
    } catch (err) {
      setMessage({ texte: err.message, ok: false })
    }
    setProgres(null)
  }

  return (
    <form className="chart-card" onSubmit={publier} style={{ marginTop: '1.25rem' }}>
      <div className="card-title">Publier un nouvel APK</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'end', marginTop: 12 }}>
        <label>Fichier APK (50 Mo max)<br />
          <input type="file" accept=".apk" onChange={(e) => setFichier(e.target.files[0] || null)} />
        </label>
        <label>Numéro de build (après le + dans pubspec.yaml)<br />
          <input type="number" min="1" required value={build} onChange={(e) => setBuild(e.target.value)} style={{ padding: '0.5rem 0.8rem', border: '1px solid #E2E8F0', borderRadius: 10, width: 120 }} />
        </label>
        <button disabled={progres !== null} style={{ padding: '0.6rem 1.2rem', border: 0, borderRadius: 10, background: '#F59E0B', color: '#fff', fontWeight: 700, cursor: 'pointer', opacity: progres !== null ? 0.6 : 1 }}>
          {progres === null ? 'Publier' : 'Envoi… ' + progres + ' %'}
        </button>
      </div>
      {progres !== null && <progress value={progres} max="100" style={{ width: '100%', marginTop: 12 }} />}
      {message.texte && <p style={{ color: message.ok ? '#059669' : '#DC2626', marginBottom: 0 }}>{message.texte}</p>}
    </form>
  )
}
