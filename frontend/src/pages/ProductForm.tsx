import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

const emptyForm = {
  name: '',
  sku: '',
  category: '',
  unitPrice: '',
  currentStock: '0',
  minStockAlert: '0',
  location: '',
};

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/products/${id}`)
      .then((res) => {
        const p = res.data.data;
        setForm({
          name: p.name || '',
          sku: p.sku || '',
          category: p.category || '',
          unitPrice: String(p.unitPrice ?? ''),
          currentStock: String(p.currentStock ?? 0),
          minStockAlert: String(p.minStockAlert ?? 0),
          location: p.location || '',
        });
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/products/${id}`, {
          name: form.name,
          sku: form.sku,
          category: form.category,
          unitPrice: Number(form.unitPrice),
          minStockAlert: Number(form.minStockAlert),
          location: form.location,
        });
      } else {
        await api.post('/products', {
          name: form.name,
          sku: form.sku,
          category: form.category,
          unitPrice: Number(form.unitPrice),
          currentStock: Number(form.currentStock),
          minStockAlert: Number(form.minStockAlert),
          location: form.location,
        });
      }
      navigate('/products');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;

  return (
    <div>
      <div className="page-header">
        <h2>{isEdit ? 'Edit Product' : 'Add Product'}</h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label>Product Name *</label>
            <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
          </div>
          <div className="form-field">
            <label>SKU / Code *</label>
            <input value={form.sku} onChange={(e) => update('sku', e.target.value)} required />
          </div>
          <div className="form-field">
            <label>Category</label>
            <input value={form.category} onChange={(e) => update('category', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Unit Price *</label>
            <input type="number" step="0.01" min="0" value={form.unitPrice} onChange={(e) => update('unitPrice', e.target.value)} required />
          </div>
          {!isEdit && (
            <div className="form-field">
              <label>Opening Stock</label>
              <input type="number" min="0" value={form.currentStock} onChange={(e) => update('currentStock', e.target.value)} />
            </div>
          )}
          <div className="form-field">
            <label>Minimum Stock Alert</label>
            <input type="number" min="0" value={form.minStockAlert} onChange={(e) => update('minStockAlert', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Location / Warehouse</label>
            <input value={form.location} onChange={(e) => update('location', e.target.value)} />
          </div>
        </div>

        {isEdit && (
          <p className="muted" style={{ fontSize: 12 }}>
            To change stock quantity, use "Adjust Stock" on the product detail page (it keeps a movement log).
          </p>
        )}

        <div className="row-actions" style={{ marginTop: 10 }}>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
          </button>
          <button className="btn secondary" type="button" onClick={() => navigate('/products')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
