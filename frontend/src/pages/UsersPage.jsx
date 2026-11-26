import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'staff',
  status: 'active',
  department: '',
};

function getInitials(name) {
  return (name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const canManage = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/users', { params });
      setUsers(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch users.'));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  function openAddModal() {
    setEditingUser(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(target) {
    setEditingUser(target);
    setForm({
      name: target.name || '',
      email: target.email || '',
      password: '',
      role: target.role || 'staff',
      status: target.status || 'active',
      department: target.department || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSaveUser(e) {
    e.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Name must be at least 2 characters.');
      return;
    }
    if (!editingUser && form.password.length < 6) {
      setFormError('Password must be at least 6 characters for new users.');
      return;
    }
    if (editingUser && form.password && form.password.length < 6) {
      setFormError('New password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          status: form.status,
          department: form.department.trim(),
        };
        if (form.password) {
          payload.password = form.password;
        }
        await api.put(`/users/${editingUser.id}`, payload);
        setFeedback(`Updated user "${form.name.trim()}".`);
      } else {
        await api.post('/users', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          status: form.status,
          department: form.department.trim(),
        });
        setFeedback(`Added user "${form.name.trim()}".`);
      }
      setModalOpen(false);
      loadUsers();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to save user.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      setFeedback(`Deleted user "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete user.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>User Directory</h2>
          <p>Manage platform administrators, staff, and customer accounts stored in MySQL.</p>
        </div>
        {canManage ? (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} />
            <span>Add User</span>
          </button>
        ) : null}
      </div>

      {feedback ? <div className="alert alert-success">{feedback}</div> : null}
      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="card">
        <div className="toolbar">
          <div className="filter-group">
            <div className="search-input-wrap">
              <Search size={16} className="search-input-icon" />
              <input
                type="search"
                className="input"
                placeholder="Search name, email, department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select filter-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by role"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
              <option value="customer">Customer</option>
            </select>

            <select
              className="select filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="cell-sub tabular">{users.length} users</div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading-state">Loading users from AWS RDS...</div>
          ) : users.length === 0 ? (
            <div className="empty-state">
              <Users size={34} />
              <h4>No matching users</h4>
              <p>Try adjusting your search query or filters.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  {canManage ? <th style={{ width: '110px' }}>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="table-user-cell">
                        <div className="avatar-sm">{getInitials(u.name)}</div>
                        <div>
                          <div className="cell-title">{u.name}</div>
                          <div className="cell-sub">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.department || <span className="cell-sub">—</span>}</td>
                    <td>
                      <span className={`badge badge-${u.role}`}>{u.role}</span>
                    </td>
                    <td>
                      <span className={`badge badge-${u.status}`}>{u.status}</span>
                    </td>
                    <td className="cell-sub">{new Date(u.created_at).toLocaleDateString()}</td>
                    {canManage ? (
                      <td>
                        <div className="action-row">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit user"
                            aria-label={`Edit ${u.name}`}
                            onClick={() => openEditModal(u)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title={
                              u.id === currentUser?.id
                                ? 'Cannot delete your own account'
                                : 'Delete user'
                            }
                            aria-label={`Delete ${u.name}`}
                            disabled={u.id === currentUser?.id}
                            onClick={() => setDeleteTarget(u)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        title={editingUser ? `Edit User — ${editingUser.name}` : 'Add New User'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error">{formError}</div> : null}

        <form id="user-form" className="form-grid" onSubmit={handleSaveUser}>
          <div className="form-field full">
            <label className="form-label" htmlFor="user-name">
              Full Name
            </label>
            <input
              id="user-name"
              type="text"
              className="input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="user-email">
              Email Address
            </label>
            <input
              id="user-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-role">
              Role
            </label>
            <select
              id="user-role"
              className="select"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            >
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
              <option value="customer">Customer</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-status">
              Status
            </label>
            <select
              id="user-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-dept">
              Department
            </label>
            <input
              id="user-dept"
              type="text"
              className="input"
              placeholder="e.g. Cloud Ops"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="user-pass">
              {editingUser ? 'New Password (optional)' : 'Password'}
            </label>
            <input
              id="user-pass"
              type="password"
              className="input"
              placeholder={editingUser ? 'Leave blank to keep current' : 'Min 6 characters'}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              required={!editingUser}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Confirm User Deletion"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? 'Deleting...' : 'Delete User'}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '14px', color: '#334155' }}>
          Are you sure you want to permanently remove <strong>{deleteTarget?.name}</strong> (
          <span className="mono">{deleteTarget?.email}</span>) from the database? Users with existing
          orders cannot be deleted due to foreign-key constraints.
        </p>
      </Modal>
    </div>
  );
}
