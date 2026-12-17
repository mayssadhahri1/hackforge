import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

// Coquille commune à toutes les pages : la Navbar et le Footer restent montés,
// seul le contenu de <Outlet /> change quand l'URL change (S7)
export default function RootLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
