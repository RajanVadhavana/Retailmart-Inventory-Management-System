import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../App';
import MetricCard from '../components/MetricCard';

function InventoryPage() {
  const [batches, setBatches] = useState([]);
  const [products, setProducts] = useState([]);
  const [stockSummary, setStockSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    productId: '',
    batchNo: '',
    quantity: '',
    expiryDate: '',
    receivedDate: new Date().toISOString().split('T')[0],
  });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [batchRes, productRes, summaryRes] = await Promise.all([
        api.get('/inventory/batches?status=Active'),
        api.get('/inventory/products'),
        api.get('/inventory/stock-summary'),
      ]);
      setBatches(batchRes.data.data || []);
      setProducts(productRes.data.data || []);
      setStockSummary(summaryRes.data.data || []);
    } catch (err) {
      console.error('Failed to load inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  const getShelfLifeInfo = (expiryDate) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diffMs = expiry - now;
    const diffHours = diffMs / (1000 * 60 * 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours <= 0) {
      return { label: 'EXPIRED', variant: 'critical', days: 0 };
    }
    if (diffHours <= 48) {
      return { label: `${Math.ceil(diffHours)}h left`, variant: 'critical', days: diffDays };
    }
    if (diffDays <= 14) {
      return { label: `${diffDays} days`, variant: 'warning', days: diffDays };
    }
    return { label: `${diffDays} days`, variant: 'safe', days: diffDays };
  };

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddBatch = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitLoading(true);

    try {
      await api.post('/inventory/batches', {
        ...formData,
        quantity: parseInt(formData.quantity, 10),
      });
      setShowModal(false);
      setFormData({
        productId: '',
        batchNo: '',
        quantity: '',
        expiryDate: '',
        receivedDate: new Date().toISOString().split('T')[0],
      });
      fetchData();
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to add batch.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const totalStock = stockSummary.reduce((sum, s) => sum + s.totalStock, 0);
  const lowStockCount = stockSummary.filter((s) => s.belowSafety).length;
  const expiringCount = batches.filter((b) => getShelfLifeInfo(b.expiryDate).variant !== 'safe').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-navy-400 animate-pulse-subtle font-medium">Loading inventory data...</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 tracking-tight">Inventory Management</h1>
          <p className="text-sm text-navy-400 mt-0.5">Real-time batch tracking and stock monitoring</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Batch
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-7">
        <MetricCard
          label="Total Products"
          value={products.length}
          subtitle="Active catalog items"
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>}
        />
        <MetricCard
          label="Total Stock"
          value={totalStock}
          subtitle="Units across all batches"
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L12 12.75 6.429 9.75m11.142 0l4.179 2.25-4.179 2.25m0 0L12 17.25 6.429 14.25m11.142 0l4.179 2.25L12 21.75l-9.75-5.25 4.179-2.25" /></svg>}
        />
        <MetricCard
          label="Low Stock"
          value={lowStockCount}
          subtitle="Below safety level"
          variant={lowStockCount > 0 ? 'warning' : 'safe'}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" /></svg>}
        />
        <MetricCard
          label="Near Expiry"
          value={expiringCount}
          subtitle="Batches in alert zone"
          variant={expiringCount > 0 ? 'critical' : 'safe'}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
      </div>

      {/* Inventory Table */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-warm-100">
          <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider">Active Batches</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-warm-50/80">
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Product</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">SKU</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Batch №</th>
                <th className="text-right px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Qty</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Category</th>
                <th className="text-right px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Price</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Expiry</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Shelf Life</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-100">
              {batches.map((batch) => {
                const shelf = getShelfLifeInfo(batch.expiryDate);
                const product = batch.productId || {};
                return (
                  <tr key={batch._id} className="hover:bg-warm-50/50 transition-colors duration-150">
                    <td className="px-6 py-3.5 text-sm font-medium text-navy-800">{product.name || '—'}</td>
                    <td className="px-6 py-3.5 mono-value">{product.sku || '—'}</td>
                    <td className="px-6 py-3.5 mono-value">{batch.batchNo}</td>
                    <td className="px-6 py-3.5 text-right mono-value">{batch.quantity}</td>
                    <td className="px-6 py-3.5 text-sm text-navy-500">{product.category || '—'}</td>
                    <td className="px-6 py-3.5 text-right mono-value">₹{product.price?.toFixed(2) || '0.00'}</td>
                    <td className="px-6 py-3.5 text-sm text-navy-500">
                      {new Date(batch.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className={
                        shelf.variant === 'safe' ? 'badge-safe' :
                        shelf.variant === 'warning' ? 'badge-warning' :
                        'badge-critical'
                      }>
                        {shelf.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {batches.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-navy-300 text-sm">
                    No active batches found. Add a batch to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Batch Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/40 backdrop-blur-sm animate-fade-in">
          <div className="card-elevated w-full max-w-lg p-0 overflow-hidden">
            <div className="px-6 py-4 border-b border-warm-100 bg-warm-50/50">
              <h3 className="text-base font-bold text-navy-900">Add New Batch</h3>
              <p className="text-xs text-navy-400 mt-0.5">Register an incoming product batch to inventory</p>
            </div>

            <form onSubmit={handleAddBatch} className="p-6 space-y-4">
              <div>
                <label htmlFor="batch-product" className="label-text">Product</label>
                <select
                  id="batch-product"
                  name="productId"
                  value={formData.productId}
                  onChange={handleFormChange}
                  className="input-field"
                  required
                >
                  <option value="">Select a product...</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="batch-no" className="label-text">Batch Number</label>
                  <input
                    id="batch-no"
                    name="batchNo"
                    type="text"
                    value={formData.batchNo}
                    onChange={handleFormChange}
                    className="input-field font-mono"
                    placeholder="BN-XXX-0000"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="batch-qty" className="label-text">Quantity</label>
                  <input
                    id="batch-qty"
                    name="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={handleFormChange}
                    className="input-field font-mono"
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="batch-expiry" className="label-text">Expiry Date</label>
                  <input
                    id="batch-expiry"
                    name="expiryDate"
                    type="date"
                    value={formData.expiryDate}
                    onChange={handleFormChange}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="batch-received" className="label-text">Received Date</label>
                  <input
                    id="batch-received"
                    name="receivedDate"
                    type="date"
                    value={formData.receivedDate}
                    onChange={handleFormChange}
                    className="input-field"
                  />
                </div>
              </div>

              {submitError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200">
                  <svg className="w-4 h-4 text-rose-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <p className="text-sm text-rose-700 font-medium">{submitError}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitLoading} className="btn-primary disabled:opacity-50">
                  {submitLoading ? 'Adding...' : 'Add Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default InventoryPage;
