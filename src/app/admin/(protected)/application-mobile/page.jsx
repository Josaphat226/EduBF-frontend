'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Chart from 'chart.js/auto'
import { api } from '@/lib/api'
import TeleversementApk from '@/components/admin/TeleversementApk'

const dateFr = (v) => (v ? new Date(v).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')
const champ = { width: '100%', padding: '0.6rem 0.8rem', border: '1px solid #E2E8F0', borderRadius: 10, fontFamily: 'inherit', fontSize: '0.9rem', marginTop: 4 }
const bouton = { padding: '0.6rem 1.2rem', border: 0, borderRadius: 10, background: '#F59E0B', color: '#fff', fontWeight: 700, cursor: 'pointer' }

function Carte({ valeur, libelle }) {
  return (
    <div className="admin-stat-card">
      <div className="stat-info"><div className="stat-number">{valeur}</div><div className="stat-label">{libelle}</div></div>
    </div>
  )
}

function Courbes({ serie }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!ref.current) return
    const trait = (label, cle, couleur) => ({ label, data: serie.map((s) => s[cle]), borderColor: couleur, backgroundColor: couleur, borderWidth: 2.5, pointRadius: 0, tension: 0.35 })
    const graphique = new Chart(ref.current, {
      type: 'line',
      data: {
        labels: serie.map((s) => s.jour.slice(8) + '/' + s.jour.slice(5, 7)),
        datasets: [trait('Téléchargements de l’APK', 'telechargements', '#F59E0B'), trait('Nouvelles installations', 'installations', '#10B981')],
      },
      options: { responsive: true, interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 12 } } } },
    })
    return () => graphique.destroy()
  }, [serie])
  return <canvas ref={ref} height={90}></canvas>
}

export default function ApplicationMobile() {
  const [jours, setJours] = useState(30)
  const [d, setD] = useState(null)
  const [erreur, setErreur] = useState('')
  const [info, setInfo] = useState('')
  const [reglages, setReglages] = useState({ actuel: 0, minimum: 0, lien: '' })
  const [notif, setNotif] = useState({ titre: '', message: '', page: '' })
  const [fiche, setFiche] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  const charger = useCallback(() => {
    api.get('/admin/mobile/apercu?jours=' + jours)
      .then((r) => {
        setD(r.data)
        setReglages({ actuel: r.data.parametres.actuel, minimum: r.data.parametres.minimum, lien: r.data.parametres.lien || '' })
        setErreur('')
      })
      .catch((e) => setErreur(e.message))
  }, [jours])
  useEffect(() => { charger() }, [charger])

  async function enregistrer(e) {
    e.preventDefault()
    setInfo(''); setErreur('')
    try {
      await api.put('/admin/mobile/parametres', reglages)
      setInfo('Réglages enregistrés.')
      charger()
    } catch (err) { setErreur(err.message) }
  }

  async function envoyer(e) {
    e.preventDefault()
    if (!window.confirm('Envoyer cette notification à tous les utilisateurs de l’application ?')) return
    setInfo(''); setErreur(''); setEnvoi(true)
    try {
      await api.post('/admin/mobile/notifications', notif)
      setInfo('Notification envoyée.')
      setNotif({ titre: '', message: '', page: '' })
      charger()
    } catch (err) { setErreur(err.message) }
    setEnvoi(false)
  }

  async function ouvrirFiche(id) {
    try {
      const r = await api.get('/admin/statistiques/utilisateurs/' + id)
      setFiche(r.data)
    } catch (err) { setErreur(err.message) }
  }

  if (!d) return <p>{erreur || 'Chargement…'}</p>
  const r = d.resume

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: '1.25rem' }}>
        <h1 style={{ margin: 0 }}>Application mobile</h1>
        <select value={jours} onChange={(e) => setJours(Number(e.target.value))} style={{ ...champ, width: 'auto' }}>
          <option value={7}>7 jours</option><option value={30}>30 jours</option><option value={90}>3 mois</option><option value={365}>1 an</option>
        </select>
      </div>
      {erreur && <p style={{ color: '#DC2626' }}>{erreur}</p>}
      {info && <p style={{ color: '#059669' }}>{info}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <Carte valeur={r.telechargements} libelle="Téléchargements de l’APK (total)" />
        <Carte valeur={r.telechargements_periode} libelle="Téléchargements sur la période" />
        <Carte valeur={r.installations} libelle="Installations (app ouverte)" />
        <Carte valeur={r.nouvelles} libelle="Nouvelles installations" />
        <Carte valeur={r.actives} libelle="Installations actives" />
        <Carte valeur={r.comptes} libelle="Comptes utilisés dans l’app" />
      </div>

      <TeleversementApk buildActuel={d.parametres.actuel} onFini={charger} />

      <div className="chart-card" style={{ marginTop: '1.25rem' }}>
        <div className="card-title">Évolution</div>
        <Courbes serie={d.serie} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginTop: '1.25rem' }}>
        <form className="chart-card" onSubmit={enregistrer}>
          <div className="card-title">Mise à jour et téléchargement</div>
          <label style={{ display: 'block', marginTop: 10 }}>Lien de l’APK (https)
            <input style={champ} value={reglages.lien} onChange={(e) => setReglages({ ...reglages, lien: e.target.value })} placeholder="https://…/edubf.apk" />
          </label>
          <label style={{ display: 'block', marginTop: 10 }}>Numéro de build actuel
            <input style={champ} type="number" min="0" value={reglages.actuel} onChange={(e) => setReglages({ ...reglages, actuel: e.target.value })} />
          </label>
          <label style={{ display: 'block', marginTop: 10 }}>Build minimum obligatoire
            <input style={champ} type="number" min="0" value={reglages.minimum} onChange={(e) => setReglages({ ...reglages, minimum: e.target.value })} />
          </label>
          <button style={{ ...bouton, marginTop: 14 }}>Enregistrer</button>
        </form>

        <form className="chart-card" onSubmit={envoyer}>
          <div className="card-title">Envoyer une notification</div>
          {!d.notifications_pretes && <p style={{ color: '#B45309', fontSize: '0.85rem' }}>Firebase n’est pas encore configuré sur le serveur.</p>}
          <input style={champ} required maxLength={80} placeholder="Titre" value={notif.titre} onChange={(e) => setNotif({ ...notif, titre: e.target.value })} />
          <textarea style={champ} required maxLength={240} rows={3} placeholder="Message" value={notif.message} onChange={(e) => setNotif({ ...notif, message: e.target.value })} />
          <select style={champ} value={notif.page} onChange={(e) => setNotif({ ...notif, page: e.target.value })}>
            <option value="">Ouvrir l’accueil</option><option value="bibliotheque">Ouvrir la bibliothèque</option><option value="qcm">Ouvrir les QCM</option>
          </select>
          <button style={{ ...bouton, marginTop: 14 }} disabled={envoi || !d.notifications_pretes}>{envoi ? 'Envoi…' : 'Envoyer'}</button>
          {d.notifications.map((n) => (
            <p key={n.envoye_le} style={{ fontSize: '0.8rem', color: '#64748B', margin: '10px 0 0' }}><b>{n.titre}</b> — {n.message} ({dateFr(n.envoye_le)})</p>
          ))}
        </form>
      </div>

      <div className="chart-card" style={{ marginTop: '1.25rem' }}>
        <div className="card-title">Versions installées</div>
        {d.versions.length === 0 ? <p style={{ color: '#94A3B8' }}>Aucune installation pour le moment.</p>
          : d.versions.map((v) => <p key={v.version + v.build} style={{ margin: '6px 0' }}>Version {v.version} (build {v.build}) : <b>{v.n}</b></p>)}
      </div>

      <div className="admin-table-card" style={{ marginTop: '1.25rem', overflowX: 'auto' }}>
        <table>
          <thead><tr>{['Nom', 'E-mail', 'Classe', 'Version', 'Documents', 'QCM', 'Dernière ouverture'].map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {d.utilisateurs.map((u) => (
              <tr key={u.id} onClick={() => ouvrirFiche(u.id)} style={{ cursor: 'pointer' }}>
                <td>{u.nom_complet}</td><td>{u.email}</td><td>{u.classe || '—'}</td><td>{u.version || '—'}</td><td>{u.documents}</td><td>{u.qcm}</td><td>{dateFr(u.derniere)}</td>
              </tr>
            ))}
            {d.utilisateurs.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: '2rem' }}>Aucun utilisateur connecté dans l’app pour le moment.</td></tr>}
          </tbody>
        </table>
      </div>

      {fiche && (
        <div onClick={() => setFiche(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.5)', display: 'grid', placeItems: 'center', zIndex: 1000, padding: 16 }}>
          <div className="chart-card" onClick={(e) => e.stopPropagation()} style={{ width: 'min(520px, 100%)', maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="card-title">{fiche.utilisateur.nom_complet}</div>
            <p>{fiche.utilisateur.email}<br />Classe : {fiche.utilisateur.classe || '—'} · Filière : {fiche.utilisateur.filiere || '—'}<br />Inscrit le {dateFr(fiche.utilisateur.date_inscription)}</p>
            <p>Favoris : {fiche.favoris} · Commentaires : {fiche.commentaires}<br />QCM : {fiche.concours.seances} séances, {fiche.concours.terminees} terminées, moyenne {fiche.concours.moyenne == null ? '—' : fiche.concours.moyenne + ' %'}</p>
            {fiche.actions.map((a) => <p key={a.action} style={{ margin: '2px 0' }}>{a.action} : {a.n}</p>)}
            {fiche.documents.length > 0 && <><b>Documents les plus ouverts</b>{fiche.documents.map((x) => <p key={x.id} style={{ margin: '2px 0' }}>{x.titre} ({x.n})</p>)}</>}
            <button style={{ ...bouton, marginTop: 14 }} onClick={() => setFiche(null)}>Fermer</button>
          </div>
        </div>
      )}
    </div>
  )
}
