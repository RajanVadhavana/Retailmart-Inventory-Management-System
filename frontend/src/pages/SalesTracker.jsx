import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../App';

function SalesTracker() {
  const [products, setProducts] = useState([]);
  const [todaySales, setTodaySales] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, salesRes] = await Promise.all([
        api.get('/inventory/products'),
        api.get('/analytics/sales-logs'),
      ]);
      setProducts(prodRes.data.data || []);

      const today = new Date().toISOString().split('T')[0];
      const allSales = salesRes.data.data || [];
      const filtered = allSales.filter((s) => {
        const saleDate = new Date(s.timestamp).toISOString().split('T')[0];
        return saleDate === today;
      });
      setTodaySales(filtered);
    } catch (err) {
      console.error('Failed to load sales data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRecordSale = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/analytics/sales', {
        productId,
        quantitySold: parseInt(quantity, 10),
      });
      if (res.data.success) {
        setSuccess(res.data.message);
        setProductId('');
        setQuantity('');
        fetchData();
        setTimeout(() => {
          setShowModal(false);
          setSuccess('');
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record sale.');
    } finally {
      setSubmitting(false);
    }
  };

  const todayRevenue = todaySales.reduce((sum, s) => {
    const price = s.productId?.price || 0;
    return sum + s.quantitySold * price;
  }, 0);

  const todayUnits = todaySales.reduce((sum, s) => sum + s.quantitySold, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-navy-400 animate-pulse-subtle font-medium">Loading sales data...</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 tracking-tight">Sales Tracker</h1>
          <p className="text-sm text-navy-400 mt-0.5">Record sales transactions and track daily performance</p>
        </div>
        <button onClick={() => { setShowModal(true); setError(''); setSuccess(''); }} className="btn-primary">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Record Sale
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-7">
        <div className="card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-navy-400 uppercase tracking-wider">Units Sold Today</p>
            <p className="text-2xl font-bold font-mono text-navy-900 mt-1">{todayUnits}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-warm-50 flex items-center justify-center text-navy-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
          </div>
        </div>
        <div className="card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-navy-400 uppercase tracking-wider">Revenue Today</p>
            <p className="text-2xl font-bold font-mono text-navy-900 mt-1">₹{todayRevenue.toLocaleString('en-IN')}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-warm-50 flex items-center justify-center text-emerald-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Today's Sales Log */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-warm-100 flex justify-between items-center">
          <div>
            <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider">Today's Sales Log</h2>
            <p className="text-[11px] text-navy-400 mt-0.5">{todaySales.length} transactions recorded today</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-warm-50/80">
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Time</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Product</th>
                <th className="text-left px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">SKU</th>
                <th className="text-right px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Qty</th>
                <th className="text-right px-6 py-3 text-[11px] font-bold text-navy-400 uppercase tracking-wider">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-100">
              {todaySales.map((sale) => {
                const product = sale.productId || {};
                return (
                  <tr key={sale._id} className="hover:bg-warm-50/50 transition-colors duration-150">
                    <td className="px-6 py-3.5 text-sm text-navy-500">
                      {new Date(sale.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-3.5 text-sm font-medium text-navy-800">{product.name || '—'}</td>
                    <td className="px-6 py-3.5 mono-value">{product.sku || '—'}</td>
                    <td className="px-6 py-3.5 text-right mono-value">{sale.quantitySold}</td>
                    <td className="px-6 py-3.5 text-right mono-value">₹{((product.price || 0) * sale.quantitySold).toLocaleString('en-IN')}</td>
                  </tr>
                );
              })}
              {todaySales.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-navy-300 text-sm">
                    No sales recorded today. Use the "Record Sale" button to record your first sale.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Sale Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/40 backdrop-blur-sm animate-fade-in">
          <div className="card-elevated w-full max-w-md p-0 overflow-hidden">
            <div className="px-6 py-4 border-b border-warm-100 bg-warm-50/50">
              <h3 className="text-base font-bold text-navy-900">Record New Sale</h3>
              <p className="text-xs text-navy-400 mt-0.5">Log a transaction to update inventory and revenue</p>
            </div>

            <form onSubmit={handleRecordSale} className="p-6 space-y-4">
              <div>
                <label htmlFor="sale-product" className="label-text">Product</label>
                <select
                  id="sale-product"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="input-field"
                  required
                >
                  <option value="">Select a product...</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} — ₹{p.price}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sale-quantity" className="label-text">Quantity Sold</label>
                <input
                  id="sale-quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="input-field font-mono"
                  placeholder="0"
                  required
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 animate-fade-in">
                  <svg className="w-4 h-4 text-rose-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <p className="text-sm text-rose-700 font-medium">{error}</p>
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 animate-fade-in">
                  <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  <p className="text-sm text-emerald-700 font-medium">{success}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
                  {submitting ? 'Recording...' : 'Record Sale'}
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

export default SalesTracker;
