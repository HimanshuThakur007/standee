import { useState, useEffect, useMemo } from 'react';
import React from 'react';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import { PageHeader } from '../components/PageHeader.js';
import { KeyRound, Plus, Copy, Check, Trash2, RefreshCw, User, ShieldCheck, ShieldAlert, Cpu, Calendar } from 'lucide-react';

export const Licenses: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const [licenses, setLicenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('ALL');

  // New License form
  const [clientName, setClientName] = useState('');
  const [maxDevices, setMaxDevices] = useState(5);
  const [expiresAt, setExpiresAt] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadLicenses = async () => {
    try {
      setLoading(true);
      const data = await fetchApi<any[]>('/licenses');
      setLicenses(data);
    } catch (err) {
      console.error('Failed to load licenses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLicenses();
  }, []);

  const userBreakdown = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    licenses.forEach((item) => {
      const uName = item.createdBy?.name || 'Main System Admin';
      const uId = item.createdById || 'system';
      if (!counts[uId]) {
        counts[uId] = { name: uName, count: 0 };
      }
      counts[uId].count += 1;
    });
    return Object.entries(counts).map(([id, data]) => ({ id, ...data }));
  }, [licenses]);

  const filteredLicenses = useMemo(() => {
    if (selectedUserFilter === 'ALL') return licenses;
    return licenses.filter((item) => (item.createdById || 'system') === selectedUserFilter);
  }, [licenses, selectedUserFilter]);

  const metrics = useMemo(() => {
    const total = licenses.length;
    const active = licenses.filter((l) => l.status === 'ACTIVE').length;
    const revoked = licenses.filter((l) => l.status !== 'ACTIVE').length;
    const totalAllowedNodes = licenses.reduce((acc, cur) => acc + (cur.maxDevices || 0), 0);
    return { total, active, revoked, totalAllowedNodes };
  }, [licenses]);

  const handleCreateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetchApi('/licenses', {
        method: 'POST',
        body: JSON.stringify({
          clientName,
          maxDevices,
          expiresAt: expiresAt || null,
          notes,
        }),
      });
      setShowAddModal(false);
      setClientName('');
      setNotes('');
      setExpiresAt('');
      loadLicenses();
    } catch (err) {
      alert('Failed to generate license key');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyKey = (key: string, id: string) => {
    navigator.clipboard.writeText(key);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
    try {
      await fetchApi(`/licenses/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      loadLicenses();
    } catch (err) {
      alert('Failed to update license status');
    }
  };

  const handleDeleteLicense = async (id: string) => {
    if (!confirm('Are you sure you want to revoke and delete this license?')) return;
    try {
      await fetchApi(`/licenses/${id}`, { method: 'DELETE' });
      loadLicenses();
    } catch (err) {
      alert('Failed to delete license');
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 py-4 space-y-4 font-sans">
      <PageHeader
        title="Desktop & Standee Licensing"
        subtitle="Provision and bind cryptographic license keys to player display hardware."
        icon={KeyRound}
        iconColor="text-blue-400"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {userBreakdown.length > 0 && (
              <select
                value={selectedUserFilter}
                onChange={(e) => setSelectedUserFilter(e.target.value)}
                className={`text-xs font-semibold rounded-lg px-3 py-1.5 border transition focus:outline-none focus:border-blue-500 ${
                  dark ? 'bg-slate-900 text-slate-200 border-slate-800' : 'bg-white text-slate-800 border-slate-300 shadow-xs'
                }`}
              >
                <option value="ALL">All Scopes ({licenses.length} keys)</option>
                {userBreakdown.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.count} keys)
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowAddModal(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow-sm shadow-blue-600/20 flex items-center gap-1.5 text-xs transition active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" /> Issue License
            </button>
          </div>
        }
      />

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Total Keys</span>
            <KeyRound className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {metrics.total}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Active Keys</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            {metrics.active}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Authorized Nodes</span>
            <Cpu className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {metrics.totalAllowedNodes}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Revoked / Expired</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-400">
            {metrics.revoked}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-500" />
          <p className="text-sm font-medium">Loading Registry...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredLicenses.map((lic) => {
            const isCopied = copiedId === lic.id;
            const creatorName = lic.createdBy?.name || 'Main System Admin';
            const isActive = lic.status === 'ACTIVE';

            return (
              <div
                key={lic.id}
                className={`border rounded-xl p-4 shadow-xs flex flex-col justify-between transition-all duration-150 space-y-3.5 ${
                  dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] hover:border-blue-500/35' : 'bg-white border-slate-200/90 shadow-xs'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Bar: Client Name and Active Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2.5 rounded-lg shrink-0 ${
                        dark ? 'bg-blue-950/40 text-blue-400 border border-blue-900/50' : 'bg-blue-50 text-blue-600 border border-blue-100'
                      }`}>
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className={`font-bold text-sm ${dark ? 'text-white' : 'text-slate-900'}`}>
                          {lic.clientName}
                        </h3>
                        <p className="text-xs text-slate-400">Max Capacity: <strong className="text-blue-400">{lic.maxDevices} Displays</strong></p>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-2xs font-bold tracking-wider uppercase border shrink-0 ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {lic.status}
                    </span>
                  </div>

                  {/* UNTRUNCATED FULL LICENSE KEY CONTAINER */}
                  <div className={`p-3 rounded-lg border space-y-2.5 ${
                    dark ? 'bg-slate-950/70 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span className="font-semibold">License Key:</span>
                        <span className="text-2xs text-blue-400 font-medium">Click to copy</span>
                      </div>

                      {/* Full License Key Display - NEVER TRUNCATED OR CUT OFF */}
                      <button
                        onClick={() => handleCopyKey(lic.licenseKey, lic.id)}
                        className={`w-full p-2.5 text-xs font-mono font-bold rounded-lg border transition flex items-center justify-between gap-2 text-left select-all ${
                          isCopied
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                            : 'bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/25 text-blue-400'
                        }`}
                        title="Click to copy full key"
                      >
                        <span className="break-all tracking-wider text-xs leading-relaxed font-bold">
                          {lic.licenseKey}
                        </span>
                        <span className="shrink-0 p-1.5 rounded-md bg-blue-500/20 text-blue-300">
                          {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        </span>
                      </button>
                    </div>

                    {/* Hardware ID - Full string, NO truncation */}
                    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs pt-1 border-t ${
                      dark ? 'border-slate-800/40 text-slate-400' : 'border-slate-200 text-slate-600 font-medium'
                    }`}>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <Cpu className={`w-3.5 h-3.5 ${dark ? 'text-slate-500' : 'text-slate-400'}`} /> Hardware Binding:
                      </span>
                      <span className={`font-mono text-xs break-all select-all ${
                        lic.hardwareId
                          ? (dark ? 'text-slate-200 font-semibold' : 'text-slate-900 font-bold')
                          : (dark ? 'text-slate-400 italic' : 'text-slate-500 italic')
                      }`}>
                        {lic.hardwareId || 'Unbound (Auto-binds)'}
                      </span>
                    </div>

                    {/* Expiration date */}
                    <div className={`flex items-center justify-between text-xs pt-1 border-t ${
                      dark ? 'border-slate-800/40 text-slate-400' : 'border-slate-200 text-slate-600 font-medium'
                    }`}>
                      <span className="flex items-center gap-1.5">
                        <Calendar className={`w-3.5 h-3.5 ${dark ? 'text-slate-500' : 'text-slate-400'}`} /> Expiry Date:
                      </span>
                      <span className={`font-medium text-xs ${dark ? 'text-slate-200' : 'text-slate-900 font-bold'}`}>
                        {lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString() : 'Never (Lifetime License)'}
                      </span>
                    </div>
                  </div>

                  <div className={`text-xs flex items-center gap-1.5 pt-0.5 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <User className="w-3.5 h-3.5 text-blue-500" />
                    <span>Issued by: <strong className={dark ? 'text-slate-200' : 'text-slate-800'}>{creatorName}</strong></span>
                  </div>
                </div>

                <div className={`pt-3 border-t flex items-center justify-between ${
                  dark ? 'border-slate-800/80' : 'border-slate-200'
                }`}>
                  <button
                    onClick={() => handleToggleStatus(lic.id, lic.status)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                      isActive
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                    }`}
                  >
                    {isActive ? 'Revoke License' : 'Activate License'}
                  </button>

                  <button
                    onClick={() => handleDeleteLicense(lic.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 transition rounded-lg hover:bg-slate-800"
                    title="Delete License"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Issue License Key Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className={`p-6 rounded-2xl border w-full max-w-md shadow-2xl space-y-4 my-8 ${
            dark ? 'bg-[#0B1120] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-blue-400" /> Issue Desktop License Key
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateLicense} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Client / Customer Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Airport Terminal"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Max Devices</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={maxDevices}
                    onChange={(e) => setMaxDevices(Number(e.target.value))}
                    className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Notes / Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Enterprise license for 4K video displays"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                />
              </div>

              <div className={`flex justify-end space-x-2 pt-3 border-t ${
                dark ? 'border-slate-800' : 'border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs shadow-sm shadow-blue-600/20 transition disabled:opacity-50"
                >
                  {submitting ? 'Generating...' : 'Generate License'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
