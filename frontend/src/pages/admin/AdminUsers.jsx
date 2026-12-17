import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { formatDate, getErrorMessage } from '../../utils/helpers';
import { Loader, Alert } from '../../components/Feedback';

// Gestion des utilisateurs (admin) : liste, changement de rôle, suppression
export default function AdminUsers() {
  const me = useSelector((state) => state.auth.user);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get('/users');
        setUsers(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const changeRole = async (userId, role) => {
    try {
      setError('');
      const res = await api.put(`/users/${userId}/role`, { role });
      // Immutabilité : on crée un nouveau tableau avec l'utilisateur mis à jour
      setUsers(users.map((u) => (u._id === userId ? res.data : u)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Supprimer le compte de ${user.name} ?`)) return;
    try {
      setError('');
      await api.delete(`/users/${user._id}`);
      setUsers(users.filter((u) => u._id !== user._id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="row-between page-title">
        <h2>Utilisateurs</h2>
        <span className="muted">{users.length} comptes</span>
      </div>

      <Alert>{error}</Alert>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Inscrit le</th>
              <th>Rôle</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isMe = u._id === me._id;
              return (
                <tr key={u._id}>
                  <td>
                    <strong>{u.name}</strong> {isMe && <span className="muted small">(vous)</span>}
                  </td>
                  <td className="nowrap">{u.email}</td>
                  <td className="nowrap">{formatDate(u.createdAt)}</td>
                  <td>
                    <select value={u.role} disabled={isMe} onChange={(e) => changeRole(u._id, e.target.value)}>
                      <option value="user">Membre</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    {!isMe && (
                      <button className="btn btn-danger btn-sm" onClick={() => deleteUser(u)}>
                        Supprimer
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
