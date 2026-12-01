import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import {
  Monitor,
  Film,
  ListVideo,
  HardDrive,
  RefreshCw,
  Copy,
  Check,
  Upload,
  Plus,
  ChevronRight,
  Wifi,
  WifiOff,
  Sparkles,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, devData] = await Promise.all([
        fetchApi<any>('/stats'),
        fetchApi<any[]>('/devices'),
      ]);
      setStats(statsData);
      setDevices(devData);
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  if (loading || !stats) {
    return (
      <div className="p-12 text-center">
        <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-3 text-[#1677FF]" />
        <p className={`text-sm font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          Loading your dashboard...
        </p>
      </div>
    );
  }

  const cardBg = dark
    ? 'bg-slate-900 border-slate-800 text-white'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-sm';

  const kpiCards = [
    {
      label: 'LIVE SCREENS',
      value: stats.devices?.online ?? 0,
      icon: Monitor,
      iconBg: 'bg-emerald-500 text-white',
      onClick: () => navigate('/devices'),
    },
    {
      label: 'OFFLINE SCREENS',
      value: stats.devices?.offline ?? 0,
      icon: Monitor,
      iconBg: 'bg-rose-500 text-white',
      onClick: () => navigate('/devices'),
    },
    {
      label: 'MEDIA FILES',
      value: stats.media?.total ?? 0,
      icon: Film,
      iconBg: 'bg-[#1677FF] text-white',
      onClick: () => navigate('/media'),
    },
    {
      label: 'PLAYLISTS',
      value: stats.playlists?.total ?? 0,
      icon: ListVideo,
      iconBg: 'bg-indigo-500 text-white',
      onClick: () => navigate('/playlists'),
    },
  ];

  const storagePercent = Math.round(
    ((stats.storage?.usedMb || 0) / Math.max(1, stats.storage?.totalMb || 1024)) * 100
  );

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto space-y-6">
      {/* Top 4 KPI Cards (Wilyer-style clean white cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={card.onClick}
              className={`rounded-2xl border p-5 flex items-center gap-4 text-left transition card-glow-hover ${cardBg}`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${card.iconBg}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-bold leading-tight">{card.value}</div>
                <div className={`text-[11px] font-semibold tracking-wider uppercase mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {card.label}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3 Easy Steps Quick Start Guide */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#1677FF]" />
            <h2 className="text-base font-bold">Quick Start — 3 Easy Steps</h2>
          </div>
          <span className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Follow these steps to display content on any screen
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/media')}
            className={`p-4 rounded-xl border text-left transition flex items-start justify-between gap-3 group ${
              dark
                ? 'bg-slate-800/50 border-slate-700 hover:border-blue-500'
                : 'bg-slate-50/80 border-slate-200 hover:border-[#1677FF] hover:bg-blue-50/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#1677FF] text-white font-bold text-sm flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-[#1677FF]" /> Upload Media
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Add your photos or videos to the Library.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1677FF] shrink-0 mt-1" />
          </button>

          <button
            onClick={() => navigate('/playlists')}
            className={`p-4 rounded-xl border text-left transition flex items-start justify-between gap-3 group ${
              dark
                ? 'bg-slate-800/50 border-slate-700 hover:border-indigo-500'
                : 'bg-slate-50/80 border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <ListVideo className="w-4 h-4 text-indigo-600" /> Create Playlist
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Arrange your media in the order you want it to play.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-1" />
          </button>

          <button
            onClick={() => navigate('/devices')}
            className={`p-4 rounded-xl border text-left transition flex items-start justify-between gap-3 group ${
              dark
                ? 'bg-slate-800/50 border-slate-700 hover:border-emerald-500'
                : 'bg-slate-50/80 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <Monitor className="w-4 h-4 text-emerald-600" /> Connect & Publish
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Add your screen and publish a playlist to it.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0 mt-1" />
          </button>
        </div>
      </div>

      {/* Screens Overview + Storage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`lg:col-span-2 rounded-2xl border p-5 sm:p-6 ${cardBg}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Your Screens</h2>
              <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                Live status of your connected displays
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={loadDashboardData}
                className={`p-2 rounded-xl border transition ${
                  dark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('/devices')}
                className="px-3.5 py-2 rounded-xl bg-[#1677FF] hover:bg-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" /> Manage Screens
              </button>
            </div>
          </div>

          {devices.length === 0 ? (
            <div className="rounded-xl bg-[#FFC107] text-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">No Screen connected!</p>
                <p className="text-xs opacity-90">
                  Add your first screen now to start showing your playlists live.
                </p>
              </div>
              <button
                onClick={() => navigate('/devices')}
                className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 shrink-0 transition"
              >
                <span>Pair Screen</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {devices.slice(0, 6).map((device) => {
                const isOnline = device.status === 'ONLINE';
                return (
                  <div
                    key={device.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      dark ? 'bg-slate-800/40 border-slate-800' : 'bg-slate-50/70 border-slate-200/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                        }`}
                      >
                        {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm truncate">{device.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              isOnline
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-600'
                            }`}
                          >
                            {isOnline ? 'Live' : 'Offline'}
                          </span>
                        </div>
                        <p className={`text-xs truncate ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {device.location || 'No location'} • Playing: {device.currentPlaylist?.name || 'Nothing assigned'}
                        </p>
                      </div>
                    </div>

                    {device.pairingCode && (
                      <button
                        onClick={() => handleCopyCode(device.pairingCode)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 shrink-0 transition ${
                          dark
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-blue-500'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-[#1677FF]'
                        }`}
                        title="Copy Pairing Code"
                      >
                        {copiedCode === device.pairingCode ? (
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
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Storage & Account Summary Card */}
        <div className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between ${cardBg}`}>
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1677FF] flex items-center justify-center">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">Media Storage</h2>
                <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Space used by your files
                </p>
              </div>
            </div>

            <div className="space-y-2 mt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">
                  {((stats.storage?.usedMb || 0) / 1024).toFixed(2)} GB
                </span>
                <span className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  of {((stats.storage?.totalMb || 10240) / 1024).toFixed(0)} GB
                </span>
              </div>
              <div className={`w-full h-2.5 rounded-full overflow-hidden ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <div
                  className="h-full bg-[#1677FF] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(4, storagePercent))}%` }}
                />
              </div>
              <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                {storagePercent}% of total storage used
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/media')}
            className={`mt-6 w-full py-2.5 rounded-xl border text-xs font-semibold transition ${
              dark
                ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            Open Media Library
          </button>
        </div>
      </div>
    </div>
  );
};
