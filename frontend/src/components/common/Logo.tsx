import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  to?: string;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  to = '/',
  className = '',
}) => {
  const sizeMap = {
    sm: {
      container: 'w-8 h-8 rounded-xl',
      icon: 'w-4.5 h-4.5',
      text: 'text-lg',
      gap: 'gap-2',
    },
    md: {
      container: 'w-10 h-10 rounded-[14px]',
      icon: 'w-5.5 h-5.5',
      text: 'text-2xl',
      gap: 'gap-3',
    },
    lg: {
      container: 'w-12 h-12 rounded-2xl',
      icon: 'w-7 h-7',
      text: 'text-3xl',
      gap: 'gap-3.5',
    },
  };

  const currentSize = sizeMap[size];

  const content = (
    <div className={`inline-flex items-center ${currentSize.gap} group select-none ${className}`}>
      {/* Brand Icon Squircle */}
      <div
        className={`${currentSize.container} bg-[#14532d] flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105`}
        style={{ backgroundColor: '#136336' }}
      >
        <ShieldCheck className={`${currentSize.icon} text-[#4ade80] stroke-[2.2]`} />
      </div>

      {/* Brand Wordmark */}
      {showText && (
        <span className={`${currentSize.text} font-extrabold tracking-tight leading-none`}>
          <span className="text-[#0f172a]">Civic</span>
          <span className="text-[#15803d]">Fix</span>
        </span>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex items-center focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
};
