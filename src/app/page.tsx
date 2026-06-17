'use client';

import { useState, useEffect } from 'react';
import { analytics } from '@/lib/analytics';

export default function CombinedWorkspacePage() {
  const [store, setStore] = useState({ accepted: [], rejected: [] });
  const [inputValue, setInputValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const fetchStore = async () => {
    const res = await fetch('/api/events');
    const data = await res.json();
    setStore(data);
  };

  useEffect(() => {
    fetchStore();
    const interval = setInterval(fetchStore, 1500);
    return () => clearInterval(interval);
  }, []);

  const handleValidTrack = () => {
    const numericValue = parseFloat(inputValue);
    if (isNaN(numericValue)) return alert("Enter a valid number!");
    analytics.track('checkout_started', { cart_value: numericValue });
    setInputValue('');
  };

  const handleForcedRejectionTrack = () => {
    // @ts-ignore
    analytics.track('checkout_started', { cart_value: inputValue });
    setInputValue('');
  };

  const handleUnknownTrack = () => {
    analytics.track('experimental_feature_hovered', { custom_flag: true });
  };

  const allEvents = [
    ...store.accepted.map((e: any) => ({ ...e, validation_status: 'valid' })),
    ...store.rejected
  ].sort((a, b) => new Date(b.context.timestamp).getTime() - new Date(a.context.timestamp).getTime());

  const filteredEvents = allEvents.filter((evt) => {
    if (statusFilter !== 'all' && evt.validation_status !== statusFilter) return false;
    if (selectedSessionId && evt.context.session_id !== selectedSessionId) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* CLIENT BOUNDARY INPUT BOX CONTROLS */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit space-y-6">
          <div data-analytics-location="sandbox_form">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Sandbox Input Form</h2>
            <p className="text-slate-500 text-xs mb-4">The text field returns raw strings. Use buttons to pass types.</p>
            
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">Cart Value Value</label>
            <input
              type="text"
              placeholder="e.g. 150.00"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono mb-4 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              data-analytics-label="cart_value_input_field"
            />

            <div className="space-y-2">
              <button onClick={handleValidTrack} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition">
                Cast to Number & Send (Warehouse)
              </button>
              <button onClick={handleForcedRejectionTrack} className="w-full py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold hover:bg-rose-100 transition">
                Send Raw Input String (Trigger DLQ)
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4" data-analytics-location="quick_actions_bar">
            <button onClick={handleUnknownTrack} data-analytics-label="unknown_event_trigger" className="w-full py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold hover:bg-amber-100 transition">
              Trigger Unplanned Event
            </button>
          </div>
        </div>

        {/* LOG STREAM TRACKER INSPECTOR LIST VIEW */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-sm font-bold text-slate-800">Telemetry Inspector Stream</span>
            <div className="flex gap-1.5">
              {['all', 'valid', 'invalid_payload', 'unknown_event'].map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1 text-[10px] uppercase font-bold tracking-wider rounded-md transition ${statusFilter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* SESSION ISOLATION HEADER */}
          {selectedSessionId && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex justify-between items-center">
              <span className="text-xs text-blue-800 font-bold">
                Isolating Session: <span className="font-mono">{selectedSessionId.slice(0, 8)}...</span>
              </span>
              <button 
                onClick={() => setSelectedSessionId(null)}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 underline"
              >
                Clear Filter ✕
              </button>
            </div>
          )}

          <div className="space-y-3">
            {filteredEvents.map((evt: any, i) => {
              const isErr = evt.validation_status !== 'valid';
              return (
                <div key={i} className={`p-4 bg-white border rounded-xl shadow-sm border-l-4 ${isErr ? 'border-l-rose-500 border-rose-100' : 'border-l-emerald-500 border-slate-200'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${evt.validation_status === 'valid' ? 'bg-emerald-100 text-emerald-800' : evt.validation_status === 'unknown_event' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>{evt.validation_status}</span>
                      <span className="font-mono font-bold text-slate-800 text-sm">{evt.event_name}</span>
                    </div>
                    <button
                      onClick={() => setSelectedSessionId(evt.context.session_id)}
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono border transition ${
                        selectedSessionId === evt.context.session_id 
                          ? 'bg-blue-600 text-white border-blue-600' 
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {evt.context.session_id.slice(0, 8)}
                    </button>
                  </div>

                  <div className="flex gap-2 mb-3 text-[11px] font-mono text-slate-500">
                    <span>📍 {evt.context.ui?.location}</span>
                    <span>🏷️ {evt.context.ui?.label}</span>
                  </div>

                  {evt.errors && <div className="mb-2 p-2 bg-rose-50 text-rose-800 font-mono text-[11px] rounded border border-rose-100"><strong>Errors:</strong> {JSON.stringify(evt.errors)}</div>}
                  
                  <pre className="text-[11px] font-mono bg-slate-950 text-slate-200 p-2.5 rounded overflow-x-auto max-h-32">{JSON.stringify(evt.properties, null, 2)}</pre>
                </div>
              );
            })}
            {filteredEvents.length === 0 && <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-400 text-sm">No telemetry matching active dashboard filter constraints.</div>}
          </div>
        </div>

      </div>
    </div>
  );
}