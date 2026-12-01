import React, { useEffect, useState, useMemo } from 'react';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import { useAuth } from '../context/AuthContext.js';
import { PageHeader } from '../components/PageHeader.js';
import { TeamTabs } from '../components/TeamTabs.js';
import {
  Users as UsersIcon,
  UserPlus,
  Building2,
  UserCheck,
  Edit3,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  UserCog,
  Store,
  Power,
  Shield,
  Crown,
  Eye,
  EyeOff,
} from 'lucide-react';

const MODULE_NAME_MAP: Record<string, string> = {
  dashboard: 'Dashboard',
  devices: 'Displays',
  media: 'Media',
  playlists: 'Playlists',
  schedules: 'Schedules',
  roles: 'Roles',
  users: 'Users',
  licenses: 'Licensing',
  simulator: 'Simulator',
};

export const Users: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCreatorFilter, setSelectedCreatorFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [uData, rData] = await Promise.all([
        fetchApi<any[]>('/users'),
        fetchApi<any[]>('/roles'),
      ]);
      setUsers(uData);
      setRoles(rData);

      if (rData.length > 0 && !selectedRoleId) {
        const defaultRole = rData.find((r) => r.code === 'CUSTOMER' || r.code === 'DEALER' || r.code === 'OPERATOR') || rData[0];
        setSelectedRoleId(defaultRole.id);
      }
    } catch (err) {
      console.error('Failed to load user management:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const creatorBreakdown = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};
    users.forEach((item) => {
      const isSuper = item.creatorName?.toLowerCase().includes('super') || item.creatorName === 'System Master';
      const cName = isSuper || !item.creatorName || item.creatorName === 'Main Admin'
        ? 'System Administrator'
        : item.creatorName;
      const cId = item.createdById || 'system';
      if (!counts[cId]) {
        counts[cId] = { name: cName, count: 0 };
      }
      counts[cId].count += 1;
    });
    return Object.entries(counts).map(([id, data]) => ({ id, ...data }));
  }, [users]);

  const openCreateModal = () => {
    setEditingUserId(null);
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setName('');
    const defaultRole = roles.find((r) => r.code === 'CUSTOMER' || r.code === 'DEALER') || roles[0];
    if (defaultRole) {
      setSelectedRoleId(defaultRole.id);
      setIsAdminUser(defaultRole.code === 'ADMIN');
    } else {
      setIsAdminUser(false);
    }
    setIsActive(true);
    setShowAddModal(true);
  };

  const openEditModal = (u: any) => {
    setEditingUserId(u.id);
    setUsername(u.username);
    setPassword('');
    setShowPassword(false);
    setName(u.name);
    setSelectedRoleId(u.roleId || '');
    setIsAdminUser(Boolean(u.isAdmin));
    setIsActive(u.isActive);
    setShowAddModal(true);
  };

  const handleToggleUserStatus = async (u: any) => {
    const nextStatus = !u.isActive;
    const actionWord = nextStatus ? 'ACTIVATING' : 'DEACTIVATING';

    const confirmMsg = nextStatus
      ? `Are you sure you want to ACTIVATE "${u.name}"?`
      : `⚠️ DEACTIVATION WARNING:\n\nAre you sure you want to DEACTIVATE "${u.name}"?\n\nThis will automatically suspend all sub-accounts under this branch!`;

    if (!confirm(confirmMsg)) return;

    try {
      await fetchApi(`/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: nextStatus }),
      });
      loadData();
    } catch (err: any) {
      alert(err.message || `Failed to ${actionWord.toLowerCase()} user.`);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingUserId) {
        await fetchApi(`/users/${editingUserId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name,
            ...(password ? { password } : {}),
            roleId: selectedRoleId,
            isAdmin: isAdminUser,
            isActive,
          }),
        });
      } else {
        if (!password) {
          alert('Password is required for new users');
          setSubmitting(false);
          return;
        }
        await fetchApi('/users', {
          method: 'POST',
          body: JSON.stringify({
            username,
            password,
            name,
            roleId: selectedRoleId,
            isAdmin: isAdminUser,
          }),
        });
      }

      setShowAddModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save user account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (id: string, uname: string) => {
    if (!confirm(`Are you sure you want to delete user "${uname}"?`)) return;
    try {
      await fetchApi(`/users/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete user');
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.roleName?.toLowerCase().includes(search.toLowerCase());

    const matchesCreator =
      selectedCreatorFilter === 'ALL' || (u.createdById || 'system') === selectedCreatorFilter;

    return matchesSearch && matchesCreator;
  });

  const dealersCount = users.filter((u) => u.roleCode === 'DEALER').length;
  const customersCount = users.filter((u) => u.roleCode === 'CUSTOMER').length;
  const operatorsCount = users.filter((u) => u.roleCode === 'OPERATOR').length;

  return (
    <div className="w-full px-5 sm:px-7 py-5 max-w-7xl mx-auto space-y-5 font-sans">
      <TeamTabs />
      <PageHeader
        title="Team Members"
        subtitle="Add team members and choose what they can access."
        icon={UsersIcon}
        iconColor="text-[#1677FF]"
        action={
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-[#1677FF] hover:bg-blue-600 text-white font-semibold rounded-full shadow-sm flex items-center justify-center gap-1.5 text-xs transition"
          >
            <UserPlus className="w-4 h-4" /> New Member
          </button>
        }
      />

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Total Accounts</span>
            <UsersIcon className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {users.length}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Dealers / Resellers</span>
            <Store className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {dealersCount}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Customer Admins</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            {customersCount}
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border transition-all ${
          dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Display Operators</span>
            <UserCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
            {operatorsCount}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 w-full">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, handle, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-xs border transition focus:outline-none focus:border-blue-500 ${
                dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-white text-slate-900 border-slate-200 shadow-xs'
              }`}
            />
          </div>

          {creatorBreakdown.length > 0 && (
            <select
              value={selectedCreatorFilter}
              onChange={(e) => setSelectedCreatorFilter(e.target.value)}
              className={`text-xs font-semibold rounded-lg px-3 py-1.5 border focus:outline-none focus:border-blue-500 transition ${
                dark ? 'bg-slate-900 text-slate-200 border-slate-800' : 'bg-white text-slate-800 border-slate-200 shadow-xs'
              }`}
            >
              <option value="ALL">All Scopes ({users.length} accounts)</option>
              {creatorBreakdown.map((u) => (
                <option key={u.id} value={u.id}>
                  Created by {u.name} ({u.count})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* User Directory Cards */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-blue-500" />
          <p className="text-sm font-medium">Loading Accounts...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredUsers.map((u) => {
            const isDealer = u.roleCode === 'DEALER' || u.roleCode?.includes('DEALER');
            const isCustomer = u.roleCode === 'CUSTOMER' || u.roleCode?.includes('CUSTOMER');
            const isSuperAdmin = (u.isSuperAdmin || u.roleCode === 'SUPER_ADMIN') && u.username !== 'admin';
            const isAdmin = (Boolean(u.isAdmin) || u.roleCode === 'ADMIN' || u.username === 'admin') && !isDealer && !isCustomer;

            return (
              <div
                key={u.id}
                className={`border rounded-xl p-4 shadow-xs space-y-3.5 flex flex-col justify-between transition-all duration-150 ${
                  dark
                    ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] hover:border-blue-500/35'
                    : 'bg-white border-slate-200/90 shadow-xs'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSuperAdmin
                          ? 'bg-amber-600 text-white shadow-xs'
                          : isAdmin
                          ? 'bg-blue-600 text-white shadow-xs'
                          : isDealer
                          ? 'bg-blue-950/60 text-blue-400 border border-blue-900/60'
                          : isCustomer
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/60'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}>
                        {isDealer ? (
                          <Store className="w-4 h-4" />
                        ) : isCustomer ? (
                          <Building2 className="w-4 h-4" />
                        ) : isSuperAdmin ? (
                          <Crown className="w-4 h-4" />
                        ) : isAdmin ? (
                          <Shield className="w-4 h-4" />
                        ) : (
                          u.name.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className={`font-bold text-sm truncate ${dark ? 'text-white' : 'text-slate-900'}`}>
                          {u.name}
                        </h3>
                        <p className="text-xs text-slate-400 truncate">@{u.username}</p>
                      </div>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-2xs font-bold border shrink-0 tracking-wide uppercase ${
                      isSuperAdmin
                        ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                        : isAdmin
                        ? 'bg-blue-600/15 text-blue-400 border-blue-500/30'
                        : isDealer
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        : isCustomer
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {u.roleName || 'User Account'}
                    </span>
                  </div>

                  <div className={`p-3 rounded-lg border space-y-2 text-xs ${
                    dark ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className={dark ? 'text-slate-400' : 'text-slate-600 font-medium'}>Created By:</span>
                      <span className={`font-semibold truncate max-w-[150px] ${dark ? 'text-slate-300' : 'text-slate-900 font-bold'}`}>
                        {u.creatorName?.toLowerCase().includes('super') || !u.creatorName || u.creatorName === 'System Master' || u.creatorName === 'Main Admin'
                          ? 'System Administrator'
                          : u.creatorName}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className={dark ? 'text-slate-400' : 'text-slate-600 font-medium'}>Super Admin (isSuperAdmin):</span>
                      <span className={`px-2 py-0.5 rounded text-2xs font-mono font-bold border ${
                        u.isSuperAdmin
                          ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                          : dark
                          ? 'bg-slate-900 text-slate-400 border-slate-800'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {u.isSuperAdmin ? '1 (SuperAdmin)' : '0 (No)'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className={dark ? 'text-slate-400' : 'text-slate-600 font-medium'}>Admin (isAdmin):</span>
                      <span className={`px-2 py-0.5 rounded text-2xs font-mono font-bold border ${
                        u.isAdmin
                          ? 'bg-blue-500/15 text-blue-500 border-blue-500/30'
                          : dark
                          ? 'bg-slate-900 text-slate-400 border-slate-800'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {u.isAdmin ? '1 (Admin)' : '0 (No)'}
                      </span>
                    </div>

                    {u.companyCode && (
                      <div className="flex justify-between items-center text-xs">
                        <span className={dark ? 'text-slate-400' : 'text-slate-600 font-medium'}>Entity Code:</span>
                        <span className="px-2 py-0.5 rounded text-2xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {u.companyCode}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-xs">
                      <span className={dark ? 'text-slate-400' : 'text-slate-600 font-medium'}>Status:</span>
                      <span className={`px-2 py-0.5 rounded-full text-2xs font-bold flex items-center gap-1 border ${
                        u.isActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                      }`}>
                        {u.isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </div>

                    <div className={`pt-2 border-t ${dark ? 'border-slate-800/40' : 'border-slate-200'}`}>
                      <span className={`text-2xs font-bold uppercase tracking-wider block mb-1 ${dark ? 'text-slate-400' : 'text-slate-700'}`}>
                        Modules ({u.allowedMenus?.length || 0}):
                      </span>
                      <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                        {u.allowedMenus?.map((m: string) => (
                          <span
                            key={m}
                            className={`px-2 py-0.5 rounded text-2xs font-medium border ${
                              dark
                                ? 'bg-slate-900 text-slate-300 border-slate-800'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {MODULE_NAME_MAP[m] || m}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`pt-2.5 border-t flex items-center justify-between ${
                  dark ? 'border-slate-800/80' : 'border-slate-200'
                }`}>
                  <button
                    onClick={() => handleToggleUserStatus(u)}
                    disabled={(u.isSuperAdmin && u.username === 'superadmin') || u.id === currentUser?.id}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition disabled:opacity-30 ${
                      u.isActive
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{u.isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => openEditModal(u)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition ${
                        dark
                          ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5 text-blue-400" /> Edit
                    </button>

                    <button
                      onClick={() => handleDeleteUser(u.id, u.username)}
                      disabled={(u.isSuperAdmin && u.username === 'superadmin') || u.id === currentUser?.id}
                      className="p-1 text-slate-400 hover:text-rose-400 transition rounded hover:bg-slate-800 disabled:opacity-30"
                      title="Delete User"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* User Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className={`p-6 rounded-2xl border w-full max-w-md shadow-2xl space-y-4 my-8 ${
            dark ? 'bg-[#0B1120] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <UserCog className="w-4 h-4 text-blue-400" />
                {editingUserId ? 'Edit User Account' : 'Create User Account'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3.5">
              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Username (Handle)</label>
                <input
                  type="text"
                  required
                  disabled={!!editingUserId}
                  placeholder="e.g. dealer_west"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 disabled:opacity-50 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Full Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Digital (Dealer)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {editingUserId ? 'New Password (Leave blank to keep)' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required={!editingUserId}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 pr-9 border text-sm transition focus:outline-none focus:border-blue-500 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Role Template
                </label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => {
                    const rId = e.target.value;
                    setSelectedRoleId(rId);
                    const r = roles.find((role) => role.id === rId);
                    if (r) {
                      setIsAdminUser(r.code === 'ADMIN');
                    }
                  }}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className={`p-3 rounded-lg border flex items-center space-x-3 ${
                dark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <input
                  type="checkbox"
                  id="isAdminToggle"
                  checked={isAdminUser}
                  onChange={(e) => setIsAdminUser(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4 cursor-pointer"
                />
                <div>
                  <label htmlFor="isAdminToggle" className={`text-xs font-bold cursor-pointer block ${dark ? 'text-slate-200' : 'text-slate-900'}`}>
                    Administrator Access (<code className="font-mono text-2xs text-blue-400">isAdmin</code> = {isAdminUser ? '1' : '0'})
                  </label>
                  <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                    Designates this account as a System Administrator ({isAdminUser ? '1 / True' : '0 / False'} stored in DB).
                  </p>
                </div>
              </div>

              {editingUserId && (
                <div className={`p-3 rounded-lg border flex items-center space-x-3 ${
                  dark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <input
                    type="checkbox"
                    id="isActiveToggle"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4 cursor-pointer"
                  />
                  <div>
                    <label htmlFor="isActiveToggle" className={`text-xs font-bold cursor-pointer block ${dark ? 'text-slate-200' : 'text-slate-900'}`}>
                      Account Active Status
                    </label>
                    <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                      Deactivating will cascade suspension to all sub-accounts.
                    </p>
                  </div>
                </div>
              )}

              <div className={`flex justify-end space-x-2 pt-3 border-t ${
                dark ? 'border-slate-800' : 'border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs shadow-sm shadow-blue-600/20 transition disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingUserId ? 'Update Account' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
