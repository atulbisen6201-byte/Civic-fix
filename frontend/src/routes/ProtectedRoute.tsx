import React from 'react';
import { Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { ShieldAlert, ArrowLeft, Home, LogOut } from 'lucide-react';
import { Button } from '../components/common/Button';
import { LoadingSpinner } from '../components/feedback/LoadingSpinner';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { user, role, isAuthenticated, isLoading, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingSpinner fullPage message="Verifying municipal credentials and security clearances..." />;
  }

  // Not logged in -> redirect to login with intended location preserved
  if (!isAuthenticated || !user) {
    const returnPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${returnPath}`} replace />;
  }

  // Role unauthorized -> Strict 403 Access Denial Screen
  if (!allowedRoles.includes(role)) {
    const getMyDashboardPath = () => {
      switch (role) {
        case 'admin':
          return '/admin/dashboard';
        case 'staff':
          return '/staff/dashboard';
        case 'citizen':
        default:
          return '/citizen/dashboard';
      }
    };

    return (
      <div className="min-h-screen bg-surface-soft flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 shadow-card p-6 sm:p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 bg-rose-100/70 border border-rose-200 px-3 py-1 rounded-full">
              403 • Unauthorized Role
            </span>
            <h2 className="text-xl font-extrabold text-navy-900 tracking-tight pt-1">
              Restricted Portal Access
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              You are currently authenticated as{' '}
              <strong className="text-navy-900 font-bold">{user.name}</strong> (
              <span className="text-forest-800 font-bold capitalize">{role}</span>).
              This section strictly requires{' '}
              <strong className="text-rose-700 uppercase font-bold">
                {allowedRoles.join(' or ')}
              </strong>{' '}
              credentials.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-left text-xs text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-amber-800">
              Security Protocol Notice
            </p>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              CivicFix enforces strict Role-Based Access Control (RBAC). Your account does not hold privileges for this administrative domain.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2.5 text-xs">
            <Link to={getMyDashboardPath()} className="w-full">
              <Button
                variant="primary"
                size="md"
                className="w-full justify-center shadow-sm"
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                Go to My {role.toUpperCase()} Dashboard
              </Button>
            </Link>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => logout()}
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500" />
                Sign Out
              </button>

              <Link to="/" className="w-full">
                <button
                  type="button"
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Home className="w-3.5 h-3.5 text-slate-500" />
                  Return Home
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};

export default ProtectedRoute;
