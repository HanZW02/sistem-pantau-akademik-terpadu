import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginWithToken } from '../../services/authService'
import { supabase } from '../../lib/supabase'

function getDeviceId() {
  let id = localStorage.getItem('sipadu_device_id')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('sipadu_device_id', id)
  }
  return id
}

const FIELDS = [
  ['nama', 'Nama Mahasiswa'],
  ['nim', 'NIM'],
  ['nik', 'NIK'],
  ['ayah', 'Nama Ayah'],
] as const

export default function TokenLoginForm() {
  const navigate = useNavigate()

  const [token, setToken] = useState('')
  const [needsVerify, setNeedsVerify] = useState(false)
  const [data, setData] = useState({ nama: '', nim: '', nik: '', ayah: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [popup, setPopup] = useState<string | null>(null)

  async function login() {
    const p_token = token.trim()
    const p_device = getDeviceId()

    if (needsVerify) {
      const { data: ok, error } = await supabase.rpc('verify_device', {
        p_token,
        p_device,
        p_nama: data.nama,
        p_nim: data.nim,
        p_nik: data.nik,
        p_ayah: data.ayah,
      })
    if (error) return setError('Terjadi kesalahan pada server. Coba lagi.')
    if (ok === 'invalid') return setError('Token tidak valid atau sudah tidak aktif.')
    if (ok === 'wrong') return setError('Data tidak cocok. Periksa kembali.')
    if (ok === 'last') return setPopup('Data tidak cocok. Sisa 1 percobaan sebelum dikunci 10 menit.')
    if (ok === 'locked') return setPopup('Terlalu banyak percobaan salah. Verifikasi dikunci selama 10 menit.')
    } else {
      const { data: verified, error } = await supabase.rpc('is_device_verified', {
        p_token,
        p_device,
      })
      if (error) return setError('Terjadi kesalahan pada server. Coba lagi.')
      if (!verified) return setNeedsVerify(true)
    }

    const result = await loginWithToken(p_token)
    if (!result.success) return setError(result.error)
    navigate('/dashboard', { replace: true })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    await login()
    setLoading(false)
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <h2>Masuk sebagai Orang Tua</h2>
      <p style={{ margin: '0 0 28px', color: 'var(--muted)', fontSize: '0.9375rem' }}>
        {needsVerify
          ? 'Perangkat baru. Lengkapi data berikut untuk verifikasi.'
          : 'Masukkan token akses yang sudah diberikan.'}
      </p>

      <div className="field">
        <label htmlFor="token">Token Akses</label>
        <input
          id="token"
          type="text"
          value={token}
          onChange={(e) => {
            setToken(e.target.value)
            setNeedsVerify(false)
          }}
        />
      </div>

      {needsVerify &&
        FIELDS.map(([key, label]) => (
          <div className="field" key={key}>
            <label htmlFor={key}>{label}</label>
            <input
              id={key}
              type="text"
              value={data[key]}
              onChange={(e) => setData({ ...data, [key]: e.target.value })}
            />
          </div>
        ))}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        <button type="submit" className="btn btn--primary" disabled={loading || !token.trim()}>
          {loading ? 'Memeriksa…' : needsVerify ? 'Verifikasi' : 'Akses Dashboard'}
        </button>
        <Link to="/login" className="btn btn--secondary">
          ← Kembali ke halaman login
        </Link>
      </div>

      {popup && (
        <div role="alertdialog" aria-modal="true"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'grid', placeItems: 'center', zIndex: 50, padding: 16 }}>
          <div style={{ background: '#fff', color: '#111', padding: 24, borderRadius: 12, maxWidth: 360 }}>
            <p>{popup}</p>
            <button type="button" className="btn btn--primary" onClick={() => setPopup(null)}>
              Mengerti
            </button>
          </div>
        </div>
      )}
    </form>
  )
}