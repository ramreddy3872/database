import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, DollarSign, Package, RefreshCw, ShoppingCart, Users } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import StatCard from '../components/StatCard';
import { OrderStatusDonutChart, RevenueByCategoryChart } from '../components/Charts';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchDashboard() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard metrics from database.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboard();
  }, []);

  const summary = stats?.summary || {
    totalUsers: 0,
    activeUsers: 0,
    totalProducts: 0,
    lowStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Operations Overview</h2>
          <p>Real-time metrics and order analytics queried from AWS RDS MySQL.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={fetchDashboard} disabled={loading}>
          <RefreshCw size={15} />
          <span>{loading ? 'Refreshing...' : 'Refresh Data'}</span>
        </button>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="stats-grid">
        <StatCard
          label="Total Users"
          value={summary.totalUsers}
          meta={`${summary.activeUsers} active accounts`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Catalog Products"
          value={summary.totalProducts}
          meta={`${summary.lowStockProducts} low-stock alerts`}
          icon={Package}
          tone="amber"
        />
        <StatCard
          label="Total Orders"
          value={summary.totalOrders}
          meta={`${summary.pendingOrders} pending fulfillment`}
          icon={ShoppingCart}
          tone="sky"
        />
        <StatCard
          label="Gross Revenue"
          value={`$${Number(summary.totalRevenue).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          meta="Excludes cancelled orders"
          icon={DollarSign}
          tone="green"
        />
      </div>

      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Revenue by Product Category</h3>
              <p className="card-subtitle">Aggregated across active orders in MySQL</p>
            </div>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="loading-state">Loading category analytics...</div>
            ) : (
              <RevenueByCategoryChart data={stats?.charts?.revenueByCategory || []} />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Order Status Distribution</h3>
              <p className="card-subtitle">Fulfillment pipeline breakdown</p>
            </div>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="loading-state">Loading order breakdown...</div>
            ) : (
              <OrderStatusDonutChart data={stats?.charts?.ordersByStatus || []} />
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Recent Orders</h3>
            <p className="card-subtitle">Latest transactions joined with customers and products</p>
          </div>
          <Link to="/orders" className="btn btn-secondary btn-sm">
            <span>View All Orders</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading-state">Loading recent orders...</div>
          ) : !stats?.recentOrders?.length ? (
            <div className="empty-state">
              <h4>No orders found</h4>
              <p>Create your first order on the Orders page to see activity here.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {order.order_number}
                    </td>
                    <td>{order.customer_name}</td>
                    <td>{order.product_name}</td>
                    <td className="tabular">{order.quantity}</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      ${Number(order.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <span className={`badge badge-${order.status}`}>{order.status}</span>
                    </td>
                    <td className="cell-sub">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
