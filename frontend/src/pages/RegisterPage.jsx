import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Database, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: '',
    role: 'manager',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        role: form.role,
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please verify your details.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div>
          <div className="brand">
            <div className="brand-icon">
              <Database size={18} />
            </div>
            <div>
              <div className="brand-title">CloudOps RDS</div>
              <div className="brand-subtitle">Enterprise Resource Console</div>
            </div>
          </div>

          <h2 className="auth-hero-title">Provision a new operator account.</h2>
          <p className="auth-hero-desc">
            Accounts are persisted directly in your AWS RDS MySQL <span className="mono">users</span> table
            with bcrypt-hashed credentials.
          </p>
        </div>

        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          Protected by parameterized SQL &amp; JWT verification
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <h1>Create account</h1>
          <p className="auth-sub">Register to start managing users, products, and orders.</p>

          {error ? <div className="alert alert-error">{error}</div> : null}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label className="form-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className="input"
                placeholder="Alex Morgan"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="reg-email">
                Work Email
              </label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="alex@company.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                required
              />
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="reg-department">
                  Department
                </label>
                <input
                  id="reg-department"
                  type="text"
                  className="input"
                  placeholder="Cloud Ops"
                  value={form.department}
                  onChange={(e) => updateField('department', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="reg-role">
                  Role
                </label>
                <select
                  id="reg-role"
                  className="select"
                  value={form.role}
                  onChange={(e) => updateField('role', e.target.value)}
                >
                  <option value="manager">Manager</option>
                  <option value="staff">Staff</option>
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="reg-password">
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className="input"
                  placeholder="Min 6 chars"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="reg-confirm">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  className="input"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '4px' }}>
              <UserPlus size={16} />
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
            </button>
          </form>

          <div className="auth-footer-link">
            Already registered? <Link to="/login">Sign in instead</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
