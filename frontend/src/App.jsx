import { Routes, Route } from 'react-router-dom';
import RootLayout from './layouts/RootLayout';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import Home from './pages/Home';
import HackathonDetail from './pages/HackathonDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import HackathonForm from './pages/admin/HackathonForm';
import AdminUsers from './pages/admin/AdminUsers';
import AdminDashboard from './pages/admin/AdminDashboard';
import NotFound from './pages/NotFound';
import Calendar from './pages/Calendar';
import Portfolio from './pages/Portfolio';
import AdminActivity from './pages/admin/AdminActivity';

export default function App() {
  return (
    <Routes>
      {/* 1. Pages d'authentification : plein écran, réservées aux visiteurs */}
      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />

      {/* 2. Application : toutes les pages demandent d'être connecté.
             Un visiteur qui ouvre le site est donc envoyé directement sur /login */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <RootLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Home />} />
        <Route path="hackathons/:id" element={<HackathonDetail />} />
        <Route path="profile" element={<Profile />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="members/:id" element={<Portfolio />} />

        {/* Pages réservées aux administrateurs */}
        <Route
          path="admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/hackathons/new"
          element={
            <ProtectedRoute adminOnly>
              <HackathonForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/hackathons/:id/edit"
          element={
            <ProtectedRoute adminOnly>
              <HackathonForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/users"
          element={
            <ProtectedRoute adminOnly>
              <AdminUsers />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin/activity"
          element={
            <ProtectedRoute adminOnly>
              <AdminActivity />
            </ProtectedRoute>
          }
        />

        {/* Toute autre URL : page 404 */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
