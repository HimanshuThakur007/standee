import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import { PageHeader } from '../components/PageHeader.js';
import { Calendar, Plus, Trash2, RefreshCw, Clock, User, Monitor, ListVideo, CheckCircle2 } from 'lucide-react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const Schedules: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const [schedules, setSchedules] = useState<any[]>([]);
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('ALL');

  // Form
  const [name, setName] = useState('');
  const [playlistId, setPlaylistId] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('18:00');

  const loadData = async () => {
    try {
      setLoading(true);
      const [schData, plData, devData] = await Promise.all([
        fetchApi<any[]>('/schedules'),
        fetchApi<any[]>('/playlists'),
        fetchApi<any[]>('/devices'),
      ]);
      setSchedules(schData);
      setPlaylists(plData);
      setDevices(devData);
      if (plData.length > 0) setPlaylistId(plData[0].id);
    } catch (err) {
      console.error('Failed to load schedules:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const userBreakdown = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    schedules.forEach((item) => {
      const uName = item.createdBy?.name || 'Main System Admin';
      const uId = item.createdById || 'system';
      if (!counts[uId]) {
        counts[uId] = { name: uName, count: 0 };
      }
      counts[uId].count += 1;
    });
    return Object.entries(counts).map(([id, data]) => ({ id, ...data }));
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    if (selectedUserFilter === 'ALL') return schedules;
    return schedules.filter((item) => (item.createdById || 'system') === selectedUserFilter);
  }, [schedules, selectedUserFilter]);

  const metrics = useMemo(() => {
    const total = schedules.length;
    const globalBroadcasts = schedules.filter((s) => !s.deviceId).length;
    const targeted = schedules.filter((s) => !!s.deviceId).length;
    return { total, globalBroadcasts, targeted };
  }, [schedules]);

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/schedules', {
        method: 'POST',
        body: JSON.stringify({
          name,
          playlistId,
          deviceId: deviceId || null,
          startTime,
          endTime,
          daysOfWeek: [1, 2, 3, 4, 5],
          isActive: true,
        }),
      });
      setShowAddModal(false);
      setName('');
      loadData();
    } catch (err) {
      alert('Failed to create schedule');
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;
    try {
      await fetchApi(`/schedules/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert('Failed to delete schedule');
    }
  };

  return (
    <div className="w-full px-5 sm:px-7 py-5 max-w-7xl mx-auto space-y-5 font-sans">
      <PageHeader
        title="Schedules"
        subtitle="Automatically switch playlists on your screens at specific times."
        icon={Calendar}
        iconColor="text-[#1677FF]"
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
                <option value="ALL">All Schedules ({schedules.length} total)</option>
                {userBreakdown.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.count} dayparts)
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow-sm shadow-blue-600/20 flex items-center gap-1.5 transition text-xs active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" /> Add Schedule
            </button>
          </div>
        }
      />

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Dayparts</span>
            <Calendar className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {metrics.total}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Global Broadcasts</span>
            <Monitor className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            {metrics.globalBroadcasts}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Targeted Screens</span>
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {metrics.targeted}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-blue-500" />
          <p className="text-sm font-medium">Loading Schedules...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredSchedules.map((sch) => {
            const creatorName = sch.createdBy?.name || 'Main System Admin';

            return (
              <div
                key={sch.id}
                className={`border rounded-xl p-4 shadow-xs space-y-3.5 flex flex-col justify-between transition-all duration-150 ${
                  dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] hover:border-blue-500/35' : 'bg-white border-slate-200/90 shadow-xs'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2 rounded-lg shrink-0 ${
                        dark ? 'bg-blue-950/40 text-blue-400 border border-blue-900/50' : 'bg-blue-50 text-blue-600 border border-blue-100'
                      }`}>
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className={`font-bold text-sm truncate ${dark ? 'text-white' : 'text-slate-900'}`}>
                          {sch.name}
                        </h3>
                        <p className={`text-xs flex items-center gap-1.5 truncate ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                          <ListVideo className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span>Loop: <strong className={dark ? 'text-slate-200' : 'text-slate-800 font-bold'}>{sch.playlist?.name || 'Unassigned'}</strong></span>
                        </p>
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3" /> {creatorName}
                        </span>
                      </div>
                    </div>

                    <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-2xs font-bold rounded-full border border-emerald-500/20 tracking-wider uppercase shrink-0">
                      ACTIVE
                    </span>
                  </div>

                  <div className={`p-3 rounded-lg border space-y-2 text-xs ${
                    dark ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className={`flex items-center gap-1.5 ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                        <Clock className="w-3.5 h-3.5 text-blue-500" /> Time Window:
                      </span>
                      <span className={`font-mono font-bold text-xs ${dark ? 'text-white' : 'text-slate-900'}`}>
                        {sch.startTime} — {sch.endTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className={`flex items-center gap-1.5 ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                        <Monitor className="w-3.5 h-3.5 text-slate-500" /> Target Screen:
                      </span>
                      <span className={`font-semibold ${dark ? 'text-slate-200' : 'text-slate-900 font-bold'}`}>
                        {sch.device ? sch.device.name : 'All Displays (Global Broadcast)'}
                      </span>
                    </div>

                    <div className={`pt-2 border-t flex items-center gap-1 ${dark ? 'border-slate-800/40' : 'border-slate-200'}`}>
                      {DAYS.map((day, idx) => {
                        const isDayActive = idx < 5;
                        return (
                          <span
                            key={day}
                            className={`px-2 py-0.5 text-2xs font-mono font-bold rounded ${
                              isDayActive
                                ? 'bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                                : dark ? 'bg-slate-800/40 text-slate-600 border border-slate-800' : 'bg-slate-200/60 text-slate-400 border border-slate-200'
                            }`}
                          >
                            {day}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className={`flex items-center justify-between pt-2.5 border-t ${
                  dark ? 'border-slate-800/80' : 'border-slate-200'
                }`}>
                  <span className="text-xs text-slate-400">
                    Recurring Daypart Loop
                  </span>
                  <button
                    onClick={() => handleDeleteSchedule(sch.id)}
                    className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 transition p-1 rounded hover:bg-slate-800"
                    title="Delete Schedule"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Schedule Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className={`border rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4 my-8 ${
            dark ? 'bg-[#0B1120] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-400" /> Create Timed Schedule
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Schedule Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lunch Hour Broadcast Offer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Select Loop Playlist</label>
                <select
                  value={playlistId}
                  onChange={(e) => setPlaylistId(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                >
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Target Screen Node</label>
                <select
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                >
                  <option value="">All Displays (Global Broadcast)</option>
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.orientation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                </div>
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
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs shadow-sm shadow-blue-600/20 transition"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
