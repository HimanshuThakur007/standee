import React, { useEffect, useState } from 'react';
import { fetchApi } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.js';
import { useAuth } from '../context/AuthContext.js';
import { PageHeader } from '../components/PageHeader.js';
import { TeamTabs } from '../components/TeamTabs.js';
import {
  ShieldCheck,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  Users,
  Lock,
  CheckCircle2,
  LayoutDashboard,
  Monitor,
  Image,
  ListVideo,
  Calendar,
  KeyRound,
  PlaySquare,
  Check,
  Eye,
  UserCheck,
} from 'lucide-react';

interface PermissionItem {
  id: string;
  key: string;
  name: string;
  description: string;
  category: string;
}

const PERMISSION_ICONS: Record<string, any> = {
  dashboard: LayoutDashboard,
  devices: Monitor,
  media: Image,
  playlists: ListVideo,
  schedules: Calendar,
  roles: ShieldCheck,
  users: Users,
  licenses: KeyRound,
  simulator: PlaySquare,
};

export const Roles: React.FC = () => {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const { user: currentUser } = useAuth();

  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [isReadOnlyModal, setIsReadOnlyModal] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [allowedMenus, setAllowedMenus] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [roleData, permData] = await Promise.all([
        fetchApi<any[]>('/roles'),
        fetchApi<PermissionItem[]>('/permissions'),
      ]);
      setRoles(roleData);
      setPermissions(permData);
    } catch (err) {
      console.error('Failed to load roles master:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const canEditRole = (r: any) => {
    if (r.code === 'SUPER_ADMIN') return false;
    if (r.isSystem) return Boolean(currentUser?.isSuperAdmin || currentUser?.isAdmin);
    // Custom roles: can be edited by Super Admin or the creator
    return Boolean(currentUser?.isSuperAdmin || (currentUser?.id && r.createdById === currentUser.id));
  };

  const canDeleteRole = (r: any) => {
    if (r.isSystem || r.code === 'SUPER_ADMIN') return false;
    return Boolean(currentUser?.isSuperAdmin || (currentUser?.id && r.createdById === currentUser.id));
  };

  const openCreateModal = () => {
    setEditingRoleId(null);
    setIsReadOnlyModal(false);
    setName('');
    setCode('');
    setDescription('');
    setAllowedMenus(permissions.map((p) => p.key));
    setShowModal(true);
  };

  const openViewOrEditModal = (role: any) => {
    const editable = canEditRole(role);
    setEditingRoleId(role.id);
    setIsReadOnlyModal(!editable);
    setName(role.name);
    setCode(role.code);
    setDescription(role.description || '');
    let menus = role.allowedMenus || [];
    if (typeof menus === 'string') {
      try {
        menus = JSON.parse(menus);
      } catch (e) {
        menus = [];
      }
    }
    setAllowedMenus(menus);
    setShowModal(true);
  };

  const isSuperAdminRole = code === 'SUPER_ADMIN';

  const togglePermission = (key: string) => {
    if (isSuperAdminRole || isReadOnlyModal) return;
    if (allowedMenus.includes(key)) {
      setAllowedMenus(allowedMenus.filter((m) => m !== key));
    } else {
      setAllowedMenus([...allowedMenus, key]);
    }
  };

  const selectAllPermissions = () => {
    if (isSuperAdminRole || isReadOnlyModal) return;
    setAllowedMenus(permissions.map((p) => p.key));
  };

  const clearAllPermissions = () => {
    if (isSuperAdminRole || isReadOnlyModal) return;
    setAllowedMenus([]);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuperAdminRole || isReadOnlyModal) {
      setShowModal(false);
      return;
    }
    setSubmitting(true);
    try {
      if (editingRoleId) {
        await fetchApi(`/roles/${editingRoleId}`, {
          method: 'PUT',
          body: JSON.stringify({
            name,
            description,
            allowedMenus,
          }),
        });
      } else {
        await fetchApi('/roles', {
          method: 'POST',
          body: JSON.stringify({
            name,
            code,
            description,
            allowedMenus,
          }),
        });
      }

      setShowModal(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save role master entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async (id: string, roleName: string) => {
    if (!confirm(`Are you sure you want to delete role "${roleName}"?`)) return;
    try {
      await fetchApi(`/roles/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete role');
    }
  };

  const getPermissionLabel = (key: string) => {
    const perm = permissions.find((p) => p.key === key);
    return perm ? perm.name : key;
  };

  return (
    <div className="w-full px-5 sm:px-7 py-5 max-w-7xl mx-auto space-y-5 font-sans">
      <TeamTabs />
      <PageHeader
        title="Roles & Permissions"
        subtitle="Choose what each role can view and manage."
        icon={ShieldCheck}
        iconColor="text-[#1677FF]"
        action={
          <button
            onClick={openCreateModal}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow-sm shadow-blue-600/20 flex items-center gap-1.5 text-xs transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" /> Create Custom Role
          </button>
        }
      />

      {loading ? (
        <div className="text-center py-12 text-slate-400">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-2 text-blue-500" />
          <p className="text-sm font-medium">Loading RBAC Registry...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {roles.map((r) => {
            let roleAllowedMenus: string[] = [];
            if (Array.isArray(r.allowedMenus)) {
              roleAllowedMenus = r.allowedMenus;
            } else if (typeof r.allowedMenus === 'string') {
              try {
                roleAllowedMenus = JSON.parse(r.allowedMenus);
              } catch (e) {
                roleAllowedMenus = [];
              }
            }

            const isOwnRole = currentUser?.id && r.createdById === currentUser.id;
            const editable = canEditRole(r);
            const deletable = canDeleteRole(r);

            return (
              <div
                key={r.id}
                className={`border rounded-xl p-4 shadow-xs space-y-3.5 flex flex-col justify-between transition-all duration-150 ${
                  dark ? 'bg-[#0B1120] border-slate-800/80 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] hover:border-blue-500/35' : 'bg-white border-slate-200/90 shadow-xs'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2 rounded-lg shrink-0 ${
                        dark ? 'bg-blue-950/40 text-blue-400 border border-blue-900/50' : 'bg-blue-50 text-blue-600 border border-blue-100'
                      }`}>
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className={`font-bold text-sm truncate ${dark ? 'text-white' : 'text-slate-900'}`}>
                          {r.name}
                        </h3>
                        <span className={`text-xs font-mono tracking-wider ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                          CODE: {r.code}
                        </span>
                      </div>
                    </div>

                    {r.isSystem ? (
                      <span className="px-2 py-0.5 bg-slate-800 border border-slate-700 text-blue-300 text-2xs font-bold rounded flex items-center gap-1 shrink-0 uppercase">
                        <Lock className="w-3 h-3 text-blue-400" /> SYSTEM CORE
                      </span>
                    ) : isOwnRole ? (
                      <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-2xs font-bold rounded shrink-0 uppercase flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-emerald-400" /> YOUR ROLE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-2xs font-bold rounded shrink-0 uppercase">
                        {r.createdBy?.companyName || r.createdBy?.name || 'CUSTOM'}
                      </span>
                    )}
                  </div>

                  <p className={`text-xs min-h-[32px] line-clamp-2 ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                    {r.description || 'Custom access privilege policy and rights configuration.'}
                  </p>

                  <div className={`p-3 rounded-lg border space-y-2 text-xs ${
                    dark ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className={`font-medium flex items-center gap-1.5 ${dark ? 'text-slate-400' : 'text-slate-700'}`}>
                        <Users className="w-3.5 h-3.5 text-blue-500" /> Bound Accounts:
                      </span>
                      <span className="font-mono text-blue-400 font-bold bg-blue-500/10 px-2 py-0.5 rounded text-xs border border-blue-500/20">
                        {r.userCount || 0} Accounts
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className={`text-2xs font-bold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                          Granted Modules:
                        </span>
                        <span className="text-xs font-mono text-emerald-400 font-bold">
                          {roleAllowedMenus.length} / {permissions.length}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-0.5">
                        {roleAllowedMenus.map((key: string) => {
                          const IconComponent = PERMISSION_ICONS[key] || CheckCircle2;
                          const label = getPermissionLabel(key);

                          return (
                            <div
                              key={key}
                              className={`px-2 py-0.5 rounded text-2xs font-medium border flex items-center gap-1 ${
                                dark
                                  ? 'bg-slate-900 text-slate-300 border-slate-800'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              <IconComponent className="w-3 h-3 text-blue-400" />
                              <span>{label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`pt-2.5 border-t flex items-center justify-end space-x-1.5 ${
                  dark ? 'border-slate-800/80' : 'border-slate-200'
                }`}>
                  <button
                    onClick={() => openViewOrEditModal(r)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition ${
                      dark
                        ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    }`}
                  >
                    {editable ? (
                      <>
                        <Edit3 className="w-3.5 h-3.5 text-blue-400" /> Edit Permissions
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-slate-400" /> View Rights
                      </>
                    )}
                  </button>

                  {deletable && (
                    <button
                      onClick={() => handleDeleteRole(r.id, r.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition hover:bg-slate-800"
                      title="Delete Custom Role"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Role Master Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className={`p-6 rounded-2xl border w-full max-w-xl shadow-2xl space-y-4 my-8 ${
            dark ? 'bg-[#0B1120] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className={`flex items-center justify-between border-b pb-3 ${
              dark ? 'border-slate-800' : 'border-slate-200'
            }`}>
              <h2 className="text-base font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                {isSuperAdminRole
                  ? 'Super User Rights (Permanent)'
                  : isReadOnlyModal
                  ? 'View Role Rights (Read-Only)'
                  : editingRoleId
                  ? 'Edit Role Rights'
                  : 'Create Custom Role'}
              </h2>

              {!isSuperAdminRole && !isReadOnlyModal && (
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={selectAllPermissions}
                    className="px-2.5 py-1 bg-blue-600/20 text-blue-400 rounded text-xs font-semibold hover:bg-blue-600/30 border border-blue-500/30"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={clearAllPermissions}
                    className={`px-2.5 py-1 rounded text-xs font-semibold ${
                      dark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Clear All
                  </button>
                </div>
              )}
            </div>

            {isSuperAdminRole && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs flex items-center gap-2.5">
                <Lock className="w-4 h-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-bold">Permanent Super User Permissions</p>
                  <p className="text-2xs text-amber-600/90 dark:text-amber-400/90">
                    Super User maintains unrestricted root access across all platform modules. Permissions cannot be edited, restricted, or deleted.
                  </p>
                </div>
              </div>
            )}

            {isReadOnlyModal && !isSuperAdminRole && (
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs flex items-center gap-2.5">
                <Lock className="w-4 h-4 shrink-0 text-blue-400" />
                <div>
                  <p className="font-bold">Read-Only Role Rights</p>
                  <p className="text-2xs text-slate-400">
                    This role is managed at a higher administrative level and its granted rights cannot be altered directly.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveRole} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Role Title / Name</label>
                  <input
                    type="text"
                    required
                    disabled={isSuperAdminRole || isReadOnlyModal}
                    placeholder="e.g. Store Manager"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 disabled:opacity-60 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Role Code (Unique)</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingRoleId || isSuperAdminRole || isReadOnlyModal}
                    placeholder="e.g. STORE_MANAGER"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className={`w-full rounded-lg px-3 py-2 border text-sm font-mono transition focus:outline-none focus:border-blue-500 disabled:opacity-50 ${
                      dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${dark ? 'text-slate-300' : 'text-slate-700'}`}>Role Description</label>
                <textarea
                  rows={2}
                  disabled={isSuperAdminRole || isReadOnlyModal}
                  placeholder="Describe permissions and responsibilities..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`w-full rounded-lg px-3 py-2 border text-sm transition focus:outline-none focus:border-blue-500 disabled:opacity-60 ${
                    dark ? 'bg-slate-900 text-white border-slate-800' : 'bg-slate-50 text-slate-900 border-slate-300'
                  }`}
                />
              </div>

              {/* Categorized Permission Matrix */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-blue-400 uppercase tracking-wider">
                    Permissions Matrix ({allowedMenus.length} / {permissions.length} Selected):
                  </label>
                  {!isSuperAdminRole && !isReadOnlyModal && (
                    <span className="text-2xs text-slate-400 font-mono">
                      Click to toggle permissions for this role
                    </span>
                  )}
                </div>

                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-2 rounded-lg border ${
                  dark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  {permissions.map((item) => {
                    const isChecked = allowedMenus.includes(item.key) || isSuperAdminRole;
                    const IconComp = PERMISSION_ICONS[item.key] || CheckCircle2;

                    return (
                      <div
                        key={item.id || item.key}
                        onClick={() => togglePermission(item.key)}
                        className={`p-2.5 rounded-lg border flex items-center justify-between text-xs transition ${
                          isSuperAdminRole || isReadOnlyModal
                            ? 'cursor-not-allowed opacity-90'
                            : isChecked
                            ? 'cursor-pointer bg-blue-600/15 border-blue-500/50 font-bold'
                            : dark
                            ? 'cursor-pointer bg-slate-900/60 border-slate-800/80 text-slate-400 hover:bg-slate-800'
                            : 'cursor-pointer bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        } ${
                          (isSuperAdminRole || isReadOnlyModal) && isChecked
                            ? dark
                              ? 'bg-blue-950/30 border-blue-900/40 text-blue-300'
                              : 'bg-blue-50 border-blue-200 text-blue-800'
                            : ''
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate pr-1">
                          <div className={`p-1 rounded shrink-0 ${
                            isSuperAdminRole
                              ? 'bg-amber-500/20 text-amber-400'
                              : isChecked
                              ? 'bg-blue-600/20 text-blue-400'
                              : 'bg-slate-800 text-slate-500'
                          }`}>
                            <IconComp className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <span className={`font-semibold block truncate text-xs ${
                              dark ? 'text-white' : 'text-slate-900'
                            }`}>{item.name}</span>
                          </div>
                        </div>

                        {isSuperAdminRole ? (
                          <div className="p-1 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                            <Lock className="w-3 h-3" />
                          </div>
                        ) : isChecked ? (
                          <div className="w-4 h-4 rounded bg-blue-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                        ) : (
                          <div className="w-4 h-4 rounded border border-slate-700 bg-slate-800 shrink-0"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={`flex justify-end space-x-2 pt-3 border-t ${
                dark ? 'border-slate-800' : 'border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
                >
                  {isSuperAdminRole || isReadOnlyModal ? 'Close' : 'Cancel'}
                </button>
                {!isSuperAdminRole && !isReadOnlyModal && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs shadow-sm shadow-blue-600/20 transition disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : editingRoleId ? 'Save Permissions' : 'Create Custom Role'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
