import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../App';

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ username: '', password: '', role: 'Staff' });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/users');
      setUsers(res.data.data || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitLoading(true);

    try {
      const res = await api.post('/auth/register', formData);
      if (res.data.success) {
        setSubmitSuccess(`User "${formData.username}" created successfully.`);
        setFormData({ username: '', password: '', role: 'Staff' });
        fetchUsers();
        setTimeout(() => {
          setShowModal(false);
          setSubmitSuccess('');
        }, 1500);
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to create user.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (userId) => {
    try {
      await api.delete(`/auth/users/${userId}`);
      setDeleteConfirm(null);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete user.');
      setDeleteConfirm(null);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.patch(`/auth/users/${userId}/role`, { role: newRole });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update role.');
    }
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'Admin': return 'bg-navy-900 text-white';
      case 'Manager': return 'bg-warm-200 text-navy-800';
      case 'Staff': return 'bg-warm-100 text-navy-600';
      default: return 'bg-warm-100 text-navy-600';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-navy-400 animate-pulse-subtle font-medium">Loading user data...</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 tracking-tight">User Management</h1>
          <p className="text-sm text-navy-400 mt-0.5">Manage store personnel accounts and access roles</p>
        </div>
        <button onClick={() => { setShowModal(true); setSubmitError(''); setSubmitSuccess(''); }} className="btn-primary">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
          </svg>
          Add User
        </button>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-warm-100">
          <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider">Registered Users</h2>
          <p className="text-[11px] text-navy-400 mt-0.5">{users.length} accounts total</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-warm-50/80">
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Username</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Role</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Created</th>
                <th className="text-right px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-100">
              {users.map((user) => (
                <tr key={user._id} className="hover:bg-warm-50/50 transition-colors duration-150">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-navy-100 flex items-center justify-center">
                        <span className="text-navy-600 text-xs font-bold uppercase">{user.username?.charAt(0)}</span>
                      </div>
                      <span className="text-sm font-medium text-navy-800">{user.username}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user._id, e.target.value)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md border-0 cursor-pointer ${getRoleBadgeClass(user.role)}`}
                    >
                      <option value="Admin">Admin</option>
                      <option value="Manager">Manager</option>
                      <option value="Staff">Staff</option>
                    </select>
                  </td>
                  <td className="px-6 py-3.5 text-sm text-navy-400">
                    {new Date(user.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    {deleteConfirm === user._id ? (
                      <div className="inline-flex items-center gap-2">
                        <span className="text-xs text-rose-600 font-medium">Delete?</span>
                        <button
                          onClick={() => handleDelete(user._id)}
                          className="text-xs font-semibold text-white bg-rose-600 px-2.5 py-1 rounded-md hover:bg-rose-700 transition-colors"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="text-xs font-semibold text-navy-500 bg-warm-100 px-2.5 py-1 rounded-md hover:bg-warm-200 transition-colors"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(user._id)}
                        className="text-xs font-medium text-navy-400 hover:text-rose-600 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                        </svg>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/40 backdrop-blur-sm animate-fade-in">
          <div className="card-elevated w-full max-w-md p-0 overflow-hidden">
            <div className="px-6 py-4 border-b border-warm-100 bg-warm-50/50">
              <h3 className="text-base font-bold text-navy-900">Create New User</h3>
              <p className="text-xs text-navy-400 mt-0.5">Add a new staff member account</p>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label htmlFor="new-username" className="label-text">Username</label>
                <input
                  id="new-username"
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="input-field"
                  placeholder="Enter username"
                  required
                  minLength={3}
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="new-password" className="label-text">Password</label>
                <input
                  id="new-password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-field"
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                />
              </div>

              <div>
                <label htmlFor="new-role" className="label-text">Role</label>
                <select
                  id="new-role"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="input-field"
                >
                  <option value="Staff">Staff</option>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              {submitError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200">
                  <svg className="w-4 h-4 text-rose-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <p className="text-sm text-rose-700 font-medium">{submitError}</p>
                </div>
              )}

              {submitSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                  <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  <p className="text-sm text-emerald-700 font-medium">{submitSuccess}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitLoading} className="btn-primary disabled:opacity-50">
                  {submitLoading ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default UserManagement;
