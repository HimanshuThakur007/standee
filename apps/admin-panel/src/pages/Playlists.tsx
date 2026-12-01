import React, { useEffect, useState, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { fetchApi, getMediaUrl } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import {
  ListVideo,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Monitor,
  Search,
  Send,
  X,
  Check,
  Film,
  Layers,
} from 'lucide-react';

interface SequenceItemConfig {
  mediaId: string;
  name: string;
  thumbnailUrl?: string;
  url?: string;
  type: string;
  durationSeconds: number;
  transition: 'FADE' | 'SLIDE_LEFT' | 'ZOOM' | 'NONE';
}

export const Playlists: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const [playlists, setPlaylists] = useState<any[]>([]);
  const [mediaItems, setMediaItems] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'DATE' | 'NAME'>('DATE');

  // Create/Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [layout, setLayout] = useState('FULLSCREEN');
  const [tickerText, setTickerText] = useState('');
  const [sequence, setSequence] = useState<SequenceItemConfig[]>([]);
  const [saving, setSaving] = useState(false);

  // Publish Modal
  const [publishTarget, setPublishTarget] = useState<any | null>(null);
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [plData, medData, devData] = await Promise.all([
        fetchApi<any[]>('/playlists'),
        fetchApi<any[]>('/media'),
        fetchApi<any[]>('/devices'),
      ]);
      setPlaylists(plData);
      setMediaItems(medData);
      setDevices(devData);
    } catch (err) {
      console.error('Failed to load playlists:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredPlaylists = useMemo(() => {
    let list = playlists.filter((p) => {
      if (!searchQuery.trim()) return true;
      return p.name?.toLowerCase().includes(searchQuery.toLowerCase());
    });
    list = [...list].sort((a, b) => {
      if (sortBy === 'NAME') return (a.name || '').localeCompare(b.name || '');
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
    return list;
  }, [playlists, searchQuery, sortBy]);

  const openCreateModal = () => {
    setEditingPlaylistId(null);
    setName('');
    setDescription('');
    setLayout('FULLSCREEN');
    setTickerText('');
    setSequence([]);
    setShowModal(true);
  };

  const openEditModal = (pl: any) => {
    setEditingPlaylistId(pl.id);
    setName(pl.name);
    setDescription(pl.description || '');
    setLayout(pl.layout || 'FULLSCREEN');
    setTickerText(pl.tickerText || '');
    const existingSeq: SequenceItemConfig[] = (pl.items || []).map((item: any) => ({
      mediaId: item.mediaId,
      name: item.media?.name || 'Media File',
      thumbnailUrl: item.media?.thumbnailUrl,
      url: item.media?.url,
      type: item.media?.type || 'IMAGE',
      durationSeconds: item.durationSeconds || 10,
      transition: item.transition || 'FADE',
    }));
    setSequence(existingSeq);
    setShowModal(true);
  };

  const openPublishModal = (pl: any) => {
    setPublishTarget(pl);
    const alreadyAssigned = devices
      .filter((d) => d.currentPlaylistId === pl.id || d.currentPlaylist?.id === pl.id)
      .map((d) => d.id);
    setSelectedDeviceIds(alreadyAssigned);
  };

  const handlePublishToScreens = async () => {
    if (!publishTarget || selectedDeviceIds.length === 0) {
      alert('Please select at least one screen.');
      return;
    }
    setPublishing(true);
    try {
      await Promise.all(
        selectedDeviceIds.map((deviceId) =>
          fetchApi(`/devices/${deviceId}/playlist`, {
            method: 'PATCH',
            body: JSON.stringify({ playlistId: publishTarget.id }),
          })
        )
      );
      alert(`"${publishTarget.name}" is now live on ${selectedDeviceIds.length} screen(s)!`);
      setPublishTarget(null);
      loadData();
    } catch {
      alert('Failed to publish playlist to screens.');
    } finally {
      setPublishing(false);
    }
  };

  const toggleMediaItemInSequence = (media: any) => {
    const existingIndex = sequence.findIndex((s) => s.mediaId === media.id);
    if (existingIndex >= 0) {
      setSequence(sequence.filter((_, idx) => idx !== existingIndex));
    } else {
      setSequence([
        ...sequence,
        {
          mediaId: media.id,
          name: media.name,
          thumbnailUrl: media.thumbnailUrl,
          url: media.url,
          type: media.type,
          durationSeconds: media.durationSeconds || 10,
          transition: 'FADE',
        },
      ]);
    }
  };

  const moveSequenceItem = (index: number, direction: 'UP' | 'DOWN') => {
    if ((direction === 'UP' && index === 0) || (direction === 'DOWN' && index === sequence.length - 1)) return;
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    const nextSeq = [...sequence];
    const temp = nextSeq[index];
    nextSeq[index] = nextSeq[targetIndex];
    nextSeq[targetIndex] = temp;
    setSequence(nextSeq);
  };

  const handleSavePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sequence.length === 0) {
      alert('Please pick at least 1 photo or video for your playlist.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        layout,
        tickerText,
        items: sequence.map((item, idx) => ({
          mediaId: item.mediaId,
          orderIndex: idx,
          durationSeconds: item.durationSeconds,
          transition: item.transition,
        })),
      };
      if (editingPlaylistId) {
        await fetchApi(`/playlists/${editingPlaylistId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await fetchApi('/playlists', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      loadData();
    } catch {
      alert('Failed to save playlist');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlaylist = async (id: string, plName: string) => {
    if (!confirm(`Delete playlist "${plName}"?`)) return;
    try {
      await fetchApi(`/playlists/${id}`, { method: 'DELETE' });
      loadData();
    } catch {
      alert('Failed to delete playlist');
    }
  };

  const cardBg = dark
    ? 'bg-slate-900 border-slate-800 text-white'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-sm';

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto space-y-5">
      {/* Top Toolbar (matching Wilyer Playlists) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Total Playlists ({playlists.length})</h2>
          <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Group your photos & videos into playlists, then click Publish to send them to your screens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className={`px-3 py-2 rounded-full border text-xs font-medium focus:outline-none ${
              dark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <option value="DATE">Sort by Created</option>
            <option value="NAME">Sort by Name</option>
          </select>

          <div className="relative w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search playlists..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-8 pr-3 py-2 rounded-full border text-xs focus:outline-none focus:border-[#1677FF] ${
                dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
              }`}
            />
          </div>

          <button
            onClick={openCreateModal}
            className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> New Playlist
          </button>
        </div>
      </div>

      {/* Playlists Grid */}
      {loading ? (
        <div className="py-16 text-center">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-[#1677FF]" />
          <p className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Loading playlists...</p>
        </div>
      ) : filteredPlaylists.length === 0 ? (
        <div className={`rounded-2xl border p-12 text-center space-y-3 ${cardBg}`}>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1677FF] flex items-center justify-center mx-auto">
            <ListVideo className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base">No playlists yet</h3>
          <p className={`text-xs max-w-sm mx-auto ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Create your first playlist to arrange photos and videos for your screens.
          </p>
          <button
            onClick={openCreateModal}
            className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" /> New Playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlaylists.map((pl) => {
            const items = pl.items || [];
            const assignedCount = pl.devices?.length || 0;
            const createdDate = pl.createdAt
              ? new Date(pl.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
              : '';

            return (
              <div
                key={pl.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 transition card-glow-hover ${cardBg}`}
              >
                {/* Slide Thumbnail Preview Strip (like Wilyer Playlist Card) */}
                <div className={`h-28 rounded-xl flex items-center justify-center gap-2 p-2 overflow-hidden ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                  {items.length === 0 ? (
                    <span className="text-xs text-slate-400">Empty Playlist</span>
                  ) : (
                    items.slice(0, 3).map((item: any, idx: number) => {
                      const src = getMediaUrl(item.media?.thumbnailUrl || item.media?.url);
                      const isVid = item.media?.type === 'VIDEO';
                      return (
                        <div
                          key={idx}
                          className="h-full aspect-[3/4] rounded-lg overflow-hidden bg-slate-900 border border-white/20 shadow-xs flex items-center justify-center"
                        >
                          {isVid ? (
                            <Film className="w-5 h-5 text-white/70" />
                          ) : (
                            <img src={src} alt="" className="w-full h-full object-cover" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Action Pills: Publish | Edit | Delete */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => openPublishModal(pl)}
                    className="px-4 py-1.5 rounded-full bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Send className="w-3.5 h-3.5" /> Publish
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(pl)}
                      className="px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeletePlaylist(pl.id, pl.name)}
                      className="p-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white transition"
                      title="Delete Playlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Playlist Title & Footer Meta */}
                <div>
                  <h3 className="font-bold text-sm truncate">{pl.name}</h3>
                  <p className={`text-xs truncate mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {pl.description || 'No description'}
                  </p>

                  <div className={`mt-3 pt-3 border-t flex items-center justify-between text-[11px] font-medium ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'}`}>
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" /> {items.length} Slides
                    </span>
                    <span className="flex items-center gap-1 text-[#1677FF] font-semibold">
                      <Monitor className="w-3.5 h-3.5" /> {assignedCount} {assignedCount === 1 ? 'Screen' : 'Screens'}
                    </span>
                    <span>{createdDate}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 1-Click Publish to Screen Modal */}
      {publishTarget &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
            <div
              className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
                dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className={`px-6 py-4 border-b flex items-center justify-between ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                <div>
                  <h2 className="text-base font-bold">Publish "{publishTarget.name}"</h2>
                  <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Choose which screens should play this playlist
                  </p>
                </div>
                <button onClick={() => setPublishTarget(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-3 max-h-80 overflow-y-auto">
                {devices.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">
                    No screens added yet. Go to <strong>Screens</strong> to add your first screen.
                  </p>
                ) : (
                  devices.map((d) => {
                    const checked = selectedDeviceIds.includes(d.id);
                    return (
                      <label
                        key={d.id}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                          checked
                            ? 'border-[#1677FF] bg-blue-50/50 dark:bg-blue-500/10'
                            : dark
                            ? 'border-slate-800 hover:bg-slate-800/50'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedDeviceIds((prev) =>
                                prev.includes(d.id) ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                              )
                            }
                            className="w-4 h-4 accent-[#1677FF] rounded"
                          />
                          <div>
                            <p className="text-sm font-semibold">{d.name}</p>
                            <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                              {d.location || 'No location'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            d.status === 'ONLINE' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'
                          }`}
                        >
                          {d.status === 'ONLINE' ? 'Live' : 'Offline'}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              <div className={`px-6 py-4 border-t flex justify-end gap-2 ${dark ? 'border-slate-800' : 'border-slate-100 bg-slate-50'}`}>
                <button
                  onClick={() => setPublishTarget(null)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-slate-500 hover:bg-slate-200/50"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePublishToScreens}
                  disabled={publishing || devices.length === 0}
                  className="px-5 py-2 rounded-full bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-semibold disabled:opacity-50 transition"
                >
                  {publishing ? 'Publishing...' : 'Publish Now'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Create / Edit Playlist Modal */}
      {showModal &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
            <div
              className={`w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
                dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className={`px-6 py-4 border-b flex items-center justify-between ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                <h2 className="text-base font-bold">
                  {editingPlaylistId ? 'Edit Playlist' : 'Create New Playlist'}
                </h2>
                <button onClick={() => setShowModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSavePlaylist} className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Playlist Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Morning Welcome Loop"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:border-[#1677FF] ${
                        dark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Description (Optional)</label>
                    <input
                      type="text"
                      placeholder="Short note about this playlist"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:border-[#1677FF] ${
                        dark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                      }`}
                    />
                  </div>
                </div>

                {/* 2-Column Picker & Sequence */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Left: Pick Media */}
                  <div className={`rounded-xl border p-4 space-y-3 ${dark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200 bg-slate-50/70'}`}>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      1. Pick Photos & Videos ({mediaItems.length})
                    </h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {mediaItems.map((m) => {
                        const selected = sequence.some((s) => s.mediaId === m.id);
                        return (
                          <button
                            type="button"
                            key={m.id}
                            onClick={() => toggleMediaItemInSequence(m)}
                            className={`w-full p-2 rounded-xl border flex items-center justify-between gap-2 text-left transition ${
                              selected
                                ? 'border-[#1677FF] bg-blue-50/70 dark:bg-blue-500/15'
                                : dark
                                ? 'border-slate-700 bg-slate-900 hover:border-slate-600'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-10 h-7 rounded-md overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                                {m.type === 'VIDEO' ? (
                                  <Film className="w-3.5 h-3.5 text-white" />
                                ) : (
                                  <img
                                    src={getMediaUrl(m.thumbnailUrl || m.url)}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <span className="text-xs font-semibold truncate">{m.name}</span>
                            </div>
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                                selected ? 'bg-[#1677FF] text-white' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Order & Duration */}
                  <div className={`rounded-xl border p-4 space-y-3 ${dark ? 'border-slate-800 bg-slate-800/30' : 'border-slate-200 bg-slate-50/70'}`}>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      2. Play Order & Time ({sequence.length} selected)
                    </h3>
                    {sequence.length === 0 ? (
                      <div className="h-48 flex items-center justify-center text-xs text-slate-400 text-center px-4">
                        Click any photo or video on the left to add it to your playlist.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {sequence.map((item, idx) => (
                          <div
                            key={`${item.mediaId}-${idx}`}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                              dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-xs font-semibold truncate">{item.name}</span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                type="number"
                                min={1}
                                max={300}
                                value={item.durationSeconds}
                                onChange={(e) => {
                                  const next = [...sequence];
                                  next[idx].durationSeconds = Number(e.target.value);
                                  setSequence(next);
                                }}
                                className={`w-14 px-2 py-1 rounded-lg border text-xs text-center ${
                                  dark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                }`}
                                title="Seconds"
                              />
                              <span className="text-[11px] text-slate-400">s</span>
                              <button
                                type="button"
                                onClick={() => moveSequenceItem(idx, 'UP')}
                                className="p-1 rounded hover:bg-slate-200/50 text-slate-400"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSequenceItem(idx, 'DOWN')}
                                className="p-1 rounded hover:bg-slate-200/50 text-slate-400"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSequence(sequence.filter((_, i) => i !== idx))}
                                className="p-1 rounded hover:bg-rose-100 text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className={`pt-4 border-t flex justify-end gap-2 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-full text-xs font-semibold text-slate-500 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2 rounded-full bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editingPlaylistId ? 'Save Changes' : 'Create Playlist'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
