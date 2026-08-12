import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<any>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [addingNote, setAddingNote] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`/customers/${id}`);
      setCustomer(res.data.data);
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

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setAddingNote(true);
    try {
      await api.post(`/customers/${id}/follow-up`, { note });
      setNote('');
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setAddingNote(false);
    }
  }

  if (loading) return <p className="muted">Loading...</p>;
  if (!customer) return <p className="error-banner">{error || 'Customer not found'}</p>;

  return (
    <div>
      <div className="page-header">
        <h2>{customer.name || '(no name)'}</h2>
        <Link to={`/customers/${id}/edit`} className="btn secondary">Edit</Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="form-grid">
          <div><span className="muted">Mobile:</span> {customer.mobile}</div>
          <div><span className="muted">Email:</span> {customer.email || '-'}</div>
          <div><span className="muted">Business:</span> {customer.businessName || '-'}</div>
          <div><span className="muted">GST:</span> {customer.gstNumber || '-'}</div>
          <div><span className="muted">Type:</span> {customer.customerType}</div>
          <div><span className="muted">Status:</span> <span className={`badge ${customer.status}`}>{customer.status}</span></div>
          <div><span className="muted">Follow-up:</span> {customer.followUpDate ? new Date(customer.followUpDate).toLocaleDateString() : '-'}</div>
          <div><span className="muted">Address:</span> {customer.address || '-'}</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Recent Sales Challans</h3>
        {customer.challans?.length ? (
          <table>
            <thead><tr><th>Challan #</th><th>Status</th><th>Qty</th><th>Date</th></tr></thead>
            <tbody>
              {customer.challans.map((ch: any) => (
                <tr key={ch.id}>
                  <td><Link to={`/challans/${ch.id}`}>{ch.challanNumber}</Link></td>
                  <td><span className={`badge ${ch.status}`}>{ch.status}</span></td>
                  <td>{ch.totalQuantity}</td>
                  <td>{new Date(ch.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No challans yet.</p>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Follow-up Notes</h3>
        <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input placeholder="Add a follow-up note..." value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn" type="submit" disabled={addingNote}>Add</button>
        </form>
        {customer.followUpNotes?.length ? (
          customer.followUpNotes.map((n: any) => (
            <div key={n.id} style={{ borderBottom: '1px solid var(--border)', padding: '10px 0' }}>
              <div>{n.note}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                {n.createdBy?.name || 'Unknown'} &middot; {new Date(n.createdAt).toLocaleString()}
              </div>
            </div>
          ))
        ) : (
          <p className="muted">No follow-up notes yet.</p>
        )}
      </div>
    </div>
  );
}
