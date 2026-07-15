function MetricCard({ label, value, subtitle, variant = 'default', icon }) {
  const variants = {
    default: 'bg-white border-warm-200',
    safe: 'bg-emerald-50/60 border-emerald-200',
    warning: 'bg-amber-50/60 border-amber-200',
    critical: 'bg-rose-50/60 border-rose-200',
  };

  const textVariants = {
    default: 'text-navy-900',
    safe: 'text-emerald-700',
    warning: 'text-amber-700',
    critical: 'text-rose-700',
  };

  return (
    <div className={`rounded-xl border p-5 shadow-warm-sm transition-shadow duration-300 hover:shadow-warm-md ${variants[variant]}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-400 mb-1">{label}</p>
          <p className={`text-2xl font-bold font-mono tracking-tight ${textVariants[variant]}`}>{value}</p>
          {subtitle && (
            <p className="text-xs text-navy-400 mt-1 font-medium">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${variant === 'default' ? 'bg-warm-100 text-navy-500' : variant === 'safe' ? 'bg-emerald-100 text-emerald-600' : variant === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export default MetricCard;
