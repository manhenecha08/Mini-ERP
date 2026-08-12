import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

export default function ChallanDetail() {
  const { id } = useParams();
  const [challan, setChallan] = useState<any>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`/challans/${id}`);
      setChallan(res.data.data);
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

  async function handleConfirm() {
    setError('');
    setSuccess('');
    setActionLoading(true);
    try {
      await api.post(`/challans/${id}/confirm`);
      setSuccess('Challan confirmed. Stock has been updated.');
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    if (!window.confirm('Are you sure you want to cancel this challan?')) return;
    setError('');
    setSuccess('');
    setActionLoading(true);
    try {
      await api.post(`/challans/${id}/cancel`);
      setSuccess('Challan cancelled.');
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;
  if (!challan) return <p className="error-banner">{error || 'Challan not found'}</p>;

  return (
    <div>
      <div className="page-header">
        <h2>{challan.challanNumber}</h2>
        <span className={`badge ${challan.status}`}>{challan.status}</span>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <div className="card">
        <div className="form-grid">
          <div><span className="muted">Customer:</span> <Link to={`/customers/${challan.customer?.id}`}>{challan.customer?.name}</Link></div>
          <div><span className="muted">Mobile:</span> {challan.customer?.mobile}</div>
          <div><span className="muted">Total Quantity:</span> {challan.totalQuantity}</div>
          <div><span className="muted">Created By:</span> {challan.createdBy?.name || '-'}</div>
          <div><span className="muted">Created Date:</span> {new Date(challan.createdAt).toLocaleString()}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Items</h3>
        <table>
          <thead><tr><th>Product</th><th>SKU</th><th>Unit Price (at time of order)</th><th>Qty</th></tr></thead>
          <tbody>
            {challan.items?.map((item: any) => (
              <tr key={item.id}>
                <td>{item.productNameSnap}</td>
                <td>{item.productSkuSnap}</td>
                <td>₹{Number(item.unitPriceSnap).toFixed(2)}</td>
                <td>{item.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {challan.status === 'DRAFT' && (
        <div className="row-actions">
          <button className="btn success" onClick={handleConfirm} disabled={actionLoading}>
            {actionLoading ? 'Processing...' : 'Confirm Challan (reduces stock)'}
          </button>
          <button className="btn danger" onClick={handleCancel} disabled={actionLoading}>
            Cancel Challan
          </button>
        </div>
      )}
      {challan.status === 'CONFIRMED' && (
        <div className="row-actions">
          <button className="btn danger" onClick={handleCancel} disabled={actionLoading}>
            Cancel Challan (restores stock)
          </button>
        </div>
      )}
    </div>
  );
}
