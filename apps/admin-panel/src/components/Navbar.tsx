import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.js';
import { useAuth } from '../context/AuthContext.js';
import { fetchApi } from '../services/api.js';
import {
  Sun,
  Moon,
  AlertTriangle,
  LogOut,
  Flame,
  CloudLightning,
  Lock,
  Megaphone,
  X,
  Menu,
} from 'lucide-react';

interface NavbarProps {
  onToggleMobileSidebar?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/devices': 'Screens',
  '/media': 'Library',
  '/playlists': 'Playlists',
  '/schedules': 'Schedules',
  '/simulator': 'Live Preview',
  '/users': 'Team',
  '/roles': 'Team',
  '/hierarchy': 'Team',
  '/licenses': 'Licenses',
};

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileSidebar }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dark = theme === 'dark';

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Standee';

  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyMsg, setEmergencyMsg] = useState('');
  const [sendingAlert, setSendingAlert] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSendEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSendingAlert(true);
      await fetchApi('/emergency', {
        method: 'POST',
        body: JSON.stringify({ message: emergencyMsg }),
      });
      alert('Urgent alert sent to all connected screens!');
      setShowEmergencyModal(false);
    } catch {
      alert('Failed to send urgent alert');
    } finally {
      setSendingAlert(false);
    }
  };

  const handleClearEmergency = async () => {
    try {
      await fetchApi('/emergency', {
        method: 'POST',
        body: JSON.stringify({ message: '' }),
      });
      alert('Urgent alert cleared across all screens.');
      setShowEmergencyModal(false);
      setEmergencyMsg('');
    } catch {
      alert('Failed to clear alert');
    }
  };

  const renderModal = () => {
    if (!showEmergencyModal) return null;

    const modalContent = (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
        <div
          className={`p-6 rounded-2xl border w-full max-w-lg shadow-2xl space-y-5 ${
            dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className={`flex items-start justify-between border-b pb-4 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">Send Urgent Screen Alert</h2>
                <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Show an important message on all connected screens right away.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowEmergencyModal(false)}
              className={`p-1 rounded-lg transition ${dark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            <label className={`block text-xs font-semibold ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
              Quick Templates
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEmergencyMsg('⚠️ EMERGENCY: Fire Alarm Triggered. Please Evacuate Immediately.')}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 flex items-center gap-1.5 transition"
              >
                <Flame className="w-3.5 h-3.5" /> Fire Evacuation
              </button>
              <button
                type="button"
                onClick={() => setEmergencyMsg('⚠️ WEATHER ALERT: Severe Storm Warning. Please Remain Indoors.')}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 flex items-center gap-1.5 transition"
              >
                <CloudLightning className="w-3.5 h-3.5" /> Weather Alert
              </button>
              <button
                type="button"
                onClick={() => setEmergencyMsg('⚠️ SECURITY NOTICE: Access Restricted. Please Await Instructions.')}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 flex items-center gap-1.5 transition"
              >
                <Lock className="w-3.5 h-3.5" /> Lockdown
              </button>
              <button
                type="button"
                onClick={() => setEmergencyMsg('📢 NOTICE: Scheduled Maintenance in Progress.')}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 flex items-center gap-1.5 transition"
              >
                <Megaphone className="w-3.5 h-3.5" /> General Notice
              </button>
            </div>
          </div>

          <form onSubmit={handleSendEmergency} className="space-y-4">
            <div>
              <label className={`block text-xs font-semibold mb-1.5 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                Alert Message
              </label>
              <textarea
                rows={3}
                required
                placeholder="Type the message you want to show on all screens..."
                value={emergencyMsg}
                onChange={(e) => setEmergencyMsg(e.target.value)}
                className={`w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 ${
                  dark ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-50 text-slate-900 border-slate-200'
                }`}
              />
            </div>

            <div className={`flex items-center justify-between pt-3 border-t ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
              <button
                type="button"
                onClick={handleClearEmergency}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition ${
                  dark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Clear Alert
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(false)}
                  className={`px-4 py-2 text-xs font-medium rounded-xl ${dark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingAlert}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-sm transition disabled:opacity-50"
                >
                  {sendingAlert ? 'Sending...' : 'Send to All Screens'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    );

    return ReactDOM.createPortal(modalContent, document.body);
  };

  return (
    <>
      <header
        className={`h-16 px-4 sm:px-6 flex items-center justify-between shrink-0 sticky top-0 z-30 border-b transition-colors duration-200 ${
          dark
            ? 'bg-slate-900/95 border-slate-800 text-white'
            : 'bg-white border-slate-200/80 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileSidebar}
            className={`md:hidden p-2 rounded-xl border transition ${
              dark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <h2 className={`text-lg font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-800'}`}>
            {pageTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowEmergencyModal(true)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition ${
              dark
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25'
                : 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Urgent Alert</span>
          </button>

          <button
            onClick={toggleTheme}
            className={`p-2 rounded-full border transition ${
              dark
                ? 'bg-slate-800 text-amber-400 border-slate-700 hover:bg-slate-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
            title={`Switch to ${dark ? 'Light' : 'Dark'} Mode`}
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className={`flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border transition ${
                dark
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-[#1677FF] flex items-center justify-center font-bold text-xs text-white shrink-0">
                {user?.name ? user.name.substring(0, 2).toUpperCase() : 'AD'}
              </div>
              <span className="hidden md:inline text-xs font-semibold truncate max-w-[110px]">
                {user?.name || 'Admin'}
              </span>
            </button>

            {showUserMenu && (
              <div
                className={`absolute right-0 mt-2 w-48 rounded-2xl border shadow-xl p-2 z-50 ${
                  dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className={`px-3 py-2 border-b text-xs ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <p className="font-semibold truncate">{user?.name}</p>
                  <p className={`text-[11px] truncate ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {user?.roleName || 'Administrator'}
                  </p>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 flex items-center gap-2 mt-1 transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {renderModal()}
    </>
  );
};
