import React, { useEffect, useState, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import {
  Monitor,
  Smartphone,
  Plus,
  RefreshCw,
  RotateCw,
  Trash2,
  Copy,
  Check,
  Search,
  ChevronRight,
  MapPin,
  X,
  ListVideo,
  Wifi,
  WifiOff,
} from 'lucide-react';

export const Devices: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const [devices, setDevices] = useState<any[]>([]);
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ONLINE' | 'OFFLINE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // New screen form
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [platform, setPlatform] = useState('ANDROID');
  const [orientation, setOrientation] = useState('PORTRAIT');

  const loadData = async () => {
    try {
      setLoading(true);
      const [devData, playData] = await Promise.all([
        fetchApi<any[]>('/devices'),
        fetchApi<any[]>('/playlists'),
      ]);
      setDevices(devData);
      setPlaylists(playData);
    } catch (err) {
      console.error('Failed to load screens:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const counts = useMemo(() => {
    const online = devices.filter((d) => d.status === 'ONLINE').length;
    const offline = devices.length - online;
    const withPlaylist = devices.filter((d) => d.currentPlaylistId || d.currentPlaylist).length;
    return { total: devices.length, online, offline, withPlaylist };
  }, [devices]);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      if (statusFilter === 'ONLINE' && d.status !== 'ONLINE') return false;
      if (statusFilter === 'OFFLINE' && d.status === 'ONLINE') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = d.name?.toLowerCase().includes(q);
        const matchLoc = d.location?.toLowerCase().includes(q);
        const matchCode = d.pairingCode?.toLowerCase().includes(q);
        if (!matchName && !matchLoc && !matchCode) return false;
      }
      return true;
    });
  }, [devices, statusFilter, searchQuery]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetchApi('/devices/register', {
        method: 'POST',
        body: JSON.stringify({ name, location, platform, orientation }),
      });
      setShowAddModal(false);
      setName('');
      setLocation('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Could not add screen. Please check your license limit.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDevice = async (deviceId: string, deviceName: string) => {
    if (!confirm(`Remove screen "${deviceName}"?`)) return;
    try {
      await fetchApi(`/devices/${deviceId}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to remove screen');
    }
  };

  const handleAssignPlaylist = async (deviceId: string, playlistId: string) => {
    try {
      await fetchApi(`/devices/${deviceId}/playlist`, {
        method: 'PATCH',
        body: JSON.stringify({ playlistId }),
      });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update playlist');
    }
  };

  const handleSendCommand = async (deviceId: string, command: string) => {
    try {
      await fetchApi(`/devices/${deviceId}/command`, {
        method: 'POST',
        body: JSON.stringify({ command }),
      });
      alert('Refresh signal sent to screen!');
    } catch {
      alert('Failed to send refresh signal');
    }
  };

  const handleCopyPairingCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 1800);
  };

  const cardBg = dark
    ? 'bg-slate-900 border-slate-800 text-white'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-sm';

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto space-y-6">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-2xl border p-4 sm:p-5 flex items-center gap-4 ${cardBg}`}>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold leading-tight">{counts.online}</div>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Live Screens
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 sm:p-5 flex items-center gap-4 ${cardBg}`}>
          <div className="w-11 h-11 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0">
            <WifiOff className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold leading-tight">{counts.offline}</div>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Offline Screens
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 sm:p-5 flex items-center gap-4 ${cardBg}`}>
          <div className="w-11 h-11 rounded-2xl bg-[#1677FF] text-white flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold leading-tight">{counts.total}</div>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Total Screens
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-4 sm:p-5 flex items-center gap-4 ${cardBg}`}>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shrink-0">
            <ListVideo className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold leading-tight">{counts.withPlaylist}</div>
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Playing Content
            </div>
          </div>
        </div>
      </div>

      {/* Filter Pills + Search + Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              statusFilter === 'ALL'
                ? 'bg-[#1677FF] text-white shadow-sm'
                : dark
                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Screens ({counts.total})
          </button>
          <button
            onClick={() => setStatusFilter('ONLINE')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              statusFilter === 'ONLINE'
                ? 'bg-emerald-600 text-white shadow-sm'
                : dark
                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Live ({counts.online})
          </button>
          <button
            onClick={() => setStatusFilter('OFFLINE')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              statusFilter === 'OFFLINE'
                ? 'bg-rose-600 text-white shadow-sm'
                : dark
                ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Offline ({counts.offline})
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search screens..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 rounded-full border text-xs focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 focus:border-[#1677FF] ${
                dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
              }`}
            />
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shrink-0 transition"
          >
            <Plus className="w-4 h-4" /> New Screen
          </button>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="py-16 text-center">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-[#1677FF]" />
          <p className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Loading screens...</p>
        </div>
      ) : filteredDevices.length === 0 ? (
        <div className={`rounded-2xl border p-6 ${cardBg}`}>
          <div className="rounded-xl bg-[#FFC107] text-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-sm">
                {devices.length === 0 ? 'No Screen connected!' : 'No matching screens found'}
              </p>
              <p className="text-xs opacity-90">
                {devices.length === 0
                  ? 'Start pairing your screen now to make your content live.'
                  : 'Try clearing your search or filter to see all screens.'}
              </p>
            </div>
            <button
              onClick={() => (devices.length === 0 ? setShowAddModal(true) : (setSearchQuery(''), setStatusFilter('ALL')))}
              className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 shrink-0 transition"
            >
              <span>{devices.length === 0 ? 'Pair Screen' : 'Show All Screens'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDevices.map((device) => {
            const isOnline = device.status === 'ONLINE';
            return (
              <div
                key={device.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition card-glow-hover ${cardBg}`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                      }`}
                    >
                      {device.orientation === 'PORTRAIT' ? (
                        <Smartphone className="w-5 h-5" />
                      ) : (
                        <Monitor className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm truncate">{device.name}</h3>
                      <p className={`text-xs flex items-center gap-1 truncate mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{device.location || 'No location set'}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'
                    }`}
                  >
                    {isOnline ? 'Live' : 'Offline'}
                  </span>
                </div>

                {/* Playlist Selector */}
                <div className="space-y-1.5">
                  <label className={`block text-[11px] font-semibold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Now Playing
                  </label>
                  <select
                    value={device.currentPlaylistId || device.currentPlaylist?.id || ''}
                    onChange={(e) => handleAssignPlaylist(device.id, e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 focus:border-[#1677FF] ${
                      dark
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <option value="">-- Select a Playlist --</option>
                    {playlists.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name} ({pl.items?.length || 0} items)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Pairing Code & Actions */}
                <div className={`pt-3 border-t flex items-center justify-between gap-2 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                  {device.pairingCode ? (
                    <button
                      onClick={() => handleCopyPairingCode(device.pairingCode, device.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 transition ${
                        dark
                          ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-blue-500'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#1677FF]'
                      }`}
                      title="Copy Pairing Code"
                    >
                      {copiedCodeId === device.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>{device.pairingCode}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">{device.orientation}</span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSendCommand(device.id, 'RELOAD')}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition ${
                        dark
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                      title="Refresh Screen"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Refresh</span>
                    </button>

                    <button
                      onClick={() => handleDeleteDevice(device.id, device.name)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                      title="Delete Screen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Screen Modal */}
      {showAddModal &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
            <div
              className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
                dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className={`px-6 py-4 border-b flex items-center justify-between ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                <h2 className="text-base font-bold">New Screen</h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRegister} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Screen Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lobby TV, Reception Standee"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 focus:border-[#1677FF] ${
                      dark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Main Entrance, Floor 2"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 focus:border-[#1677FF] ${
                      dark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Screen Orientation</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setOrientation('PORTRAIT')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition ${
                        orientation === 'PORTRAIT'
                          ? 'bg-blue-50 border-[#1677FF] text-[#1677FF]'
                          : dark
                          ? 'border-slate-700 text-slate-300'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" /> Vertical (Portrait)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrientation('LANDSCAPE')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition ${
                        orientation === 'LANDSCAPE'
                          ? 'bg-blue-50 border-[#1677FF] text-[#1677FF]'
                          : dark
                          ? 'border-slate-700 text-slate-300'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <Monitor className="w-4 h-4" /> Horizontal (Landscape)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Device Type</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30 focus:border-[#1677FF] ${
                      dark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="ANDROID">Android TV / Standee</option>
                    <option value="DESKTOP">Windows / Mac / Linux</option>
                    <option value="WEB">Web Browser</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-[#1677FF] hover:bg-blue-600 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50 mt-2"
                >
                  {submitting ? 'Adding Screen...' : 'Pair Screen'}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
