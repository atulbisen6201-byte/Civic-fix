import React from 'react';
import { cn, getPriorityColor, getStatusColor } from '../../lib/utils';
import { ComplaintCategory, ComplaintPriority, ComplaintStatus } from '../../types';
import { 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Construction, 
  Droplets, 
  Leaf, 
  Lightbulb, 
  ShieldAlert, 
  Trash2, 
  Trees, 
  Waves, 
  XCircle 
} from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'info' | 'danger' | 'outline';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-slate-100 text-slate-800 border-slate-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    info: 'bg-blue-50 text-blue-800 border-blue-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
    outline: 'bg-transparent text-navy-800 border-slate-300',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 rounded-full font-medium',
    md: 'text-xs px-2.5 py-1 rounded-full font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border leading-none transition-colors select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: ComplaintStatus; className?: string }> = ({
  status,
  className,
}) => {
  const config = getStatusColor(status);

  const getStatusIcon = () => {
    switch (status) {
      case 'reported':
        return <AlertCircle className="w-3.5 h-3.5 text-slate-600" />;
      case 'under_review':
      case 'pending':
        return <Clock className="w-3.5 h-3.5 text-amber-600" />;
      case 'assigned':
        return <Clock className="w-3.5 h-3.5 text-indigo-600" />;
      case 'in_progress':
        return <Clock className="w-3.5 h-3.5 text-blue-600 animate-pulse" />;
      case 'resolved':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />;
      case 'reopened':
        return <AlertCircle className="w-3.5 h-3.5 text-orange-600 animate-bounce" />;
      case 'rejected':
        return <XCircle className="w-3.5 h-3.5 text-rose-600" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border leading-none',
        config.badge,
        className
      )}
    >
      {getStatusIcon()}
      <span>{config.label}</span>
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: ComplaintPriority; className?: string }> = ({
  priority,
  className,
}) => {
  const config = getPriorityColor(priority);
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border uppercase tracking-wider leading-none',
        config.badge,
        className
      )}
    >
      {config.label}
    </span>
  );
};

export const CategoryBadge: React.FC<{ category: ComplaintCategory; className?: string }> = ({
  category,
  className,
}) => {
  const getIcon = () => {
    const iconClass = "w-3.5 h-3.5 text-forest-700 shrink-0";
    switch (category) {
      case 'Roads and Footpaths':
        return <Construction className={iconClass} />;
      case 'Garbage and Cleanliness':
        return <Trash2 className={iconClass} />;
      case 'Water Supply':
        return <Droplets className={iconClass} />;
      case 'Drainage and Sewage':
        return <Waves className={iconClass} />;
      case 'Streetlights and Public Electricity':
        return <Lightbulb className={iconClass} />;
      case 'Parks and Public Facilities':
        return <Trees className={iconClass} />;
      case 'Traffic and Public Safety':
        return <ShieldAlert className={iconClass} />;
      case 'Environment and Fallen Trees':
        return <Leaf className={iconClass} />;
      default:
        return <AlertCircle className={iconClass} />;
    }
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-forest-50/80 text-forest-900 border border-forest-200/60 leading-none',
        className
      )}
    >
      {getIcon()}
      <span className="truncate">{category}</span>
    </span>
  );
};
