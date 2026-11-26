import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Database, Eye, EyeOff, Lock, ShieldCheck, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in. Check your credentials and try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setEmail('admin@cloudops.io');
    setPassword('Admin@123');
    setError('');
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

          <h2 className="auth-hero-title">Manage users, catalog inventory, and orders on AWS RDS MySQL.</h2>
          <p className="auth-hero-desc">
            Production-ready Express REST API backed by parameterized MySQL queries, bcrypt hashing, and
            JWT-authenticated sessions.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <ShieldCheck size={18} color="#93c5fd" />
              <span>Role-aware JWT authentication &amp; protected API routes</span>
            </div>
            <div className="auth-feature-item">
              <Database size={18} color="#93c5fd" />
              <span>Transactional order creation with real-time stock updates</span>
            </div>
            <div className="auth-feature-item">
              <Zap size={18} color="#93c5fd" />
              <span>Live telemetry charts aggregated directly from MySQL</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '12px', color: '#94a3b8' }}>
          Database target: <span className="mono">rds_app</span> (AWS RDS MySQL)
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <h1>Sign in</h1>
          <p className="auth-sub">Enter your credentials to access the management dashboard.</p>

          {error ? <div className="alert alert-error">{error}</div> : null}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="admin@cloudops.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  style={{ paddingRight: '40px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '4px' }}>
              <Lock size={16} />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="demo-box">
            <div>
              <strong>Seeded Admin:</strong> <span className="mono">admin@cloudops.io</span> /{' '}
              <span className="mono">Admin@123</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemoCredentials}>
              Fill
            </button>
          </div>

          <div className="auth-footer-link">
            Don&apos;t have an account? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
