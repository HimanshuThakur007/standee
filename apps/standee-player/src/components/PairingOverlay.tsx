import React, { useState, useEffect } from 'react';
import { Monitor, KeyRound, Wifi, ShieldCheck, ShieldAlert, Server, Settings } from 'lucide-react';
import { getApiBaseUrl, getServerHost, setServerHost } from '../services/localCache.js';

interface PairingOverlayProps {
  onPairSuccess: (deviceId: string) => void;
}

export const PairingOverlay: React.FC<PairingOverlayProps> = ({ onPairSuccess }) => {
  const [inputCode, setInputCode] = useState(() => {
    return localStorage.getItem('standee_remember_pairing_code') || '';
  });
  const [serverHostInput, setServerHostInput] = useState(() => getServerHost());
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [licenseKey, setLicenseKey] = useState('');
  const [isLicensed, setIsLicensed] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState<any>(null);
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const [pairingError, setPairingError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [pairingLoading, setPairingLoading] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('standee_desktop_license') || '';
    if (savedKey) {
      setLicenseKey(savedKey);
      verifyLicense(savedKey);
    }
  }, []);

  const handleSaveServerHost = (e: React.FormEvent) => {
    e.preventDefault();
    setServerHost(serverHostInput);
    const updatedKey = licenseKey.trim() || localStorage.getItem('standee_desktop_license') || '';
    if (updatedKey) {
      verifyLicense(updatedKey);
    }
  };

  const verifyLicense = async (keyToVerify: string) => {
    if (!keyToVerify) return;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/licenses/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licenseKey: keyToVerify,
          hardwareId: 'STANDEE-HW-DEVICE-9988',
        }),
      });
      const data = await res.json();
      if (data.valid) {
        setIsLicensed(true);
        setLicenseInfo(data.license);
        setLicenseError(null);
        localStorage.setItem('standee_desktop_license', keyToVerify);
      } else {
        setIsLicensed(false);
        setLicenseError(data.message || 'Invalid License Key');
      }
    } catch (err: any) {
      console.warn('License verification network error:', err);
      setIsLicensed(false);
      setLicenseError(`Failed to connect to backend server at ${getServerHost()}. Check network IP settings.`);
    }
  };

  const handleActivateLicense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKey.trim()) {
      setLicenseError('Please enter a license key');
      return;
    }
    verifyLicense(licenseKey.trim());
  };

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    setPairingError(null);

    if (!inputCode.trim()) {
      setPairingError('Please enter a valid pairing code from your admin console.');
      return;
    }

    if (!isLicensed) {
      setPairingError('Please enter and verify a valid License Key before pairing.');
      return;
    }

    try {
      setPairingLoading(true);
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/devices/pair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pairingCode: inputCode.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        if (rememberMe) {
          localStorage.setItem('standee_remember_device_id', data.device.id);
          localStorage.setItem('standee_remember_pairing_code', inputCode.trim());
        } else {
          localStorage.removeItem('standee_remember_device_id');
          localStorage.removeItem('standee_remember_pairing_code');
        }
        onPairSuccess(data.device.id);
      } else {
        setPairingError(data.message || 'Pairing code not found. Check your admin panel for active pairing codes.');
      }
    } catch (err) {
      setPairingError(`Unable to connect to backend server at ${getServerHost()}. Check network IP settings.`);
    } finally {
      setPairingLoading(false);
    }
  };

  return (
    <div className="w-full h-full min-h-screen flex flex-col items-center justify-center bg-[#070B14] p-4 sm:p-8 text-center select-none font-sans overflow-y-auto relative">
      {/* Ambient background glow */}
      <div className="absolute w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none translate-y-40"></div>

      <div className="max-w-md w-full bg-[#0E1526]/90 backdrop-blur-xl border border-slate-800/80 p-6 sm:p-8 rounded-3xl shadow-2xl shadow-blue-500/10 space-y-5 my-auto relative z-10">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 border border-blue-400/40 flex items-center justify-center text-white mx-auto shadow-lg shadow-blue-500/25">
          <Monitor className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow" />
        </div>

        <div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">STANDEE PLAYER</h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              OS
            </span>
          </div>
          <p className="text-slate-400 text-xs mt-1">Enterprise Digital Signage Node</p>
        </div>

        {/* Server IP Settings Toggle Card */}
        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 space-y-2 text-left">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <Server className="w-4 h-4 text-blue-400" /> Backend Host IP:
            </span>
            <button
              type="button"
              onClick={() => setShowServerSettings(!showServerSettings)}
              className="text-[11px] text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1 transition"
            >
              <Settings className="w-3 h-3" /> {showServerSettings ? 'Hide' : 'Configure'}
            </button>
          </div>
          <p className="text-[11px] font-mono text-slate-300 truncate">{getServerHost()}</p>

          {showServerSettings && (
            <form onSubmit={handleSaveServerHost} className="flex gap-2 pt-1">
              <input
                type="text"
                value={serverHostInput}
                onChange={(e) => setServerHostInput(e.target.value)}
                placeholder="http://192.168.1.50:5000"
                className="flex-1 bg-slate-900 text-white font-mono text-xs rounded-xl p-2 border border-slate-700 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition"
              >
                Save
              </button>
            </form>
          )}
        </div>

        {/* License Verification Card */}
        <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-blue-400" /> Device License:
            </span>
            {isLicensed ? (
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-md flex items-center gap-1 border border-emerald-500/30">
                <ShieldCheck className="w-3 h-3" /> LICENSED
              </span>
            ) : (
              <span className="px-2 py-0.5 bg-rose-500/20 text-rose-400 text-[10px] font-bold rounded-md flex items-center gap-1 border border-rose-500/30">
                <ShieldAlert className="w-3 h-3" /> UNLICENSED
              </span>
            )}
          </div>

          <form onSubmit={handleActivateLicense} className="flex gap-2">
            <input
              type="text"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="Enter License Key..."
              className="flex-1 bg-slate-900 text-white font-mono text-xs rounded-xl p-2.5 border border-slate-750 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition shadow-sm shadow-blue-600/30"
            >
              Verify
            </button>
          </form>

          {licenseError && <p className="text-[11px] text-rose-400 text-left">{licenseError}</p>}
          {licenseInfo && (
            <p className="text-[10px] text-emerald-400 font-mono text-left">
              ✓ Client: {licenseInfo.clientName} • License Valid
            </p>
          )}
        </div>

        {/* Pairing Form */}
        <form onSubmit={handlePair} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 text-left">
              Device Pairing Code:
            </label>
            <input
              type="text"
              required
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="e.g. STAND-9942"
              className="w-full bg-slate-900 text-blue-400 font-mono font-black text-center tracking-widest text-xl sm:text-2xl rounded-2xl p-3.5 border border-slate-700/80 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition shadow-inner"
            />
          </div>

          {pairingError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium text-left">
              {pairingError}
            </div>
          )}

          {/* Remember Me Checkbox */}
          <div className="flex items-center justify-between px-1">
            <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-slate-750 bg-slate-900 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-950"
              />
              <span className="font-medium">Remember me on this display</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={pairingLoading}
            className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-2xl text-xs shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.99] disabled:opacity-50 cursor-pointer border border-blue-400/30"
          >
            <Wifi className="w-4 h-4" />
            {pairingLoading ? 'Connecting Display...' : 'Pair & Launch Display'}
          </button>
        </form>
      </div>
    </div>
  );
};
