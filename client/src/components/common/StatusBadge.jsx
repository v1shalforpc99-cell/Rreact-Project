import React from 'react';

const badgeMap = {
  active: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  inactive: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20',
  paid: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  partial: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  due: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  overdue: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  present: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  absent: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  leave: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  'on track': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  good: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
};

const StatusBadge = ({ status, className = '' }) => {
  if (!status) return null;
  const key = status.toString().toLowerCase();
  const styling = badgeMap[key] || 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styling} ${className}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
