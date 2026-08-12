import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [quantity, setQuantity] = useState('');
  const [movementType, setMovementType] = useState('IN');
  const [reason, setReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!quantity || Number(quantity) <= 0) {
      setError('Enter a valid quantity');
      return;
    }
    setAdjusting(true);
    try {
      await api.post(`/products/${id}/stock`, {
        quantity: Number(quantity),
        movementType,
        reason,
      });
      setQuantity('');
      setReason('');
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setAdjusting(false);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;
  if (!product) return <p className="error-banner">{error || 'Product not found'}</p>;

  return (
    <div>
      <div className="page-header">
        <h2>{product.name}</h2>
        <Link to={`/products/${id}/edit`} className="btn secondary">Edit</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="form-grid">
          <div><span className="muted">SKU:</span> {product.sku}</div>
          <div><span className="muted">Category:</span> {product.category || '-'}</div>
          <div><span className="muted">Unit Price:</span> ₹{Number(product.unitPrice).toFixed(2)}</div>
          <div>
            <span className="muted">Current Stock:</span>{' '}
            <strong style={{ color: product.currentStock <= product.minStockAlert ? 'var(--danger)' : undefined }}>
              {product.currentStock}
            </strong>
          </div>
          <div><span className="muted">Min Stock Alert:</span> {product.minStockAlert}</div>
          <div><span className="muted">Location:</span> {product.location || '-'}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Adjust Stock</h3>
        <form onSubmit={handleAdjust} className="toolbar" style={{ alignItems: 'flex-end' }}>
          <div className="form-field">
            <label>Type</label>
            <select value={movementType} onChange={(e) => setMovementType(e.target.value)}>
              <option value="IN">Stock IN</option>
              <option value="OUT">Stock OUT</option>
            </select>
          </div>
          <div className="form-field">
            <label>Quantity</label>
            <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div className="form-field" style={{ minWidth: 220 }}>
            <label>Reason</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Purchase order, damage, correction" />
          </div>
          <button className="btn" type="submit" disabled={adjusting}>
            {adjusting ? 'Saving...' : 'Apply'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Stock Movement Log</h3>
        {product.stockMovements?.length ? (
          <table>
            <thead><tr><th>Type</th><th>Qty</th><th>Reason</th><th>By</th><th>Date</th></tr></thead>
            <tbody>
              {product.stockMovements.map((m: any) => (
                <tr key={m.id}>
                  <td><span className={`badge ${m.movementType === 'IN' ? 'ACTIVE' : 'INACTIVE'}`}>{m.movementType}</span></td>
                  <td>{m.quantity}</td>
                  <td>{m.reason || '-'}</td>
                  <td>{m.createdBy?.name || 'System'}</td>
                  <td>{new Date(m.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No stock movements yet.</p>
        )}
      </div>
    </div>
  );
}
