import { useCallback, useEffect, useMemo, useState } from 'react';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import Modal from '../components/Modal';

const INITIAL_FORM = {
  sku: '',
  name: '',
  category: 'Compute',
  description: '',
  price: '',
  stock: '0',
  status: 'active',
};

const CATEGORY_OPTIONS = ['Compute', 'Networking', 'Storage', 'Security', 'Software', 'Power'];

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (categoryFilter && categoryFilter !== 'all') params.category = categoryFilter;
      if (stockFilter) params.stock = stockFilter;

      const res = await api.get('/products', { params });
      setProducts(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch products.'));
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, stockFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const categories = useMemo(() => {
    const set = new Set(CATEGORY_OPTIONS);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  function openAddModal() {
    setEditingProduct(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setForm({
      sku: product.sku || '',
      name: product.name || '',
      category: product.category || 'Compute',
      description: product.description || '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? 0),
      status: product.status || 'active',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setFormError('');

    const priceNum = Number(form.price);
    const stockNum = Number(form.stock);

    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setFormError('Price must be greater than 0.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setFormError('Stock must be a whole number 0 or greater.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        sku: form.sku.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        price: priceNum,
        stock: stockNum,
        status: form.status,
      };

      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, payload);
        setFeedback(`Updated product "${payload.name}".`);
      } else {
        await api.post('/products', payload);
        setFeedback(`Added product "${payload.name}".`);
      }

      setModalOpen(false);
      loadProducts();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save product.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      setFeedback(`Deleted product "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete product.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Product Catalog</h2>
          <p>Track SKU pricing, inventory stock levels, and hardware/software availability.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} />
          <span>Add Product</span>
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
                placeholder="Search SKU, name, description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="select filter-select"
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              aria-label="Filter by stock level"
            >
              <option value="">All Stock</option>
              <option value="in">In Stock</option>
              <option value="low">Low Stock (1–10)</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
          <div className="cell-sub tabular">{products.length} products</div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading-state">Loading products from AWS RDS...</div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <Package size={34} />
              <h4>No products found</h4>
              <p>Try clearing your filters or add a new product.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th style={{ width: '110px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {p.sku}
                    </td>
                    <td>
                      <div className="cell-title">{p.name}</div>
                      {p.description ? (
                        <div
                          className="cell-sub"
                          style={{
                            maxWidth: '340px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {p.description}
                        </div>
                      ) : null}
                    </td>
                    <td>{p.category}</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      ${Number(p.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          p.stock === 0
                            ? 'badge-cancelled'
                            : p.stock <= 10
                              ? 'badge-pending'
                              : 'badge-active'
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${p.status}`}>{p.status}</span>
                    </td>
                    <td>
                      <div className="action-row">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit product"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => openEditModal(p)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Delete product"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => setDeleteTarget(p)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        title={editingProduct ? `Edit Product — ${editingProduct.sku}` : 'Add New Product'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="product-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error">{formError}</div> : null}

        <form id="product-form" className="form-grid" onSubmit={handleSaveProduct}>
          <div className="form-field">
            <label className="form-label" htmlFor="prod-sku">
              SKU
            </label>
            <input
              id="prod-sku"
              type="text"
              className="input mono"
              placeholder="HW-SRV-009"
              value={form.sku}
              onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prod-category">
              Category
            </label>
            <select
              id="prod-category"
              className="select"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="prod-name">
              Product Name
            </label>
            <input
              id="prod-name"
              type="text"
              className="input"
              placeholder="Enterprise NVMe Array"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prod-price">
              Price (USD)
            </label>
            <input
              id="prod-price"
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              value={form.price}
              onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="prod-stock">
              Stock Quantity
            </label>
            <input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              className="input"
              value={form.stock}
              onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
              required
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="prod-status">
              Catalog Status
            </label>
            <select
              id="prod-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="prod-desc">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              className="textarea"
              placeholder="Technical specifications or notes..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Confirm Product Deletion"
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
              {deleting ? 'Deleting...' : 'Delete Product'}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '14px', color: '#334155' }}>
          Delete <strong>{deleteTarget?.name}</strong> (<span className="mono">{deleteTarget?.sku}</span>)?
          Products linked to existing orders are protected by foreign-key constraints.
        </p>
      </Modal>
    </div>
  );
}
