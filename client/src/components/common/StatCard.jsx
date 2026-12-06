import React, { useEffect, useRef } from 'react';
import { animateCountUp } from '../../animations/gsapUtils';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const colorStyles = {
  blue: {
    bg: 'bg-blue-500/10 dark:bg-blue-500/15',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500/20'
  },
  purple: {
    bg: 'bg-purple-500/10 dark:bg-purple-500/15',
    text: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-500/20'
  },
  emerald: {
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/20'
  },
  rose: {
    bg: 'bg-rose-500/10 dark:bg-rose-500/15',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-500/20'
  },
  amber: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/15',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/20'
  }
};

const StatCard = ({
  title,
  value,
  rawNumber,
  prefix = '',
  suffix = '',
  trend,
  trendPositive = true,
  trendLabel = '',
  color = 'blue',
  icon: Icon
}) => {
  const numberRef = useRef(null);
  const selectedColor = colorStyles[color] || colorStyles.blue;

  useEffect(() => {
    if (typeof rawNumber === 'number' && numberRef.current) {
      animateCountUp(numberRef.current, rawNumber);
    }
  }, [rawNumber]);

  return (
    <div className="bg-white dark:bg-[#161A26] border border-[#E2E8F0] dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm transition-all duration-200 hover:border-gray-300 dark:hover:border-[#2A3247] hover:shadow-md flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3.5">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${selectedColor.bg} ${selectedColor.text}`}>
          {Icon && <Icon className="w-5.5 h-5.5" />}
        </div>
        {trend !== undefined && (
          <div className={`flex items-center text-xs font-bold px-2.5 py-1 rounded-full ${
            trendPositive
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
              : 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
          }`}>
            {trendPositive ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
            <span>{trend}%</span>
          </div>
        )}
      </div>

      <div>
        <div className="text-xs md:text-[13px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
          {title}
        </div>

        <div className="text-2xl md:text-[28px] font-extrabold tracking-tight text-gray-900 dark:text-white mb-2 leading-none">
          {prefix}
          {rawNumber !== undefined ? (
            <span ref={numberRef}>{rawNumber.toLocaleString('en-IN')}</span>
          ) : (
            value
          )}
          {suffix}
        </div>

        {trendLabel && (
          <div className="text-xs text-gray-400 dark:text-gray-500 font-medium">
            {trendLabel}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
