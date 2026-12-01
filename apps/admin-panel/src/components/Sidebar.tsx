import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useTheme } from '../context/ThemeContext.js';
import {
  LayoutDashboard,
  Monitor,
  Film,
  ListVideo,
  Calendar,
  PlaySquare,
  Users,
  KeyRound,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  Tv,
  Upload,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { user, logout, hasMenuAccess } = useAuth();
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const navigate = useNavigate();
  const [showHelpModal, setShowHelpModal] = useState(false);

  const navLinks = [
    { to: '/', key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/devices', key: 'devices', label: 'Screens', icon: Monitor },
    { to: '/media', key: 'media', label: 'Library', icon: Film },
    { to: '/playlists', key: 'playlists', label: 'Playlists', icon: ListVideo },
    { to: '/schedules', key: 'schedules', label: 'Schedules', icon: Calendar },
    { to: '/simulator', key: 'simulator', label: 'Live Preview', icon: PlaySquare },
    { to: '/users', key: 'users', label: 'Team', icon: Users },
    { to: '/licenses', key: 'licenses', label: 'Licenses', icon: KeyRound },
  ];

  const visibleLinks = navLinks.filter((l) => hasMenuAccess(l.key));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderHelpModal = () => {
    if (!showHelpModal) return null;
    return ReactDOM.createPortal(
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
        <div
          className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
            dark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className={`px-6 py-4 border-b flex items-center justify-between ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">How to Use Standee</h2>
                <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  3 simple steps to show content on your screens
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowHelpModal(false)}
              className={`p-1.5 rounded-lg transition ${dark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            <div className={`p-4 rounded-xl border flex items-start gap-4 ${dark ? 'bg-slate-800/50 border-slate-700' : 'bg-blue-50/60 border-blue-100'}`}>
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                1
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-blue-600" /> Upload Photos or Videos
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Go to <strong>Library</strong> and click <strong>+ Upload Media</strong> to add your images or videos.
                </p>
              </div>
            </div>

            <div className={`p-4 rounded-xl border flex items-start gap-4 ${dark ? 'bg-slate-800/50 border-slate-700' : 'bg-indigo-50/60 border-indigo-100'}`}>
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                2
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <ListVideo className="w-4 h-4 text-indigo-600" /> Create a Playlist
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Go to <strong>Playlists</strong>, click <strong>+ New Playlist</strong>, and pick the photos/videos you want to play in a loop.
                </p>
              </div>
            </div>

            <div className={`p-4 rounded-xl border flex items-start gap-4 ${dark ? 'bg-slate-800/50 border-slate-700' : 'bg-emerald-50/60 border-emerald-100'}`}>
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                3
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Publish to Your Screen
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  Add your screen in <strong>Screens</strong>, then click <strong>Publish</strong> on any playlist to send it live immediately.
                </p>
              </div>
            </div>
          </div>

          <div className={`px-6 py-4 border-t flex justify-end gap-2 ${dark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50'}`}>
            <button
              onClick={() => {
                setShowHelpModal(false);
                navigate('/media');
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <span>Go to Library</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden transition-opacity"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-50 flex flex-col h-screen shrink-0 transition-all duration-300 bg-[#1B1F27] text-slate-200 border-r border-slate-800/90 ${
          mobileOpen ? 'translate-x-0 w-60' : '-translate-x-full md:translate-x-0'
        } ${collapsed ? 'md:w-20' : 'md:w-60'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-[#1677FF] flex items-center justify-center text-white shadow-lg shadow-blue-600/30 shrink-0">
              <Tv className="w-5 h-5" />
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="truncate">
                <h1 className="font-bold tracking-tight text-base text-white leading-none">
                  Standee
                </h1>
                <p className="text-[11px] text-slate-400 mt-0.5">Signage Manager</p>
              </div>
            )}
          </div>

          <div className="flex items-center">
            <button
              onClick={onToggleCollapse}
              className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={onCloseMobile}
                title={collapsed && !mobileOpen ? link.label : undefined}
                className={({ isActive }) =>
                  `flex items-center ${
                    collapsed && !mobileOpen ? 'justify-center px-2' : 'gap-3 px-3.5'
                  } py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#1677FF] text-white font-semibold shadow-md shadow-blue-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    {(!collapsed || mobileOpen) && <span className="truncate">{link.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Utility Links & User Profile */}
        <div className="px-3 py-3 border-t border-slate-800/80 space-y-1">
          <button
            onClick={() => setShowHelpModal(true)}
            title={collapsed && !mobileOpen ? 'How It Works' : undefined}
            className={`w-full flex items-center ${
              collapsed && !mobileOpen ? 'justify-center px-2' : 'gap-3 px-3.5'
            } py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition`}
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-amber-400" />
            {(!collapsed || mobileOpen) && <span>How It Works</span>}
          </button>

          <button
            onClick={handleLogout}
            title={collapsed && !mobileOpen ? 'Logout' : undefined}
            className={`w-full flex items-center ${
              collapsed && !mobileOpen ? 'justify-center px-2' : 'gap-3 px-3.5'
            } py-2 rounded-xl text-sm font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {(!collapsed || mobileOpen) && <span>Logout</span>}
          </button>

          {/* Compact User Card */}
          <div className="pt-2">
            <div
              className={`flex items-center ${
                collapsed && !mobileOpen ? 'justify-center p-1.5' : 'gap-2.5 p-2'
              } rounded-xl bg-white/5 border border-white/10`}
            >
              <div className="w-8 h-8 rounded-full bg-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
              </div>
              {(!collapsed || mobileOpen) && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {user?.name || 'Administrator'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {user?.roleName || 'Admin'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
      {renderHelpModal()}
    </>
  );
};
