import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { ShieldAlert } from 'lucide-react';

interface PrivateRouteProps {
  children: React.ReactNode;
  menuKey?: string;
}

export const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, menuKey }) => {
  const { user, token, loading, hasMenuAccess } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (menuKey && !hasMenuAccess(menuKey)) {
    return (
      <div className="p-8 md:p-12 text-center space-y-4 max-w-md mx-auto my-12 font-sans">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold">Access Denied</h2>
        <p className="text-xs text-slate-400">
          Your current user role (<span className="text-cyan-500 font-mono font-bold">{user.roleName || user.role}</span>) does not have rights to view the{' '}
          <span className="font-semibold text-slate-800 dark:text-white uppercase">{menuKey}</span> menu.
        </p>
        <p className="text-[11px] text-slate-500">Contact System Administrator to update your menu permissions.</p>
      </div>
    );
  }

  return <>{children}</>;
};

export default PrivateRoute;
