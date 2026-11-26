import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, ShoppingCart } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import Modal from '../components/Modal';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    user_id: '',
    product_id: '',
    quantity: '1',
    status: 'pending',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/orders', { params });
      setOrders(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch orders.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOrders();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  async function openCreateModal() {
    setFormError('');
    setModalOpen(true);
    try {
      const [usersRes, productsRes] = await Promise.all([
        api.get('/users', { params: { status: 'active' } }),
        api.get('/products', { params: { status: 'active', stock: 'in' } }),
      ]);
      const activeUsers = usersRes.data.data || [];
      const availableProducts = productsRes.data.data || [];
      setUsers(activeUsers);
      setProducts(availableProducts);
      setForm({
        user_id: activeUsers[0]?.id ? String(activeUsers[0].id) : '',
        product_id: availableProducts[0]?.id ? String(availableProducts[0].id) : '',
        quantity: '1',
        status: 'pending',
        notes: '',
      });
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to load customers and products for order creation.'));
    }
  }

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === String(form.product_id)),
    [products, form.product_id]
  );

  const estimatedTotal = useMemo(() => {
    if (!selectedProduct) return 0;
    const qty = Math.max(Number(form.quantity) || 0, 0);
    return Number(selectedProduct.price) * qty;
  }, [selectedProduct, form.quantity]);

  async function handleCreateOrder(e) {
    e.preventDefault();
    setFormError('');

    const qty = Number(form.quantity);
    if (!form.user_id || !form.product_id) {
      setFormError('Please select both a customer and a product.');
      return;
    }
    if (!Number.isInteger(qty) || qty < 1) {
      setFormError('Quantity must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        user_id: Number(form.user_id),
        product_id: Number(form.product_id),
        quantity: qty,
        status: form.status,
        notes: form.notes.trim(),
      });
      setFeedback(`Created order ${res.data.data?.order_number || ''}. Stock updated in MySQL.`);
      setModalOpen(false);
      loadOrders();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to place order.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(orderId, nextStatus) {
    setError('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      setFeedback('Order status updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update order status.'));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Order Management</h2>
          <p>Transactional orders linking users and products with automatic stock deduction.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>New Order</span>
        </button>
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
                placeholder="Search order #, customer, product, SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by order status"
            >
              <option value="">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="cell-sub tabular">{orders.length} orders</div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading-state">Loading orders from AWS RDS...</div>
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <ShoppingCart size={34} />
              <h4>No orders found</h4>
              <p>Place a new order or adjust your search filters.</p>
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
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {order.order_number}
                      </div>
                      {order.notes ? <div className="cell-sub">{order.notes}</div> : null}
                    </td>
                    <td>
                      <div className="cell-title">{order.customer_name}</div>
                      <div className="cell-sub">{order.customer_email}</div>
                    </td>
                    <td>
                      <div className="cell-title">{order.product_name}</div>
                      <div className="cell-sub mono">{order.product_sku}</div>
                    </td>
                    <td className="tabular">{order.quantity}</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      ${Number(order.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ width: '132px', padding: '5px 8px', fontSize: '13px' }}
                        value={order.status}
                        aria-label={`Status for ${order.order_number}`}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="cell-sub">{new Date(order.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        title="Create New Order"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="order-form"
              className="btn btn-primary"
              disabled={submitting || products.length === 0 || users.length === 0}
            >
              {submitting ? 'Submitting...' : 'Place Order'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error">{formError}</div> : null}

        <form id="order-form" className="form-grid" onSubmit={handleCreateOrder}>
          <div className="form-field full">
            <label className="form-label" htmlFor="order-user">
              Customer / Account
            </label>
            <select
              id="order-user"
              className="select"
              value={form.user_id}
              onChange={(e) => setForm((p) => ({ ...p, user_id: e.target.value }))}
              required
            >
              {users.length === 0 ? (
                <option value="">No active users available</option>
              ) : (
                users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="order-product">
              Product
            </label>
            <select
              id="order-product"
              className="select"
              value={form.product_id}
              onChange={(e) => setForm((p) => ({ ...p, product_id: e.target.value }))}
              required
            >
              {products.length === 0 ? (
                <option value="">No in-stock products available</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ${Number(p.price).toFixed(2)} ({p.stock} in stock)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-qty">
              Quantity
            </label>
            <input
              id="order-qty"
              type="number"
              min="1"
              max={selectedProduct?.stock || 9999}
              className="input"
              value={form.quantity}
              onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="order-status">
              Initial Status
            </label>
            <select
              id="order-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              {ORDER_STATUSES.filter((s) => s !== 'cancelled').map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="order-notes">
              Notes (Optional)
            </label>
            <input
              id="order-notes"
              type="text"
              className="input"
              placeholder="Deployment target or purchase reference..."
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          <div
            className="form-field full"
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '12px 14px',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: '13px', color: '#475569', fontWeight: 500 }}>
              Estimated Server Total
            </span>
            <span className="tabular" style={{ fontSize: '18px', fontWeight: 700 }}>
              ${estimatedTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </form>
      </Modal>
    </div>
  );
}
