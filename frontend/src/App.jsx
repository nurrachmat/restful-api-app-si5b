import { Navigate, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Mahasiswa from './pages/Mahasiswa.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import { resources } from './resources.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/mahasiswa" replace />} />
        <Route path="/mahasiswa" element={<Mahasiswa />} />
        {resources.map((r) => (
          <Route key={r.path} path={r.path} element={<ResourcePage key={r.path} config={r} />} />
        ))}
        <Route path="*" element={<p className="kosong">Halaman tidak ditemukan.</p>} />
      </Route>
    </Routes>
  );
}
