import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, apiErrorMessage } from '../api/client';

const emptyForm = {
  name: '',
  mobile: '',
  email: '',
  businessName: '',
  gstNumber: '',
  customerType: 'RETAIL',
  address: '',
  status: 'LEAD',
  followUpDate: '',
  notes: '',
};

export default function CustomerForm() {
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
      .get(`/customers/${id}`)
      .then((res) => {
        const c = res.data.data;
        setForm({
          name: c.name || '',
          mobile: c.mobile || '',
          email: c.email || '',
          businessName: c.businessName || '',
          gstNumber: c.gstNumber || '',
          customerType: c.customerType || 'RETAIL',
          address: c.address || '',
          status: c.status || 'LEAD',
          followUpDate: c.followUpDate ? c.followUpDate.slice(0, 10) : '',
          notes: c.notes || '',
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
      const payload = { ...form, email: form.email || null, followUpDate: form.followUpDate || null };
      if (isEdit) {
        await api.put(`/customers/${id}`, payload);
      } else {
        await api.post('/customers', payload);
      }
      navigate('/customers');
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
        <h2>{isEdit ? 'Edit Customer' : 'Add Customer'}</h2>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label>Customer Name *</label>
            <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
          </div>
          <div className="form-field">
            <label>Mobile Number *</label>
            <input value={form.mobile} onChange={(e) => update('mobile', e.target.value)} required />
          </div>
          <div className="form-field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Business Name</label>
            <input value={form.businessName} onChange={(e) => update('businessName', e.target.value)} />
          </div>
          <div className="form-field">
            <label>GST Number (optional)</label>
            <input value={form.gstNumber} onChange={(e) => update('gstNumber', e.target.value)} />
          </div>
          <div className="form-field">
            <label>Customer Type</label>
            <select value={form.customerType} onChange={(e) => update('customerType', e.target.value)}>
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </select>
          </div>
          <div className="form-field">
            <label>Status</label>
            <select value={form.status} onChange={(e) => update('status', e.target.value)}>
              <option value="LEAD">Lead</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div className="form-field">
            <label>Follow-up Date</label>
            <input type="date" value={form.followUpDate} onChange={(e) => update('followUpDate', e.target.value)} />
          </div>
          <div className="form-field full">
            <label>Address</label>
            <input value={form.address} onChange={(e) => update('address', e.target.value)} />
          </div>
          <div className="form-field full">
            <label>Notes</label>
            <textarea rows={3} value={form.notes} onChange={(e) => update('notes', e.target.value)} />
          </div>
        </div>

        <div className="row-actions" style={{ marginTop: 10 }}>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Update Customer' : 'Create Customer'}
          </button>
          <button className="btn secondary" type="button" onClick={() => navigate('/customers')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
