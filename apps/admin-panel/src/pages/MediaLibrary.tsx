import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi, getMediaUrl } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import {
  Image,
  Film,
  Plus,
  Trash2,
  RefreshCw,
  Upload,
  Link,
  Search,
  LayoutGrid,
  List,
  Eye,
  X,
} from 'lucide-react';

export const MediaLibrary: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [previewItem, setPreviewItem] = useState<any | null>(null);

  // Filters & view
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'IMAGE' | 'VIDEO'>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'NAME'>('NEWEST');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Upload form state
  const [uploadMode, setUploadMode] = useState<'FILE' | 'URL'>('FILE');
  const [name, setName] = useState('');
  const [type, setType] = useState('IMAGE');
  const [url, setUrl] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(10);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadMedia = async () => {
    try {
      setLoading(true);
      const data = await fetchApi<any[]>('/media');
      setMedia(data);
    } catch (err) {
      console.error('Failed to load media:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
  }, []);

  const filteredMedia = useMemo(() => {
    let list = media.filter((item) => {
      if (typeFilter === 'IMAGE' && item.type === 'VIDEO') return false;
      if (typeFilter === 'VIDEO' && item.type !== 'VIDEO') return false;
      if (searchQuery.trim() && !item.name?.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });

    if (sortBy === 'NAME') {
      list = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    }
    return list;
  }, [media, typeFilter, sortBy, searchQuery]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const isVid = file.type.startsWith('video/');
      setType(isVid ? 'VIDEO' : 'IMAGE');
      if (!name) {
        setName(file.name.replace(/\.[^/.]+$/, ''));
      }
      setFilePreview(URL.createObjectURL(file));
    }
  };

  const resetModalState = () => {
    setName('');
    setUrl('');
    setSelectedFile(null);
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
      setFilePreview(null);
    }
    setDurationSeconds(10);
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      if (uploadMode === 'FILE') {
        if (!selectedFile) {
          alert('Please select a photo or video file.');
          setUploading(false);
          return;
        }
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('name', name || selectedFile.name);
        formData.append('durationSeconds', durationSeconds.toString());
        formData.append('tags', JSON.stringify(['uploaded', type.toLowerCase()]));
        await fetchApi('/media/upload', { method: 'POST', body: formData });
      } else {
        await fetchApi('/media', {
          method: 'POST',
          body: JSON.stringify({
            name,
            type,
            url,
            sizeBytes: 2500000,
            durationSeconds,
            tags: ['uploaded', type.toLowerCase()],
          }),
        });
      }
      resetModalState();
      setShowAddModal(false);
      loadMedia();
    } catch {
      alert('Failed to upload media. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMedia = async (id: string, itemName: string) => {
    if (!confirm(`Delete "${itemName}" from your library?`)) return;
    try {
      await fetchApi(`/media/${id}`, { method: 'DELETE' });
      loadMedia();
    } catch {
      alert('Failed to delete media file');
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '—';
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5 font-sans">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>
            Media Library
          </h1>
          <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            All Media Files: <strong className={dark ? 'text-white' : 'text-slate-800'}>{filteredMedia.length}</strong>
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 self-start sm:self-auto transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Upload Media
        </button>
      </div>

      {/* Filter Pills + Sort + Search + Grid/List Toggle (Wilyer Library style) */}
      <div
        className={`rounded-2xl border p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          dark ? 'bg-[#0E1528] border-slate-800' : 'bg-white border-slate-200/80 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-2">
          {(['ALL', 'VIDEO', 'IMAGE'] as const).map((tab) => {
            const label = tab === 'ALL' ? 'All' : tab === 'VIDEO' ? 'Videos' : 'Photos';
            const active = typeFilter === tab;
            return (
              <button
                key={tab}
                onClick={() => setTypeFilter(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#1A73E8] text-white shadow-xs'
                    : dark
                    ? 'text-slate-300 border border-slate-700 hover:bg-slate-800'
                    : 'text-[#1A73E8] border border-blue-200 hover:bg-blue-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'NEWEST' | 'NAME')}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-medium focus:outline-none focus:border-[#1A73E8] ${
              dark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <option value="NEWEST">Sort by Uploaded Date</option>
            <option value="NAME">Sort by Name</option>
          </select>

          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-8 pr-3 py-1.5 rounded-full border text-xs focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/30 focus:border-[#1A73E8] ${
                dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
              }`}
            />
          </div>

          <div
            className={`flex items-center rounded-full border p-0.5 ${
              dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <button
              onClick={() => setViewMode('GRID')}
              className={`p-1.5 rounded-full transition cursor-pointer ${
                viewMode === 'GRID' ? 'bg-[#1A73E8] text-white' : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('LIST')}
              className={`p-1.5 rounded-full transition cursor-pointer ${
                viewMode === 'LIST' ? 'bg-[#1A73E8] text-white' : 'text-slate-400 hover:text-slate-600'
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Media Content */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-[#1A73E8]" />
          <p className="text-sm">Loading media files...</p>
        </div>
      ) : filteredMedia.length === 0 ? (
        <div
          className={`rounded-2xl border p-12 text-center space-y-3 ${
            dark ? 'bg-[#0E1528] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1A73E8] flex items-center justify-center mx-auto">
            <Image className="w-7 h-7" />
          </div>
          <h3 className={`text-sm font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>
            No media files found
          </h3>
          <p className={`text-xs max-w-sm mx-auto ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Upload your photos or videos here so you can add them to playlists.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Upload First File
          </button>
        </div>
      ) : viewMode === 'GRID' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredMedia.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border overflow-hidden transition hover:shadow-md flex flex-col justify-between ${
                dark ? 'bg-[#0E1528] border-slate-800' : 'bg-white border-slate-200/80 shadow-xs'
              }`}
            >
              {/* Thumbnail */}
              <div
                onClick={() => setPreviewItem(item)}
                className="aspect-video bg-slate-900 relative overflow-hidden cursor-pointer group"
              >
                {item.type === 'VIDEO' ? (
                  <video
                    src={getMediaUrl(item.url)}
                    className="w-full h-full object-cover"
                    muted
                  />
                ) : (
                  <img
                    src={getMediaUrl(item.thumbnailUrl || item.url)}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-semibold">
                  {item.type === 'VIDEO' ? 'VIDEO' : 'IMAGE'}
                </span>
              </div>

              {/* Info & Actions */}
              <div className="p-3.5 space-y-3">
                <div>
                  <h3 className={`text-xs font-bold truncate ${dark ? 'text-white' : 'text-slate-900'}`}>
                    {item.name}
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {item.uploader?.name || 'Admin'} • {formatSize(item.sizeBytes)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewItem(item)}
                    className="flex-1 py-1.5 rounded-full bg-blue-50 text-[#1A73E8] hover:bg-blue-100 text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    onClick={() => handleDeleteMedia(item.id, item.name)}
                    className="px-3 py-1.5 rounded-full bg-[#EF4444] hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`rounded-2xl border overflow-hidden ${
            dark ? 'bg-[#0E1528] border-slate-800' : 'bg-white border-slate-200/80 shadow-xs'
          }`}
        >
          <table className="w-full text-left text-xs">
            <thead className={dark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-600'}>
              <tr>
                <th className="px-4 py-3 font-semibold">File</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Size</th>
                <th className="px-4 py-3 font-semibold">Duration</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {filteredMedia.map((item) => (
                <tr key={item.id} className={dark ? 'hover:bg-slate-900/40' : 'hover:bg-slate-50'}>
                  <td className="px-4 py-3 font-semibold flex items-center gap-3">
                    <div className="w-12 h-8 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                      {item.type === 'VIDEO' ? (
                        <video src={getMediaUrl(item.url)} className="w-full h-full object-cover" muted />
                      ) : (
                        <img
                          src={getMediaUrl(item.thumbnailUrl || item.url)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <span className="truncate max-w-xs">{item.name}</span>
                  </td>
                  <td className="px-4 py-3">{item.type}</td>
                  <td className="px-4 py-3">{formatSize(item.sizeBytes)}</td>
                  <td className="px-4 py-3">{item.durationSeconds || 10}s</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => setPreviewItem(item)}
                      className="px-3 py-1 rounded-full bg-blue-50 text-[#1A73E8] font-semibold cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => handleDeleteMedia(item.id, item.name)}
                      className="px-3 py-1 rounded-full bg-rose-50 text-rose-600 font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview Lightbox Modal */}
      {previewItem && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="relative max-w-3xl w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 text-white">
              <span className="text-sm font-bold truncate">{previewItem.name}</span>
              <button
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center max-h-[75vh] bg-black">
              {previewItem.type === 'VIDEO' ? (
                <video
                  src={getMediaUrl(previewItem.url)}
                  controls
                  autoPlay
                  className="max-h-[68vh] rounded-lg"
                />
              ) : (
                <img
                  src={getMediaUrl(previewItem.url || previewItem.thumbnailUrl)}
                  alt={previewItem.name}
                  className="max-h-[68vh] object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Upload Media Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div
            className={`p-6 rounded-2xl border w-full max-w-md shadow-2xl space-y-4 ${
              dark ? 'bg-[#0E1528] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Upload Media</h2>
              <button
                type="button"
                onClick={() => {
                  resetModalState();
                  setShowAddModal(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2 p-1 rounded-full bg-slate-100 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setUploadMode('FILE')}
                className={`flex-1 py-1.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  uploadMode === 'FILE' ? 'bg-[#1A73E8] text-white' : 'text-slate-500'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> From Computer
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('URL')}
                className={`flex-1 py-1.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  uploadMode === 'URL' ? 'bg-[#1A73E8] text-white' : 'text-slate-500'
                }`}
              >
                <Link className="w-3.5 h-3.5" /> From Link
              </button>
            </div>

            <form onSubmit={handleAddMedia} className="space-y-4">
              {uploadMode === 'FILE' ? (
                <label
                  className={`block border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                    dark
                      ? 'border-slate-700 hover:border-[#1A73E8] bg-slate-900/50'
                      : 'border-slate-300 hover:border-[#1A73E8] bg-slate-50'
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {filePreview ? (
                    <div className="space-y-2">
                      {type === 'VIDEO' ? (
                        <video src={filePreview} className="max-h-36 mx-auto rounded-lg" muted />
                      ) : (
                        <img src={filePreview} alt="" className="max-h-36 mx-auto rounded-lg object-contain" />
                      )}
                      <p className="text-xs font-semibold text-[#1A73E8]">Click to choose another file</p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Upload className="w-7 h-7 mx-auto text-[#1A73E8]" />
                      <p className="text-xs font-semibold">Click to pick a photo or video</p>
                      <p className="text-[11px] text-slate-400">JPG, PNG, MP4 supported</p>
                    </div>
                  )}
                </label>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">File URL *</label>
                    <input
                      type="url"
                      required
                      placeholder="https://example.com/image.jpg"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2 border text-sm ${
                        dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Type</label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className={`w-full rounded-xl px-3.5 py-2 border text-sm ${
                        dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'
                      }`}
                    >
                      <option value="IMAGE">Photo (Image)</option>
                      <option value="VIDEO">Video</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer Offer Banner"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-xl px-3.5 py-2 border text-sm ${
                    dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Display Duration (seconds)
                </label>
                <input
                  type="number"
                  min={3}
                  max={300}
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(Number(e.target.value))}
                  className={`w-full rounded-xl px-3.5 py-2 border text-sm ${
                    dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200'
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {uploading ? 'Uploading...' : 'Upload Media'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
