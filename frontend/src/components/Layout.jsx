import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';

const MENU = [
  { to: '/mahasiswa', label: 'Mahasiswa' },
  { to: '/prodi', label: 'Prodi' },
  { to: '/fakultas', label: 'Fakultas' },
  { to: '/dosen', label: 'Dosen' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">Sistem Akademik</Link>
          <nav className="menu">
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to}>{m.label}</NavLink>
            ))}
          </nav>
          <div className="akun">
            {user ? (
              <>
                <span className="nama-user">
                  {user.username} <span className={`badge role-${user.role}`}>{user.role}</span>
                </span>
                <button className="btn tipis" onClick={() => { logout(); navigate('/login'); }}>
                  Keluar
                </button>
              </>
            ) : (
              <Link className="btn" to="/login">Masuk</Link>
            )}
          </div>
        </div>
      </header>
      <main className="konten">
        <Outlet />
      </main>
    </div>
  );
}
