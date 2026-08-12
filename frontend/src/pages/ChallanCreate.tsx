import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

interface LineItem {
  productId: number;
  productLabel: string;
  quantity: number;
}

export default function ChallanCreate() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedQty, setSelectedQty] = useState('1');
  const [items, setItems] = useState<LineItem[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/customers', { params: { limit: 100 } }).then((res) => setCustomers(res.data.data));
    api.get('/products', { params: { limit: 100 } }).then((res) => setProducts(res.data.data));
  }, []);

  function addItem() {
    setError('');
    if (!selectedProductId || Number(selectedQty) <= 0) {
      setError('Select a product and a valid quantity');
      return;
    }
    const product = products.find((p) => p.id === Number(selectedProductId));
    if (!product) return;

    if (items.some((i) => i.productId === product.id)) {
      setError('This product is already in the challan. Remove it first to change the quantity.');
      return;
    }

    setItems((prev) => [
      ...prev,
      { productId: product.id, productLabel: `${product.name} (${product.sku})`, quantity: Number(selectedQty) },
    ]);
    setSelectedProductId('');
    setSelectedQty('1');
  }

  function removeItem(productId: number) {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!customerId) {
      setError('Select a customer');
      return;
    }
    if (items.length === 0) {
      setError('Add at least one product');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/challans', {
        customerId: Number(customerId),
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      navigate(`/challans/${res.data.data.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>New Sales Challan</h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-field" style={{ maxWidth: 400, marginBottom: 20 }}>
          <label>Customer *</label>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Select customer...</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name} - {c.mobile}</option>
            ))}
          </select>
        </div>

        <h3>Add Products</h3>
        <div className="toolbar" style={{ alignItems: 'flex-end' }}>
          <div className="form-field" style={{ minWidth: 260 }}>
            <label>Product</label>
            <select value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}>
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku}) - Stock: {p.currentStock}</option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ maxWidth: 100 }}>
            <label>Quantity</label>
            <input type="number" min="1" value={selectedQty} onChange={(e) => setSelectedQty(e.target.value)} />
          </div>
          <button type="button" className="btn secondary" onClick={addItem}>Add Item</button>
        </div>

        {items.length > 0 && (
          <table style={{ marginTop: 16 }}>
            <thead><tr><th>Product</th><th>Quantity</th><th></th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.productLabel}</td>
                  <td>{item.quantity}</td>
                  <td><button type="button" className="link-btn" onClick={() => removeItem(item.productId)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="row-actions" style={{ marginTop: 20 }}>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save as Draft'}
          </button>
          <button className="btn secondary" type="button" onClick={() => navigate('/challans')}>Cancel</button>
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
          Challan is saved as Draft. Stock is only reduced once you confirm it from the challan detail page.
        </p>
      </form>
    </div>
  );
}
