import React, { useEffect, useState, useRef } from 'react';
import { Volume2, VolumeX, WifiOff, ShieldCheck, Sparkles, AlertTriangle, Monitor, LogOut, Radio, Layout, ShieldAlert } from 'lucide-react';
import { saveDeviceCache, loadDeviceCache, getApiBaseUrl, getServerHost } from '../services/localCache.js';

interface PlayerEngineProps {
  deviceId: string;
  onUnpair?: () => void;
}

export const PlayerEngine: React.FC<PlayerEngineProps> = ({ deviceId, onUnpair }) => {
  const [deviceData, setDeviceData] = useState<any>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string | null>(null);
  const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);
  const [isLicenseRevoked, setIsLicenseRevoked] = useState(false);
  const [licenseReason, setLicenseReason] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // 1. Real-time Clock Effect
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Device & Sync to Local Cache Engine
  const loadDeviceDetails = async () => {
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/devices/${deviceId}`);
      if (res.status === 403) {
        setIsLicenseRevoked(true);
        setLicenseReason('License Key for this device has been REVOKED by administrator.');
        return;
      }
      if (!res.ok) throw new Error('Server unavailable');
      
      const data = await res.json();

      // License Revocation Protection Check
      if (data.isLicenseValid === false || data.licenseRevoked === true || data.remoteCommand === 'LICENSE_REVOKED') {
        setIsLicenseRevoked(true);
        setLicenseReason(data.licenseReason || 'License Key for this display has been REVOKED by administrator.');
        return;
      } else {
        setIsLicenseRevoked(false);
        setLicenseReason(null);
      }

      saveDeviceCache(deviceId, data);
      setIsOfflineMode(false);
      setLastSyncedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

      if (data.emergencyMessage) {
        setEmergencyAlert(data.emergencyMessage);
      } else {
        setEmergencyAlert(null);
      }

      setDeviceData((prevData: any) => {
        if (
          !prevData ||
          prevData.activePlaylistId !== data.activePlaylistId ||
          prevData.activePlaylist?.items?.length !== data.activePlaylist?.items?.length
        ) {
          return data;
        }
        return prevData;
      });
    } catch (err) {
      console.warn('Server connection offline. Falling back to local Cache engine...');
      
      const cached = loadDeviceCache(deviceId);
      if (cached && cached.deviceData) {
        setDeviceData(cached.deviceData);
        setIsOfflineMode(true);
        if (cached.lastSyncedAt) {
          setLastSyncedTime(new Date(cached.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }
      }
    }
  };

  // 2. Device Polling Effect
  useEffect(() => {
    loadDeviceDetails();
    const interval = setInterval(loadDeviceDetails, 8000);
    return () => clearInterval(interval);
  }, [deviceId]);

  const items = deviceData?.activePlaylist?.items || [];
  const currentItem = items[currentSlideIndex];

  const nextSlide = () => {
    if (items.length > 0) {
      setCurrentSlideIndex((prev) => (prev + 1) % items.length);
    }
  };

  // 3. Slide Timer Effect (Declared BEFORE any early returns!)
  useEffect(() => {
    if (isLicenseRevoked || !deviceData || !items || items.length <= 1) return;

    const duration = (currentItem?.durationSeconds || 8) * 1000;
    const timer = setTimeout(() => {
      nextSlide();
    }, duration);

    return () => clearTimeout(timer);
  }, [isLicenseRevoked, deviceData, currentSlideIndex, items?.length, currentItem?.id, currentItem?.durationSeconds]);

  // --- EARLY RETURNS (AFTER ALL HOOKS ARE DECLARED) ---

  // A. License Revoked Screen
  if (isLicenseRevoked) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-white p-8 text-center font-sans space-y-6 select-none z-50">
        <div className="w-20 h-20 rounded-3xl bg-rose-500/10 border-2 border-rose-500/40 text-rose-500 flex items-center justify-center shadow-2xl animate-pulse">
          <ShieldAlert className="w-10 h-10" />
        </div>

        <div className="space-y-2 max-w-lg">
          <span className="px-3.5 py-1 rounded-full bg-rose-500/20 text-rose-400 font-mono text-xs font-bold border border-rose-500/30 uppercase tracking-widest">
            STANDEE LICENSE REVOKED
          </span>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Display Operations Suspended
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            {licenseReason || 'The operational license for this Standee Display has been revoked or expired by system policy.'}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 max-w-md w-full space-y-2 shadow-xl">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <span className="text-slate-500">Target Display Unit:</span>
            <span className="font-bold text-blue-400">{deviceData?.name || deviceId}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Pairing Code:</span>
            <span className="text-slate-200">{deviceData?.pairingCode || '---'}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Security Gate:</span>
            <span className="text-rose-500 font-bold">403 LICENSE_REVOKED</span>
          </div>
        </div>

        <div className="flex items-center space-x-3 pt-2">
          {onUnpair && (
            <button
              onClick={onUnpair}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-rose-400 font-bold rounded-xl text-xs flex items-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" /> Unpair Device
            </button>
          )}
          <button
            onClick={() => loadDeviceDetails()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition shadow-lg shadow-blue-600/30"
          >
            Re-verify License Status
          </button>
        </div>

        <p className="text-[11px] text-slate-500">
          Contact your Digital Signage System Administrator to issue or activate a license key.
        </p>
      </div>
    );
  }

  // B. Loading / Initializing Screen
  if (!deviceData) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-black text-blue-400 font-mono text-sm space-y-3">
        <Sparkles className="w-10 h-10 animate-spin text-blue-500" />
        <div className="tracking-widest font-bold">INITIALIZING 4K BROADCAST OS...</div>
      </div>
    );
  }

  const layout = deviceData?.activePlaylist?.layout || 'FULLSCREEN';
  const transitionClass = currentItem?.transition === 'ZOOM'
    ? 'animate-zoom-in'
    : currentItem?.transition === 'SLIDE_LEFT'
    ? 'animate-slide-left'
    : 'animate-fade-in';

  const formattedSlideNum = String(currentSlideIndex + 1).padStart(2, '0');
  const formattedTotalNum = String(items.length).padStart(2, '0');

  const getMediaUrl = (rawUrl?: string) => {
    if (!rawUrl) return '';
    const host = getServerHost();
    if (rawUrl.startsWith('/uploads/')) return `${host}${rawUrl}`;
    if (rawUrl.includes('/uploads/')) {
      const uploadPath = rawUrl.substring(rawUrl.indexOf('/uploads/'));
      return `${host}${uploadPath}`;
    }
    return rawUrl;
  };

  return (
    <div className="w-full h-full relative overflow-hidden flex flex-col select-none font-sans bg-black text-white">
      {/* Site-Wide Emergency Alert Banner */}
      {emergencyAlert && (
        <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-600 text-white p-3 z-50 text-center font-bold text-sm tracking-wide shadow-2xl flex items-center justify-center gap-3 animate-pulse border-b-2 border-white">
          <AlertTriangle className="w-5 h-5 text-yellow-300" />
          <span>{emergencyAlert}</span>
        </div>
      )}

      {/* Subtle Control Bar (Visible on Hover / Top Right) */}
      <div className="absolute top-4 right-4 flex items-center space-x-3 z-40 opacity-30 hover:opacity-100 transition duration-300">
        {isOfflineMode && (
          <div className="bg-amber-950/90 border border-amber-500/50 backdrop-blur-2xl px-3 py-1.5 rounded-xl text-[11px] font-bold text-amber-300 flex items-center gap-2 shadow-2xl animate-pulse">
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            <span>OFFLINE CACHE</span>
          </div>
        )}

        <button
          onClick={() => setMuted(!muted)}
          className="bg-slate-950/80 backdrop-blur-2xl p-2 rounded-xl border border-white/10 text-white hover:bg-black transition"
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        {onUnpair && (
          <button
            onClick={onUnpair}
            className="bg-slate-950/80 backdrop-blur-2xl px-3 py-1.5 rounded-xl border border-white/10 text-xs font-semibold text-rose-400 hover:bg-rose-950 transition flex items-center gap-1.5"
            title="Unpair Screen"
          >
            <LogOut className="w-3.5 h-3.5" /> Unpair
          </button>
        )}
      </div>

      {/* LAYOUT CONTAINER SWITCHER */}
      <div className="w-full h-full flex-1 flex overflow-hidden">
        {/* MEDIA PLAYBACK MAIN VIEWPORT */}
        <div className="flex-1 h-full relative overflow-hidden bg-black flex items-center justify-center">
          {currentItem ? (
            <div key={currentItem.id + '-' + currentSlideIndex} className={`w-full h-full relative overflow-hidden ${transitionClass}`}>
              {currentItem.media?.type === 'VIDEO' ? (
                <video
                  ref={videoRef}
                  src={getMediaUrl(currentItem.media?.url)}
                  autoPlay
                  loop={false}
                  muted={muted}
                  playsInline
                  onEnded={nextSlide}
                  onError={() => {
                    console.warn('Video failed to load:', currentItem.media?.url);
                    if (items.length > 1) nextSlide();
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full overflow-hidden relative">
                  <img
                    src={getMediaUrl(currentItem.media?.url)}
                    alt="Screen Display"
                    onError={() => {
                      console.warn('Image failed to load:', currentItem.media?.url);
                      if (items.length > 1) nextSlide();
                    }}
                    className="w-full h-full object-cover animate-ken-burns"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="text-center p-8 space-y-4">
              <ShieldCheck className="w-16 h-16 text-blue-500 mx-auto animate-pulse" />
              <h2 className="text-xl font-bold tracking-wide">STANDEE OS READY</h2>
              <p className="text-xs text-slate-400">Assign an active playlist loop in your Admin Console.</p>
            </div>
          )}

          {/* Floating Ticker Overlay for FULLSCREEN layout */}
          {layout === 'FULLSCREEN' && deviceData?.activePlaylist?.tickerText && (
            <div className="absolute bottom-0 left-0 right-0 h-11 text-white text-xs font-semibold flex items-center px-6 border-t border-blue-500/30 shadow-2xl z-30 overflow-hidden bg-slate-950/90 backdrop-blur-md">
              <div className="px-3 py-1 bg-blue-500/20 border border-blue-400/40 rounded-lg text-[10px] font-bold font-mono text-blue-300 flex items-center gap-1.5 flex-shrink-0 z-20 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></span>
                NEWS
              </div>
              <div className="flex-1 overflow-hidden relative mx-4 h-full flex items-center">
                <div className="animate-marquee whitespace-nowrap font-medium text-xs text-slate-200 tracking-wide">
                  {deviceData.activePlaylist.tickerText}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SPLIT_RIGHT_BAR TEMPLATE SIDE PANEL (280px / 25% Width) */}
        {layout === 'SPLIT_RIGHT_BAR' && (
          <aside className="w-80 h-full bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-l border-slate-800 p-6 flex flex-col justify-between shadow-2xl z-20">
            {/* Top Device & Live Clock Card */}
            <div className="space-y-6">
              <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-extrabold shadow-lg shadow-blue-500/10">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white tracking-wide truncate max-w-[170px]">
                    {deviceData.name}
                  </h3>
                  <p className="text-[10px] text-blue-400 font-mono font-bold uppercase tracking-wider">
                    {deviceData.location}
                  </p>
                </div>
              </div>

              {/* Live Digital Clock */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-center space-y-1 shadow-inner">
                <div className="text-2xl font-mono font-black text-blue-400 tracking-wider">
                  {timeStr}
                </div>
                <div className="text-xs text-slate-400 font-medium">
                  {dateStr}
                </div>
              </div>

              {/* Playlist & Content Metadata */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5">
                    <Layout className="w-3.5 h-3.5 text-blue-400" /> Active Playlist:
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold text-[10px] border border-blue-500/30">
                    SPLIT SIDEBAR
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <h4 className="font-bold text-xs text-white truncate">
                    {deviceData.activePlaylist?.name || 'Standard Display Loop'}
                  </h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {deviceData.activePlaylist?.description || 'Broadcast sequence active.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Status & Slide Counter */}
            <div className="space-y-4 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 text-[11px]">Slide Progress:</span>
                <span className="font-mono text-xs font-extrabold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
                  {formattedSlideNum} / {formattedTotalNum}
                </span>
              </div>

              {/* Masked Ticker inside sidebar */}
              {deviceData.activePlaylist?.tickerText && (
                <div className="p-2.5 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-xs text-cyan-300 overflow-hidden relative">
                  <div className="flex-1 overflow-hidden relative h-5 flex items-center">
                    <div className="animate-marquee whitespace-nowrap font-medium text-[11px]">
                      📢 {deviceData.activePlaylist.tickerText}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span className="flex items-center gap-1 text-emerald-400">
                  <Radio className="w-3 h-3 animate-pulse" /> 4K Stream OK
                </span>
                <span>v2.6 OS</span>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* SPLIT_BOTTOM_TICKER TEMPLATE (14px Dedicated Fixed Bottom Bar) */}
      {layout === 'SPLIT_BOTTOM_TICKER' && (
        <div className="h-14 bg-slate-950 border-t border-cyan-500/30 px-6 flex items-center justify-between shadow-2xl z-30 relative overflow-hidden">
          {/* Left Fixed Badge */}
          <div className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-400/40 rounded-xl text-xs font-black font-mono text-cyan-300 uppercase tracking-widest flex items-center gap-2 flex-shrink-0 z-20 shadow-md">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            ANNOUNCEMENT
          </div>

          {/* Middle Masked Marquee Viewport Window */}
          <div className="flex-1 overflow-hidden relative mx-6 h-full flex items-center">
            <div className="animate-marquee whitespace-nowrap font-semibold text-xs tracking-wide text-slate-200">
              {deviceData.activePlaylist?.tickerText || `Welcome to ${deviceData.name} • High Definition Digital Display`}
            </div>
          </div>

          {/* Right Fixed Clock Badge */}
          <div className="flex items-center space-x-3 flex-shrink-0 text-xs font-mono text-slate-300 border-l border-slate-800 pl-4 z-20 bg-slate-950 h-full">
            <span className="font-bold text-cyan-400">{timeStr}</span>
            <span className="text-[11px] text-slate-500">{dateStr}</span>
          </div>
        </div>
      )}
    </div>
  );
};
