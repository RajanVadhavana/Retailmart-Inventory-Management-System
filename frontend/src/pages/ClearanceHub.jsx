import { useState, useEffect, useRef } from 'react';
import { api } from '../App';

function ClearanceHub() {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [discount, setDiscount] = useState('20');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [generatedCopy, setGeneratedCopy] = useState('');
  const [displayedCopy, setDisplayedCopy] = useState('');
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const typewriterRef = useRef(null);

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        const res = await api.get('/inventory/near-expiry?days=30');
        setBatches(res.data.data || []);
      } catch (err) {
        console.error('Failed to load near-expiry batches:', err);
      } finally {
        setDataLoading(false);
      }
    };
    fetchBatches();
  }, []);

  useEffect(() => {
    if (!generatedCopy) {
      setDisplayedCopy('');
      return;
    }

    let index = 0;
    setDisplayedCopy('');

    const interval = setInterval(() => {
      if (index < generatedCopy.length) {
        setDisplayedCopy(generatedCopy.substring(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 12);

    typewriterRef.current = interval;
    return () => clearInterval(interval);
  }, [generatedCopy]);

  const getDaysLeft = (expiryDate) => {
    const diff = new Date(expiryDate) - new Date();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const handleGenerate = async () => {
    if (!selectedBatch) return;
    setLoading(true);
    setGeneratedCopy('');
    setDisplayedCopy('');
    setCopied(false);

    const product = selectedBatch.productId || {};

    try {
      const res = await api.post('/campaign/generate', {
        batchInfo: {
          productName: product.name,
          sku: product.sku,
          category: product.category,
          price: product.price,
          batchNo: selectedBatch.batchNo,
          expiryDate: new Date(selectedBatch.expiryDate).toLocaleDateString('en-IN'),
          quantity: selectedBatch.quantity,
        },
        discountPercent: parseInt(discount, 10),
        additionalNotes,
      });

      if (res.data.success) {
        setGeneratedCopy(res.data.data.campaign);
      }
    } catch (err) {
      setGeneratedCopy('⚠ Campaign generation failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = generatedCopy;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-navy-900 tracking-tight">Clearance Hub</h1>
        <p className="text-sm text-navy-400 mt-0.5">AI-powered WhatsApp campaign generator for near-expiry batches</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column — Batch List */}
        <div className="card flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-warm-100 bg-warm-50/50">
            <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider">Near-Expiry Batches</h2>
            <p className="text-[11px] text-navy-400 mt-0.5">{batches.length} batches within 30-day window</p>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[600px]">
            {dataLoading ? (
              <div className="p-8 text-center">
                <p className="text-sm text-navy-300 animate-pulse-subtle">Loading batches...</p>
              </div>
            ) : batches.length === 0 ? (
              <div className="p-8 text-center">
                <svg className="w-10 h-10 text-warm-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-navy-400 font-medium">No near-expiry batches</p>
                <p className="text-xs text-navy-300 mt-1">All stock is within safe shelf-life range</p>
              </div>
            ) : (
              <div className="divide-y divide-warm-100">
                {batches.map((batch) => {
                  const product = batch.productId || {};
                  const daysLeft = getDaysLeft(batch.expiryDate);
                  const isSelected = selectedBatch?._id === batch._id;

                  return (
                    <button
                      key={batch._id}
                      onClick={() => setSelectedBatch(batch)}
                      className={`w-full text-left px-6 py-4 transition-all duration-200 ${
                        isSelected
                          ? 'bg-navy-950 text-white'
                          : 'hover:bg-warm-50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-navy-800'}`}>
                            {product.name || 'Unknown Product'}
                          </p>
                          <p className={`text-xs mt-0.5 font-mono ${isSelected ? 'text-navy-300' : 'text-navy-400'}`}>
                            {product.sku} · Batch {batch.batchNo}
                          </p>
                          <p className={`text-xs mt-1 ${isSelected ? 'text-navy-400' : 'text-navy-300'}`}>
                            {batch.quantity} units · ₹{product.price?.toFixed(2)}
                          </p>
                        </div>
                        <span className={`${
                          daysLeft <= 2
                            ? (isSelected ? 'bg-rose-500/20 text-rose-200 border-rose-400/30' : 'badge-critical')
                            : daysLeft <= 7
                            ? (isSelected ? 'bg-amber-500/20 text-amber-200 border-amber-400/30' : 'badge-warning')
                            : (isSelected ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30' : 'badge-safe')
                        } inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-md border`}>
                          {daysLeft}d
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column — Campaign Generator */}
        <div className="card flex flex-col overflow-hidden">
          {!selectedBatch ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <svg className="w-12 h-12 text-warm-300 mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 011.037-.443 48.282 48.282 0 005.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
              </svg>
              <h3 className="text-base font-semibold text-navy-600 mb-1">Select a Batch</h3>
              <p className="text-sm text-navy-300">Choose a near-expiry batch from the left panel to generate a clearance campaign</p>
            </div>
          ) : (
            <>
              {/* Selected Batch Info */}
              <div className="px-6 py-4 border-b border-warm-100 bg-warm-50/50">
                <h2 className="text-sm font-bold text-navy-800 uppercase tracking-wider">Campaign Generator</h2>
                <p className="text-[11px] text-navy-400 mt-0.5">
                  {selectedBatch.productId?.name} · Batch {selectedBatch.batchNo}
                </p>
              </div>

              <div className="p-6 space-y-4 border-b border-warm-100">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="discount-input" className="label-text">Discount %</label>
                    <input
                      id="discount-input"
                      type="number"
                      min="5"
                      max="90"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="input-field font-mono"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <p className="label-text">Discounted Price</p>
                    <p className="text-lg font-bold font-mono text-navy-900">
                      ₹{((selectedBatch.productId?.price || 0) * (1 - parseInt(discount || '0', 10) / 100)).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="campaign-notes" className="label-text">Additional Notes (Optional)</label>
                  <textarea
                    id="campaign-notes"
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    className="input-field resize-none"
                    rows={2}
                    placeholder="e.g., Available at Counter 3, Minimum 2 units per customer..."
                  />
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Generating with Gemini AI...
                    </span>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
                      </svg>
                      Generate WhatsApp Copy
                    </>
                  )}
                </button>
              </div>

              {/* Generated Output */}
              <div className="flex-1 overflow-y-auto p-6">
                {displayedCopy ? (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[11px] font-bold text-navy-400 uppercase tracking-wider">Generated Campaign Copy</p>
                      <button
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-warm-200 text-navy-600 hover:bg-warm-50 transition-colors duration-150"
                      >
                        {copied ? (
                          <>
                            <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                            <span className="text-emerald-600">Copied!</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9.75a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                            </svg>
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="p-4 rounded-xl bg-warm-50 border border-warm-200 whitespace-pre-wrap text-sm text-navy-800 leading-relaxed font-normal">
                      {displayedCopy}
                      {displayedCopy.length < generatedCopy.length && (
                        <span className="inline-block w-0.5 h-4 bg-navy-900 animate-pulse ml-0.5 align-text-bottom" />
                      )}
                    </div>
                  </div>
                ) : !loading ? (
                  <div className="flex flex-col items-center justify-center h-full text-center py-12">
                    <svg className="w-10 h-10 text-warm-300 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                    </svg>
                    <p className="text-sm text-navy-400 font-medium">Configure discount and generate</p>
                    <p className="text-xs text-navy-300 mt-1">AI will craft a localized WhatsApp campaign message</p>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClearanceHub;
