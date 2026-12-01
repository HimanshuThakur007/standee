import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTheme } from '../context/ThemeContext.js';
import {
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Monitor,
  ShieldCheck,
  Tv,
  Wifi,
  Activity,
  Check,
  Play,
  RotateCw,
} from 'lucide-react';

export const Login: React.FC = () => {
  const { user, token, loading, login } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const dark = theme === 'dark';

  useEffect(() => {
    if (!loading && token && user) {
      navigate('/', { replace: true });
    }
  }, [loading, token, user, navigate]);

  const [username, setUsername] = useState(() => localStorage.getItem('standee_remembered_username') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(true);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.getModifierState) {
      setCapsLockActive(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (rememberUser && username) {
        localStorage.setItem('standee_remembered_username', username.trim());
      } else {
        localStorage.removeItem('standee_remembered_username');
      }

      await login(username.trim(), password);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onKeyUp={handleKeyUp}
      className={`min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 font-sans select-none transition-colors duration-300 ${
        dark ? 'bg-[#090D16] text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* ══════════════════════════════════════════════════════════════════════════
          LEFT PANEL: STRUCTURED DIGITAL SIGNAGE SHOWCASE (7 COLS — NO OVERLAPS)
          ══════════════════════════════════════════════════════════════════════════ */}
      <div
        className={`hidden lg:flex lg:col-span-7 flex-col justify-between p-10 xl:p-14 border-r relative overflow-hidden ${
          dark
            ? 'bg-gradient-to-br from-[#0B1120] via-[#0E172B] to-[#080D1A] border-slate-800/80 text-white'
            : 'bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 border-slate-200 text-white'
        }`}
      >
        {/* Subtle Ambient Lighting (Cohesive Deep Blue & Slate) */}
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-[450px] h-[450px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none"></div>

        {/* 1. Header: Brand Logo & Cloud Status */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
              <Tv className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-white">STANDEE</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  OS
                </span>
              </div>
              <p className="text-[11px] text-slate-400 tracking-wide">Digital Signage Management Platform</p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Cloud Network Active</span>
          </div>
        </div>

        {/* 2. Structured Centerpiece: Live Standee Displays (Side-by-Side Clean Layout) */}
        <div className="relative z-10 my-auto py-6 space-y-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Centralized Control for Your{' '}
              <span className="text-blue-400">Display Network</span>
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
              Manage physical screens, push high-resolution playlists, and govern multi-tenant licenses across all server instances in real-time.
            </p>
          </div>

          {/* Dedicated Hardware Showcase Cards (Structured Grid — No Collisions) */}
          <div className="grid grid-cols-12 gap-4 max-w-xl pt-2">
            {/* Primary Landscape Screen (8 Cols) */}
            <div className="col-span-8 rounded-2xl p-3 bg-slate-900/90 border border-slate-700/70 shadow-2xl backdrop-blur-md flex flex-col justify-between h-52">
              {/* Screen Bar */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <span className="font-mono font-semibold text-slate-300 text-[11px]">DISPLAY-01 • MAIN LOBBY</span>
                </div>
                <span className="text-[10px] font-mono text-blue-400 bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-800/50">
                  3840×2160 UHD
                </span>
              </div>

              {/* Simulated Screen Playback Canvas */}
              <div className="flex-1 my-2 rounded-xl bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 border border-blue-900/40 p-3 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-semibold text-white">Spring Campaign Loop</span>
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <Activity className="w-3 h-3" /> 60 FPS
                  </span>
                </div>

                <div className="flex items-center justify-center my-auto">
                  <div className="w-10 h-10 rounded-full bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
                    <div className="bg-blue-500 h-1 w-3/4 rounded-full"></div>
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                    <span>Item 03 of 08</span>
                    <span>00:15 / 00:20</span>
                  </div>
                </div>
              </div>

              {/* Bottom Ticker */}
              <div className="text-[10px] font-mono text-slate-400 truncate flex items-center gap-2 pt-1 border-t border-slate-800/80">
                <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate">Active Sync • Last heartbeat 2s ago</span>
              </div>
            </div>

            {/* Secondary Portrait Totem Screen (4 Cols) */}
            <div className="col-span-4 rounded-2xl p-3 bg-slate-900/90 border border-slate-700/70 shadow-2xl backdrop-blur-md flex flex-col justify-between h-52">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[10px]">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span className="font-mono text-slate-300 truncate">TOTEM-04</span>
                </div>
                <span className="text-[9px] font-mono text-slate-400">9:16</span>
              </div>

              {/* Simulated Portrait Poster */}
              <div className="flex-1 my-2 rounded-xl bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 border border-indigo-900/30 p-2.5 flex flex-col justify-between text-center">
                <span className="text-[9px] font-bold text-blue-300 uppercase tracking-wider">
                  Store Promo
                </span>
                <div className="my-auto">
                  <p className="text-xs font-black text-white">40% OFF</p>
                  <p className="text-[8px] text-slate-400">Limited Time</p>
                </div>
                <div className="w-full bg-blue-500/20 rounded py-0.5 text-[8px] font-mono text-blue-300">
                  Looping
                </div>
              </div>

              <div className="text-[9px] font-mono text-emerald-400 text-center pt-1 border-t border-slate-800/80">
                ● Status: Synced
              </div>
            </div>
          </div>
        </div>

        {/* 3. Bottom Feature Badges */}
        <div className="relative z-10 pt-6 border-t border-slate-800/80 grid grid-cols-3 gap-4 text-xs">
          <div className="flex items-center gap-2.5 text-slate-300">
            <Monitor className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-[11px] leading-tight text-slate-300">Sub-Second Remote Commands</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-300">
            <RotateCw className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-[11px] leading-tight text-slate-300">Offline Failover Cache</span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-300">
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-[11px] leading-tight text-slate-300">Hierarchical Multi-Tenancy</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          RIGHT PANEL: CLEAN, PROFESSIONAL LOGIN FORM (5 COLS)
          ══════════════════════════════════════════════════════════════════════════ */}
      <div
        className={`lg:col-span-5 flex items-center justify-center p-6 sm:p-12 relative transition-colors ${
          dark ? 'bg-[#090D16]' : 'bg-slate-50'
        }`}
      >
        <div className="w-full max-w-sm space-y-7">
          {/* Mobile Header Branding (Visible on mobile only) */}
          <div className="lg:hidden text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
              <Tv className="w-6 h-6" />
            </div>
            <h2 className={`text-2xl font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
              STANDEE OS
            </h2>
            <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Digital Signage Console</p>
          </div>

          {/* Form Header */}
          <div className="space-y-1.5">
            <h2 className={`text-2xl font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
              Sign in to Console
            </h2>
            <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
              Enter your administrator credentials to access your screen network.
            </p>
          </div>

          {/* Error Message Box */}
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
              <span className="leading-relaxed font-medium">{error}</span>
            </div>
          )}

          {/* CapsLock Warning */}
          {capsLockActive && (
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Caps Lock is ON</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username Field */}
            <div className="space-y-1.5">
              <label className={`block text-xs font-semibold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${
                    dark
                      ? 'bg-slate-900 text-white border-slate-700 placeholder-slate-500 hover:border-slate-600'
                      : 'bg-white text-slate-900 border-slate-300 placeholder-slate-400 hover:border-slate-400 shadow-sm'
                  }`}
                />
              </div>
            </div>

            {/* Password Field with Show/Hide Toggle */}
            <div className="space-y-1.5">
              <label className={`block text-xs font-semibold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 ${
                    dark
                      ? 'bg-slate-900 text-white border-slate-700 placeholder-slate-500 hover:border-slate-600'
                      : 'bg-white text-slate-900 border-slate-300 placeholder-slate-400 hover:border-slate-400 shadow-sm'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`absolute inset-y-0 right-0 pr-3.5 flex items-center transition focus:outline-none cursor-pointer ${
                    dark ? 'text-slate-400 hover:text-blue-400' : 'text-slate-400 hover:text-blue-600'
                  }`}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Handle Checkbox */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    checked={rememberUser}
                    onChange={(e) => setRememberUser(e.target.checked)}
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      rememberUser
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : dark
                        ? 'border-slate-700 bg-slate-900'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {rememberUser && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
                <span className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Remember username
                </span>
              </label>

              <span className="text-[11px] text-slate-500 font-mono">
                Secure Session
              </span>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Footer Security Badging */}
          <div className="pt-4 border-t border-slate-800/80 text-center">
            <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 font-mono">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Signed JWT Authentication • Standee OS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
