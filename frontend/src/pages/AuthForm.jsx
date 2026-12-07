import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import ErrorBox from '../components/ErrorBox.jsx';

// Formulir bersama untuk halaman Masuk dan Daftar
export default function AuthForm({ mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const daftar = mode === 'register';
  const tujuan = location.state?.from || '/mahasiswa';
  if (user) return <Navigate to={tujuan} replace />;

  const kirim = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await (daftar ? register : login)(username, password);
      navigate(tujuan, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="kartu auth" onSubmit={kirim}>
        <h1>{daftar ? 'Daftar akun' : 'Masuk'}</h1>
        <p className="redup">Sistem Akademik</p>
        <ErrorBox error={error} />
        <label className="field">
          <span>Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} autoFocus />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={daftar ? 'new-password' : 'current-password'}
            required
            minLength={daftar ? 8 : undefined}
          />
          {daftar && <small className="redup">Minimal 8 karakter</small>}
        </label>
        <button className="btn utama lebar" disabled={busy}>
          {busy ? 'Memproses…' : daftar ? 'Daftar' : 'Masuk'}
        </button>
        <p className="redup tengah">
          {daftar ? <>Sudah punya akun? <Link to="/login">Masuk</Link></> : <>Belum punya akun? <Link to="/register">Daftar</Link></>}
          {' · '}<Link to="/mahasiswa">Lihat data tanpa masuk</Link>
        </p>
      </form>
    </div>
  );
}
