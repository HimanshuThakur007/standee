import React, { useEffect, useState } from 'react';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import { PageHeader } from '../components/PageHeader.js';
import { PlaySquare, Monitor, RefreshCw, Volume2, VolumeX, ShieldAlert, Layers } from 'lucide-react';

export const StandeeSimulator: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const [devices, setDevices] = useState<any[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [deviceDetail, setDeviceDetail] = useState<any>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApi<any[]>('/devices').then((data) => {
      setDevices(data);
      if (data.length > 0) setSelectedDeviceId(data[0].id);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selectedDeviceId) return;
    fetchApi<any>(`/devices/${selectedDeviceId}`).then((data) => {
      setDeviceDetail(data);
      setCurrentSlideIndex(0);
    });
  }, [selectedDeviceId]);

  const items = deviceDetail?.activePlaylist?.items || [];
  const currentItem = items[currentSlideIndex];
  const isLicenseRevoked = deviceDetail?.isLicenseValid === false || deviceDetail?.licenseRevoked === true;

  useEffect(() => {
    if (isLicenseRevoked || items.length <= 1) return;
    const duration = (currentItem?.durationSeconds || 10) * 1000;
    const timer = setTimeout(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % items.length);
    }, duration);
    return () => clearTimeout(timer);
  }, [currentSlideIndex, items, isLicenseRevoked]);

  if (loading) {
    return (
      <div className="p-10 text-center text-slate-400 font-sans">
        <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-blue-500" />
        <p className="text-xs font-medium">Loading Simulator...</p>
      </div>
    );
  }

  const isPortrait = deviceDetail?.orientation === 'PORTRAIT';

  return (
    <div className="w-full px-4 sm:px-6 py-4 space-y-4 font-sans">
      <PageHeader
        title="Live Standee Player Simulator"
        subtitle="Real-time virtual hardware playback simulation rendering active loops and ticker feeds."
        icon={PlaySquare}
        iconColor="text-blue-400"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className={`font-semibold text-xs rounded-lg px-3 py-1.5 border transition focus:outline-none focus:border-blue-500 ${
                dark ? 'bg-slate-900 text-slate-200 border-slate-800' : 'bg-white text-slate-800 border-slate-300 shadow-xs'
              }`}
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.orientation}) {d.isLicenseValid === false ? '⛔ [REVOKED]' : ''}
                </option>
              ))}
            </select>

            <button
              onClick={() => setMuted(!muted)}
              className={`p-2 rounded-lg border transition ${
                dark
                  ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 shadow-xs'
              }`}
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          </div>
        }
      />

      {/* Hardware Telemetry Bar */}
      {deviceDetail && (
        <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
            <div>
              <span className={`font-bold block text-sm ${dark ? 'text-white' : 'text-slate-900'}`}>
                {deviceDetail.name}
              </span>
              <span className={`text-xs font-mono ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                IP: {deviceDetail.ipAddress || '192.168.1.104'} • Res: {deviceDetail.resolution || '1080x1920'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded text-2xs font-mono font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 uppercase">
              {deviceDetail.orientation}
            </span>

            <span className={`text-xs flex items-center gap-1.5 font-medium ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
              <Layers className="w-3.5 h-3.5 text-blue-500" />
              Loop: <strong className={dark ? 'text-slate-200' : 'text-slate-900 font-bold'}>{deviceDetail.activePlaylist?.name || 'Default Loop'}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Simulator Device Frame */}
      <div className={`flex justify-center items-center py-8 px-4 rounded-2xl border shadow-xl relative overflow-x-auto ${
        dark ? 'bg-[#060911]/90 backdrop-blur-md border-slate-800/90' : 'bg-slate-100 border-slate-300'
      }`}>
        {/* Subtle totem backdrop glow */}
        <div className="absolute w-[450px] h-[450px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none"></div>

        <div
          className={`transition-all duration-300 bg-black rounded-[36px] p-3.5 border-[6px] border-slate-800/90 shadow-2xl shadow-blue-500/15 relative overflow-hidden flex flex-col max-w-full ${
            isPortrait ? 'w-[310px] sm:w-[350px] h-[550px] sm:h-[600px]' : 'w-[100%] sm:w-[680px] aspect-video sm:h-[390px]'
          }`}
        >
          {/* Hardware Glass Glare */}
          <div className="absolute -top-[100%] -left-[100%] w-[300%] h-[300%] bg-gradient-to-br from-white/[0.04] via-transparent to-transparent pointer-events-none rotate-12 z-30"></div>

          {/* Top Notch & Camera Eye */}
          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-20 h-3.5 bg-slate-900/95 rounded-full z-30 flex items-center justify-center gap-2 border border-slate-800">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-700"></div>
            <div className="w-1 h-1 rounded-full bg-blue-500/80"></div>
          </div>

          {/* Screen Content Viewport */}
          <div className="w-full h-full rounded-[20px] overflow-hidden relative bg-black flex flex-col">
            {isLicenseRevoked ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-white p-5 text-center space-y-3 select-none">
                <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-500 flex items-center justify-center animate-pulse">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-mono text-2xs font-bold border border-rose-500/30 uppercase">
                    LICENSE REVOKED
                  </span>
                  <h3 className="text-base font-bold text-white">Playback Suspended</h3>
                  <p className="text-xs text-slate-400 max-w-xs">
                    {deviceDetail?.licenseReason || 'License for this standee unit has been revoked or expired.'}
                  </p>
                </div>
              </div>
            ) : currentItem ? (
              <>
                <div className="flex-1 relative overflow-hidden bg-black flex items-center justify-center">
                  {currentItem.media?.type === 'VIDEO' ? (
                    <video
                      src={currentItem.media?.url}
                      autoPlay
                      loop
                      muted={muted}
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={currentItem.media?.url}
                      alt="Signage slide"
                      className="w-full h-full object-cover animate-fade-in"
                    />
                  )}

                  {/* Top Bar Overlay */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs font-bold text-white bg-black/50 backdrop-blur-md px-3 py-1 rounded-full z-10 border border-white/10">
                    <span className="font-mono">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="text-xs text-blue-400 uppercase tracking-wider truncate max-w-[120px] font-mono">{deviceDetail?.name}</span>
                  </div>

                  {/* Slide Indicators */}
                  {items.length > 1 && (
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full z-10 border border-white/10">
                      {items.map((_: any, idx: number) => (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === currentSlideIndex ? 'w-3.5 bg-blue-500' : 'w-1.5 bg-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Ticker */}
                {deviceDetail?.activePlaylist?.tickerText && (
                  <div className="h-7 bg-blue-600 text-white text-xs flex items-center px-3.5 overflow-hidden border-t border-blue-500/40 shrink-0">
                    <div className="animate-marquee whitespace-nowrap font-medium">
                      {deviceDetail.activePlaylist.tickerText}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 p-5 text-center">
                <Monitor className="w-10 h-10 mb-2 text-slate-700 animate-pulse" />
                <p className="font-bold text-white text-sm">No Active Loop</p>
                <p className="text-xs text-slate-400 mt-0.5">Assign a playlist in the Devices menu.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
