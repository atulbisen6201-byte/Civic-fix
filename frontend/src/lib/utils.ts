import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ComplaintCategory, ComplaintPriority, ComplaintStatus } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return dateString;
  }
}

export function getStatusColor(status: ComplaintStatus): {
  badge: string;
  dot: string;
  label: string;
} {
  switch (status) {
    case 'reported':
      return {
        badge: 'bg-slate-100 text-slate-800 border-slate-300',
        dot: 'bg-slate-500',
        label: 'Reported',
      };
    case 'under_review':
    case 'pending':
      return {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        dot: 'bg-amber-500',
        label: 'Under Review',
      };
    case 'assigned':
      return {
        badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        dot: 'bg-indigo-600',
        label: 'Assigned',
      };
    case 'in_progress':
      return {
        badge: 'bg-blue-50 text-blue-800 border-blue-200',
        dot: 'bg-blue-600',
        label: 'In Progress',
      };
    case 'resolved':
      return {
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        dot: 'bg-emerald-600',
        label: 'Resolved',
      };
    case 'reopened':
      return {
        badge: 'bg-orange-50 text-orange-900 border-orange-300 font-bold',
        dot: 'bg-orange-600',
        label: 'Reopened',
      };
    case 'rejected':
      return {
        badge: 'bg-rose-50 text-rose-800 border-rose-200',
        dot: 'bg-rose-600',
        label: 'Rejected',
      };
    default:
      return {
        badge: 'bg-slate-50 text-slate-700 border-slate-200',
        dot: 'bg-slate-400',
        label: status,
      };
  }
}

export function getPriorityColor(priority: ComplaintPriority): {
  badge: string;
  label: string;
} {
  switch (priority) {
    case 'urgent':
      return { badge: 'bg-rose-100 text-rose-900 border-rose-300 font-semibold', label: 'Urgent' };
    case 'high':
      return { badge: 'bg-amber-100 text-amber-900 border-amber-300 font-medium', label: 'High' };
    case 'medium':
      return { badge: 'bg-blue-100 text-blue-900 border-blue-200', label: 'Medium' };
    case 'low':
      return { badge: 'bg-slate-100 text-slate-800 border-slate-200', label: 'Low' };
    default:
      return { badge: 'bg-slate-100 text-slate-800 border-slate-200', label: priority };
  }
}

export function getCategoryIconName(category: ComplaintCategory): string {
  switch (category) {
    case 'Roads and Footpaths':
      return 'Construction';
    case 'Garbage and Cleanliness':
      return 'Trash2';
    case 'Water Supply':
      return 'Droplets';
    case 'Drainage and Sewage':
      return 'Waves';
    case 'Streetlights and Public Electricity':
      return 'Lightbulb';
    case 'Parks and Public Facilities':
      return 'Trees';
    case 'Traffic and Public Safety':
      return 'ShieldAlert';
    case 'Environment and Fallen Trees':
      return 'Leaf';
    case 'Other Civic Issues':
    default:
      return 'AlertCircle';
  }
}
