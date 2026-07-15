import { useState, useEffect } from 'react';
import { api } from '../App';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';

function DemandForecaster() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get('/inventory/products');
        setProducts(res.data.data || []);
      } catch (err) {
        console.error('Failed to load products:', err);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = async (product) => {
    setSelectedProduct(product);
    setSearchTerm(product.name);
    setShowDropdown(false);
    setError('');
    setLoading(true);

    try {
      const res = await api.get(`/analytics/forecast/${product._id}`);
      if (res.data.success) {
        setForecastData(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate forecast.');
      setForecastData(null);
    } finally {
      setLoading(false);
    }
  };

  const buildChartData = () => {
    if (!forecastData) return [];

    const historyPoints = forecastData.history.map((h) => ({
      label: `Day ${h.day}`,
      dayIndex: h.day,
      historical: h.quantity,
      forecast: null,
    }));

    const lastHistorical = forecastData.history[forecastData.history.length - 1];

    const bridgePoint = {
      label: `Day ${lastHistorical.day}`,
      dayIndex: lastHistorical.day,
      historical: lastHistorical.quantity,
      forecast: lastHistorical.quantity,
    };

    historyPoints[historyPoints.length - 1] = bridgePoint;

    const forecastPoints = forecastData.forecast.map((f) => ({
      label: f.date,
      dayIndex: lastHistorical.day + f.day,
      historical: null,
      forecast: f.predictedQuantity,
    }));

    return [...historyPoints, ...forecastPoints];
  };

  const chartData = buildChartData();

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="card p-3 shadow-warm-lg border border-warm-200">
        <p className="text-xs font-bold text-navy-800 mb-1">{label}</p>
        {payload.map((entry) => (
          <p key={entry.dataKey} className="text-xs font-mono" style={{ color: entry.color }}>
            {entry.dataKey === 'historical' ? 'Actual' : 'Forecast'}: {entry.value?.toFixed(1)} units
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-navy-900 tracking-tight">Demand Forecaster</h1>
        <p className="text-sm text-navy-400 mt-0.5">14-day polynomial regression demand projections</p>
      </div>

      {/* Product Search */}
      <div className="card p-6 mb-6">
        <label className="label-text">Select Product</label>
        <div className="relative max-w-lg">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-navy-300" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowDropdown(true);
                if (!e.target.value) {
                  setSelectedProduct(null);
                  setForecastData(null);
                }
              }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              className="input-field pl-10"
              placeholder="Search by product name or SKU..."
            />
          </div>

          {showDropdown && filteredProducts.length > 0 && (
            <div className="absolute z-20 w-full mt-1 card shadow-warm-lg max-h-64 overflow-y-auto">
              {filteredProducts.map((p) => (
                <button
                  key={p._id}
                  onMouseDown={() => handleSelect(p)}
                  className="w-full text-left px-4 py-3 hover:bg-warm-50 transition-colors duration-150 border-b border-warm-50 last:border-0"
                >
                  <span className="text-sm font-medium text-navy-800">{p.name}</span>
                  <span className="ml-2 mono-value text-xs">{p.sku}</span>
                  <span className="float-right text-xs text-navy-300">{p.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 mb-6 animate-fade-in">
          <svg className="w-5 h-5 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" />
          </svg>
          <p className="text-sm text-amber-700 font-medium">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="card p-16 flex flex-col items-center justify-center">
          <svg className="w-8 h-8 text-navy-300 animate-spin mb-3" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm text-navy-400 font-medium">Running polynomial regression model...</p>
        </div>
      )}

      {/* Chart */}
      {!loading && forecastData && selectedProduct && (
        <div className="card p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-navy-900">{selectedProduct.name}</h2>
              <p className="text-xs text-navy-400 mt-0.5">
                <span className="mono-value">{selectedProduct.sku}</span> · {forecastData.history.length} historical data points · 14-day projection
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-navy-700 rounded-full" />
                Historical
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-accent-copper rounded-full border-dashed" style={{ borderTop: '2px dashed #b87333', height: 0 }} />
                Forecast
              </span>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f5ede3" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#627d98' }}
                tickLine={false}
                axisLine={{ stroke: '#eddcca' }}
                interval={Math.max(0, Math.floor(chartData.length / 12))}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#627d98' }}
                tickLine={false}
                axisLine={{ stroke: '#eddcca' }}
                label={{ value: 'Quantity Sold', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#829ab1' } }}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                x={`Day ${forecastData.history[forecastData.history.length - 1]?.day}`}
                stroke="#d4a87a"
                strokeDasharray="4 4"
                label={{ value: 'Today', position: 'top', style: { fontSize: 10, fill: '#a87240' } }}
              />
              <Line
                type="monotone"
                dataKey="historical"
                stroke="#102a43"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#102a43' }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                stroke="#b87333"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 4, fill: '#b87333' }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>

          {/* Forecast Table */}
          <div className="mt-6 pt-5 border-t border-warm-100">
            <h3 className="text-xs font-bold text-navy-500 uppercase tracking-wider mb-3">14-Day Forecast Values</h3>
            <div className="grid grid-cols-7 gap-2">
              {forecastData.forecast.map((f) => (
                <div key={f.day} className="text-center p-2 rounded-lg bg-warm-50 border border-warm-100">
                  <p className="text-[10px] text-navy-400 font-medium">{new Date(f.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</p>
                  <p className="mono-value text-sm font-bold mt-0.5">{f.predictedQuantity.toFixed(1)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !forecastData && !error && (
        <div className="card p-16 flex flex-col items-center justify-center text-center">
          <svg className="w-12 h-12 text-warm-300 mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
          <h3 className="text-base font-semibold text-navy-600 mb-1">Select a Product</h3>
          <p className="text-sm text-navy-300">Choose a product from the search above to generate demand forecast projections</p>
        </div>
      )}
    </div>
  );
}

export default DemandForecaster;
