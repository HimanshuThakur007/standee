import React, { useEffect, useState, useRef } from 'react';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import { useAuth } from '../context/AuthContext.js';
import { PageHeader } from '../components/PageHeader.js';
import { TeamTabs } from '../components/TeamTabs.js';
import {
  Crown,
  Store,
  User,
  Shield,
  Users as UsersGroup,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Network,
} from 'lucide-react';

interface UserItem {
  id: string;
  username: string;
  name: string;
  roleCode?: string;
  roleName: string;
  allowedMenus: string[];
  isSuperAdmin: boolean;
  createdById?: string | null;
  creatorName?: string;
  isActive: boolean;
}

export const Hierarchy: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Pan and Zoom
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panPosition, setPanPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement>(null);

  const isCurrentSuperAdmin = currentUser?.isSuperAdmin || currentUser?.roleCode === 'SUPER_ADMIN';
  const isCurrentAdmin = !isCurrentSuperAdmin && (currentUser?.roleCode === 'ADMIN' || currentUser?.username === 'admin');

  const loadData = async () => {
    try {
      setLoading(true);
      const uData = await fetchApi<UserItem[]>('/users');
      setUsers(uData);
    } catch (err) {
      console.error('Failed to load hierarchy:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(parseFloat((prev + 0.15).toFixed(2)), 2.0));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(parseFloat((prev - 0.15).toFixed(2)), 0.5));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
    setPanPosition({ x: 0, y: 0 });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (zoomLevel >= 1.25) {
      setZoomLevel(1);
      setPanPosition({ x: 0, y: 0 });
    } else {
      setZoomLevel(1.25);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panPosition.x, y: e.clientY - panPosition.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoomLevel((prev) => Math.min(Math.max(parseFloat((prev + delta).toFixed(2)), 0.5), 2.0));
  };

  const superAdmins = users.filter((u) => u.isSuperAdmin || u.roleCode === 'SUPER_ADMIN');
  const dealers = users.filter((u) => u.roleCode === 'DEALER' || u.roleCode?.includes('DEALER'));
  const customers = users.filter((u) => u.roleCode === 'CUSTOMER' || u.roleCode?.includes('CUSTOMER'));
  const operators = users.filter(
    (u) => !u.isSuperAdmin && u.roleCode !== 'SUPER_ADMIN' && !u.roleCode?.includes('DEALER') && !u.roleCode?.includes('CUSTOMER')
  );

  return (
    <div className="w-full px-5 sm:px-7 py-5 max-w-7xl mx-auto space-y-5 font-sans">
      <TeamTabs />
      <PageHeader
        title="Team Hierarchy"
        subtitle="See how accounts and team members are structured."
        icon={Network}
        iconColor="text-[#1677FF]"
        action={
          <div className={`flex items-center gap-1.5 p-1 rounded-lg border shadow-xs ${
            dark ? 'bg-[#0B1120] border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <button
              onClick={handleZoomOut}
              disabled={zoomLevel <= 0.5}
              className={`p-1.5 rounded disabled:opacity-30 transition ${
                dark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Zoom Out (-)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <span className={`px-2 font-mono text-xs font-bold min-w-[45px] text-center ${
              dark ? 'text-slate-200' : 'text-slate-800'
            }`}>
              {Math.round(zoomLevel * 100)}%
            </span>

            <button
              onClick={handleZoomIn}
              disabled={zoomLevel >= 2.0}
              className={`p-1.5 rounded disabled:opacity-30 transition ${
                dark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Zoom In (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <button
              onClick={handleResetZoom}
              className={`p-1.5 rounded transition ${
                dark ? 'text-slate-400 hover:text-blue-400 hover:bg-slate-800' : 'text-slate-600 hover:text-blue-600 hover:bg-slate-100'
              }`}
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        }
      />

      {loading ? (
        <div className="text-center py-16 text-slate-400">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-blue-500" />
          <p className="text-xs font-medium">Rendering Canvas...</p>
        </div>
      ) : (
        <div
          ref={stageRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
          className={`w-full rounded-xl border shadow-xl overflow-hidden p-5 select-none relative transition-colors ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          } ${
            dark ? 'bg-[#060911] border-slate-800/90' : 'bg-slate-50/80 border-slate-200'
          }`}
          style={{ minHeight: '520px' }}
        >
          <div
            className={`absolute inset-0 pointer-events-none ${dark ? 'opacity-[0.04]' : 'opacity-[0.07]'}`}
            style={{
              backgroundImage: 'radial-gradient(circle, #3b82f6 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          <div
            className="transition-transform duration-100 origin-top flex flex-col items-center space-y-4 min-w-[780px] mx-auto relative z-10"
            style={{
              transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomLevel})`,
              width: zoomLevel < 1 ? `${100 / zoomLevel}%` : '100%',
            }}
          >
            {/* LEVEL 1: SUPER ADMIN or SYSTEM ADMIN */}
            {isCurrentSuperAdmin ? (
              <div className="relative z-10 flex flex-col items-center">
                <div className={`px-4 py-2.5 rounded-xl border shadow-md flex items-center space-x-3 transition-transform hover:scale-105 ${
                  dark
                    ? 'bg-[#0B1120] border-blue-500/40 text-white'
                    : 'bg-white border-blue-400 text-slate-900 shadow-sm'
                }`}>
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                    <Crown className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className={`font-bold text-xs tracking-wide uppercase ${dark ? 'text-white' : 'text-slate-900'}`}>
                        {superAdmins[0]?.name || 'ROOT SUPER ADMIN'}
                      </h3>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    </div>
                    <p className={`text-2xs font-mono font-semibold ${dark ? 'text-blue-400' : 'text-blue-600'}`}>
                      Platform Master Owner
                    </p>
                  </div>
                </div>
                <div className="w-0.5 h-5 bg-gradient-to-b from-blue-500 to-blue-400"></div>
              </div>
            ) : isCurrentAdmin ? (
              <div className="relative z-10 flex flex-col items-center">
                <div className={`px-4 py-2.5 rounded-xl border shadow-md flex items-center space-x-3 transition-transform hover:scale-105 ${
                  dark
                    ? 'bg-[#0B1120] border-blue-500/40 text-white'
                    : 'bg-white border-blue-400 text-slate-900 shadow-sm'
                }`}>
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className={`font-bold text-xs tracking-wide uppercase ${dark ? 'text-white' : 'text-slate-900'}`}>
                        {currentUser?.name || 'SYSTEM ADMINISTRATOR'}
                      </h3>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    </div>
                    <p className={`text-2xs font-mono font-semibold ${dark ? 'text-blue-400' : 'text-blue-600'}`}>
                      System Administrator
                    </p>
                  </div>
                </div>
                <div className="w-0.5 h-5 bg-gradient-to-b from-blue-500 to-blue-400"></div>
              </div>
            ) : null}

            {(isCurrentSuperAdmin || isCurrentAdmin) && (
              <div className="w-[80%] h-0.5 bg-blue-500/40 relative -mt-5"></div>
            )}

            {/* DEALERS */}
            <div className={`grid ${(isCurrentSuperAdmin || isCurrentAdmin) ? 'grid-cols-3 gap-4' : 'grid-cols-1 max-w-xl'} w-full relative z-10 pt-2`}>
              {(dealers.length > 0
                ? dealers
                : [
                    { id: currentUser?.id || 'd1', name: currentUser?.name || 'MY DEALER ORGANIZATION', roleName: 'Dealer/Admin' },
                  ]
              ).map((dealer: any, idx: number) => {
                const dealerCustomers = customers.filter((c) => c.createdById === dealer.id);

                return (
                  <div key={dealer.id || idx} className="flex flex-col items-center space-y-3">
                    {(isCurrentSuperAdmin || isCurrentAdmin) && <div className="w-0.5 h-4 bg-blue-500/40 -mt-4"></div>}

                    <div className={`px-3.5 py-2.5 rounded-xl border w-full shadow-xs transition-all ${
                      dark
                        ? 'bg-[#0B1120] border-slate-800 hover:border-blue-500/40 text-white'
                        : 'bg-white border-slate-200 hover:border-blue-400 text-slate-900 shadow-sm'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2.5">
                          <div className={`w-7 h-7 rounded-md flex items-center justify-center ${
                            dark ? 'bg-blue-950/60 text-blue-400 border border-blue-900/50' : 'bg-blue-50 text-blue-600 border border-blue-200'
                          }`}>
                            <Store className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className={`font-bold text-xs truncate max-w-[130px] ${dark ? 'text-white' : 'text-slate-900'}`}>
                              {dealer.name}
                            </h4>
                            <span className={`text-2xs font-mono font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                              Dealer Node
                            </span>
                          </div>
                        </div>

                        <span className={`px-2 py-0.5 rounded text-2xs font-mono font-bold border ${
                          dark ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}>
                          {dealerCustomers.length} Clients
                        </span>
                      </div>
                    </div>

                    <div className="w-0.5 h-4 bg-gradient-to-b from-blue-500 to-emerald-500"></div>

                    {/* CUSTOMERS */}
                    <div className="grid grid-cols-2 gap-2.5 w-full">
                      {(dealerCustomers.length > 0
                        ? dealerCustomers
                        : [
                            { id: `c-${idx}-1`, name: 'Customer Node 1' },
                            { id: `c-${idx}-2`, name: 'Customer Node 2' },
                          ]
                      ).map((cust: any, cIdx: number) => {
                        const custOperators = operators.filter((o) => o.createdById === cust.id);

                        return (
                          <div key={cust.id || cIdx} className="flex flex-col items-center space-y-2">
                            <div className={`px-3 py-2 rounded-lg border w-full text-center space-y-0.5 shadow-xs ${
                              dark
                                ? 'bg-[#0B1120] border-slate-800 text-white'
                                : 'bg-white border-slate-200 text-slate-900 shadow-xs'
                            }`}>
                              <div className="flex items-center justify-center space-x-1.5">
                                <User className={`w-3.5 h-3.5 ${dark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                                <h5 className={`font-bold text-xs truncate ${dark ? 'text-white' : 'text-slate-900'}`}>
                                  {cust.name}
                                </h5>
                              </div>
                              <span className={`text-2xs block font-mono font-semibold ${dark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                Customer
                              </span>
                            </div>

                            <div className="w-0.5 h-3 bg-gradient-to-b from-emerald-500 to-blue-500"></div>

                            <div className={`px-2.5 py-1 rounded border w-full text-center ${
                              dark
                                ? 'bg-slate-900/90 border-slate-800 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}>
                              <div className="flex items-center justify-center space-x-1">
                                <Shield className="w-3 h-3 text-blue-500" />
                                <span className={`font-semibold text-2xs truncate ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                                  Operator Branch
                                </span>
                              </div>
                            </div>

                            <div className="w-0.5 h-3 bg-gradient-to-b from-blue-500 to-slate-700"></div>

                            <div className={`px-2 py-0.5 rounded border w-full text-center ${
                              dark
                                ? 'bg-slate-950 border-slate-800 text-slate-400'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                            }`}>
                              <div className="flex items-center justify-center space-x-1">
                                <UsersGroup className={`w-3 h-3 ${dark ? 'text-slate-400' : 'text-slate-500'}`} />
                                <span className={`font-mono text-2xs font-bold ${dark ? 'text-slate-300' : 'text-slate-800'}`}>
                                  {custOperators.length} Users
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Role Legend Bar */}
      <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 text-xs ${
        dark ? 'bg-[#0B1120] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xs'
      }`}>
        {isCurrentSuperAdmin ? (
          <div className="flex items-center space-x-1.5 text-blue-500 dark:text-blue-400 font-bold text-xs">
            <Crown className="w-3.5 h-3.5" />
            <span>Root Super Admin</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 text-blue-600 dark:text-blue-400 font-bold text-xs">
            <Shield className="w-3.5 h-3.5" />
            <span>System Administrator</span>
          </div>
        )}

        <div className="flex items-center space-x-1.5 text-blue-600 dark:text-blue-400 font-semibold text-xs">
          <Store className="w-3.5 h-3.5" />
          <span>Dealer Node</span>
        </div>

        <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
          <User className="w-3.5 h-3.5" />
          <span>Customer Node</span>
        </div>

        <div className={`flex items-center space-x-1.5 font-semibold text-xs ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
          <Shield className="w-3.5 h-3.5 text-blue-500" />
          <span>Operator Branch</span>
        </div>

        <div className={`flex items-center space-x-1.5 font-semibold text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
          <UsersGroup className="w-3.5 h-3.5 text-slate-400" />
          <span>Sub-Users</span>
        </div>
      </div>
    </div>
  );
};
