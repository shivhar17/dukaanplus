import React from 'react';
import { Store } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ size = 'md' }) => {
  const iconBox =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl';
  const iconSize = size === 'sm' ? 18 : size === 'lg' ? 24 : 20;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center text-white shadow-sm`}
      >
        <Store size={iconSize} />
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`${textSize} font-bold tracking-tight text-slate-900 font-heading`}>
          Dukaan<span className="text-blue-600">Plus</span>
        </span>
      </div>
    </div>
  );
};
