import { useState, useEffect } from 'react';
import { api } from '../App';
import MetricCard from '../components/MetricCard';
import {
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/analytics/dashboard');
        if (res.data.success) {
          setStats(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="card p-3 shadow-warm-lg border border-warm-200">
        <p className="text-xs font-bold text-navy-800 mb-1">{label}</p>
        {payload.map((entry) => (
          <p key={entry.dataKey} className="text-xs font-mono" style={{ color: entry.color }}>
            {entry.dataKey === 'units' ? 'Units' : entry.dataKey === 'revenue' ? 'Revenue' : entry.name}: {
              entry.dataKey === 'revenue' ? `₹${entry.value?.toLocaleString('en-IN')}` : entry.value
            }
          </p>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-navy-400 animate-pulse-subtle font-medium">Loading dashboard...</div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-navy-400 font-medium">Failed to load dashboard data.</div>
      </div>
    );
  }

  const { kpis, categoryBreakdown, dailySalesTrend, criticalAlerts } = stats;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-navy-900 tracking-tight">Operations Dashboard</h1>
        <p className="text-sm text-navy-400 mt-0.5">Bhavnagar RetailMart — Real-time store overview</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-7">
        <MetricCard
          label="Total Products"
          value={kpis.totalProducts}
          subtitle="Active catalog"
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" /></svg>}
        />
        <MetricCard
          label="Total Stock"
          value={kpis.totalStock}
          subtitle="Active units"
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L12 12.75 6.429 9.75m11.142 0l4.179 2.25-4.179 2.25m0 0L12 17.25 6.429 14.25m11.142 0l4.179 2.25L12 21.75l-9.75-5.25 4.179-2.25" /></svg>}
        />
        <MetricCard
          label="Low Stock"
          value={kpis.lowStockCount}
          subtitle="Below safety"
          variant={kpis.lowStockCount > 0 ? 'warning' : 'safe'}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" /></svg>}
        />
        <MetricCard
          label="Expiring (7d)"
          value={kpis.expiringCount}
          subtitle="Batches at risk"
          variant={kpis.expiringCount > 0 ? 'critical' : 'safe'}
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
        <MetricCard
          label="30d Revenue"
          value={`₹${kpis.totalRevenue30d?.toLocaleString('en-IN')}`}
          subtitle="Last 30 days"
          icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-7">
        {/* Sales Trend Chart */}
        <div className="lg:col-span-2 card p-6">
          <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider mb-4">30-Day Sales Trend</h2>
          {dailySalesTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={dailySalesTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#102a43" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#102a43" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5ede3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: '#627d98' }}
                  tickLine={false}
                  axisLine={{ stroke: '#eddcca' }}
                  tickFormatter={(d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  interval={Math.max(0, Math.floor(dailySalesTrend.length / 8))}
                />
                <YAxis tick={{ fontSize: 10, fill: '#627d98' }} tickLine={false} axisLine={{ stroke: '#eddcca' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="units" stroke="#102a43" strokeWidth={2} fill="url(#salesGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-navy-300 text-sm">No sales data available</div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="card p-6">
          <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider mb-4">Stock by Category</h2>
          {categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ top: 5, right: 20, left: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5ede3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#627d98' }} tickLine={false} axisLine={{ stroke: '#eddcca' }} />
                <YAxis
                  type="category"
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#334e68' }}
                  tickLine={false}
                  axisLine={false}
                  width={90}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="stock" fill="#243b53" radius={[0, 4, 4, 0]} barSize={18} name="Units" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-navy-300 text-sm">No stock data</div>
          )}
        </div>
      </div>

      {/* Critical Alerts */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-warm-100">
          <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider">Critical Alerts</h2>
          <p className="text-[11px] text-navy-400 mt-0.5">{criticalAlerts.length} items requiring attention</p>
        </div>
        <div className="divide-y divide-warm-100">
          {criticalAlerts.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-sm text-emerald-600 font-medium">✓ All systems nominal — no critical alerts</p>
            </div>
          ) : (
            criticalAlerts.map((alert, idx) => (
              <div key={idx} className={`px-6 py-3.5 flex items-center gap-4 ${
                alert.severity === 'critical' ? 'bg-rose-50/40' : 'bg-amber-50/40'
              }`}>
                <span className={alert.severity === 'critical' ? 'badge-critical' : 'badge-warning'}>
                  {alert.type === 'low_stock' ? 'LOW STOCK' : 'EXPIRING'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-800 truncate">{alert.product}</p>
                  <p className="text-xs text-navy-400 font-mono">{alert.sku}</p>
                </div>
                <div className="text-right">
                  {alert.type === 'low_stock' ? (
                    <p className="text-sm font-mono text-navy-600">
                      <span className={alert.severity === 'critical' ? 'text-rose-600 font-bold' : 'text-amber-600 font-bold'}>
                        {alert.currentStock}
                      </span>
                      <span className="text-navy-300"> / {alert.safetyLevel}</span>
                    </p>
                  ) : (
                    <p className="text-sm font-mono">
                      <span className={alert.severity === 'critical' ? 'text-rose-600 font-bold' : 'text-amber-600 font-bold'}>
                        {alert.daysLeft}d left
                      </span>
                      <span className="text-navy-300"> · {alert.quantity} units</span>
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
