import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.js';
import { useAuth } from '../context/AuthContext.js';

export const TeamTabs: React.FC = () => {
  const { theme } = useTheme();
  const { hasMenuAccess } = useAuth();
  const dark = theme === 'dark';

  const tabs = [
    { to: '/users', key: 'users', label: 'Members' },
    { to: '/roles', key: 'roles', label: 'Roles' },
    { to: '/hierarchy', key: 'users', label: 'Hierarchy' },
  ].filter((t) => hasMenuAccess(t.key));

  return (
    <div
      className={`inline-flex items-center gap-6 px-6 py-3 rounded-2xl border ${
        dark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80 shadow-sm'
      }`}
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `text-sm font-semibold pb-1 border-b-2 transition ${
              isActive
                ? 'text-[#1677FF] border-[#1677FF]'
                : dark
                ? 'text-slate-400 border-transparent hover:text-white'
                : 'text-slate-500 border-transparent hover:text-slate-900'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  );
};
