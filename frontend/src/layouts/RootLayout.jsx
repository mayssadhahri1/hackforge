import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Toast from '../components/Toast';
import CommandPalette from '../components/CommandPalette';
import HackBot from '../components/HackBot';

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
      {/* Éléments globaux : notifications, recherche rapide (Ctrl + K) et assistant IA */}
      <Toast />
      <CommandPalette />
      <HackBot />
    </div>
  );
}
