import React from 'react';
import { useTheme } from '../context/ThemeContext.js';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  icon: Icon,
  iconColor = 'text-blue-400',
  badge,
  action,
}) => {
  const { theme } = useTheme();
  const dark = theme === 'dark';

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b transition-colors duration-150 ${
      dark ? 'border-slate-800/80' : 'border-slate-200/90'
    }`}>
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-200 ${
              dark
                ? 'bg-gradient-to-br from-slate-900 to-slate-950 border-slate-800 text-blue-400 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_4px_12px_-2px_rgba(37,99,235,0.12)]'
                : 'bg-white border-slate-200 text-blue-600 shadow-xs'
            }`}
          >
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1
              className={`text-base sm:text-lg font-bold tracking-tight truncate ${
                dark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {title}
            </h1>
            {badge && <div className="shrink-0">{badge}</div>}
          </div>
          {subtitle && (
            <p className={`text-xs truncate ${dark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
};
