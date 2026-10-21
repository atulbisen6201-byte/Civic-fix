import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Mail, 
  Lock, 
  ArrowRight, 
  User as UserIcon, 
  Phone, 
  CheckCircle2, 
  KeyRound, 
  AlertCircle,
  Shield,
  HardHat,
  Users,
  Info
} from 'lucide-react';
import { useAuth, AUTHORIZED_MUNICIPAL_ACCOUNTS } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Card, CardContent } from '../common/Card';
import { Modal } from '../common/Modal';
import { Logo } from '../common/Logo';
import { UserRole } from '../../types';

interface AuthCardProps {
  initialMode?: 'signin' | 'signup';
}

export const AuthCard: React.FC<AuthCardProps> = ({ initialMode = 'signin' }) => {
  const { user, login, register, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('citizen');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [roleNotice, setRoleNotice] = useState('');

  // Password Reset Modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  // Sync mode if initialMode prop changes (e.g. user toggles /login vs /register via URL)
  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  // Auto-redirect if already logged in: Never show auth form to an authenticated user!
  useEffect(() => {
    if (user) {
      if (redirectParam && redirectParam.startsWith('/')) {
        navigate(redirectParam, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (user.role === 'staff') {
        navigate('/staff/dashboard', { replace: true });
      } else {
        navigate('/citizen/dashboard', { replace: true });
      }
    }
  }, [user, redirectParam, navigate]);

  const handleRoleSelect = (selectedRole: UserRole) => {
    if (mode === 'signup' && selectedRole !== 'citizen') {
      setRoleNotice(
        `Staff & Administrative accounts are issued exclusively by Municipal Headquarters. Public registration is only available for Citizens.`
      );
      setTimeout(() => setRoleNotice(''), 4500);
      return;
    }
    setRole(selectedRole);
    setError('');
    setRoleNotice('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRoleNotice('');

    if (mode === 'signin') {
      if (!email.trim() || !password) {
        setError('Please enter both email and password.');
        return;
      }
      setIsLoading(true);
      try {
        const loggedIn = await login(email, password, role);

        // Redirect based on the authenticated role
        if (redirectParam && redirectParam.startsWith('/')) {
          navigate(redirectParam, { replace: true });
        } else if (loggedIn.role === 'admin') {
          navigate('/admin/dashboard', { replace: true });
        } else if (loggedIn.role === 'staff') {
          navigate('/staff/dashboard', { replace: true });
        } else {
          navigate('/citizen/dashboard', { replace: true });
        }
      } catch (err: any) {
        setError(err?.message || 'Authentication failed. Please verify your credentials.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Sign Up mode (Strictly Citizen)
      if (!name.trim() || !email.trim() || !password) {
        setError('Please provide your full name, email, and password.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      setIsLoading(true);
      try {
        await register(name, email, password, phone);
        if (redirectParam && redirectParam.startsWith('/')) {
          navigate(redirectParam, { replace: true });
        } else {
          navigate('/citizen/dashboard', { replace: true });
        }
      } catch (err: any) {
        setError(err?.message || 'Registration failed. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) return;
    setIsResetting(true);
    try {
      await resetPassword(resetEmail);
      setResetSuccess(true);
      setTimeout(() => {
        setResetModalOpen(false);
        setResetSuccess(false);
        setResetEmail('');
      }, 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to send password recovery link.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full space-y-5">
        {/* Header with CivicFix Brand */}
        <div className="text-center space-y-1.5">
          <div className="flex justify-center mb-1">
            <Logo size="lg" showText={false} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy-900 tracking-tight">
            {mode === 'signin' ? 'Sign In to CivicFix' : 'Join CivicFix'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {mode === 'signin'
              ? 'Access your personalized smart city grievance portal'
              : 'Create a verified citizen account to report and track city issues'}
          </p>
        </div>


        {/* Auth Card Container */}
        <Card className="glass-panel rounded-3xl border-white/80 shadow-subtle">
          <CardContent className="p-6 space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Error Banner */}
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold leading-relaxed flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Informational Role Notice */}
              {roleNotice && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>{roleNotice}</span>
                </div>
              )}

              {/* Sign Up Fields: Full Name & Phone */}
              {mode === 'signup' && (
                <>
                  <Input
                    label="Full Name *"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    leftIcon={<UserIcon className="w-4 h-4" />}
                  />

                  <Input
                    label="Mobile Phone (for SMS updates)"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    leftIcon={<Phone className="w-4 h-4" />}
                  />
                </>
              )}

              {/* Email Address */}
              <Input
                label="Email Address *"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  role === 'admin'
                    ? 'elena.admin@civicfix.gov'
                    : role === 'staff'
                    ? 'vikram.field@civicfix.gov'
                    : 'aarav.sharma@example.com'
                }
                leftIcon={<Mail className="w-4 h-4" />}
              />

              {/* Password */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-semibold text-navy-800 tracking-tight">
                    Password *
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => setResetModalOpen(true)}
                      className="text-xs font-bold text-forest-800 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  leftIcon={<Lock className="w-4 h-4" />}
                />
              </div>

              {/* Role Selection (Citizen, Admin, Staff) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-semibold text-navy-800 tracking-tight">
                    {mode === 'signin' ? 'Sign In as Role' : 'Account Type'}
                  </label>
                  {mode === 'signup' && (
                    <span className="text-[11px] font-bold text-forest-800 bg-forest-50 px-2 py-0.5 rounded-full border border-forest-200">
                      Citizen Only
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(['citizen', 'admin', 'staff'] as UserRole[]).map((r) => {
                    const isSelected = role === r;
                    const isDisabledInSignup = mode === 'signup' && r !== 'citizen';

                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleRoleSelect(r)}
                        className={`py-2 px-1 rounded-xl border capitalize font-bold transition-all duration-150 flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'bg-forest-800 text-white border-forest-800 shadow-sm ring-2 ring-forest-700/40'
                            : isDisabledInSignup
                            ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        {r === 'admin' && <Shield className="w-3.5 h-3.5" />}
                        {r === 'staff' && <HardHat className="w-3.5 h-3.5" />}
                        {r === 'citizen' && <Users className="w-3.5 h-3.5" />}
                        <span>{r}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-slate-500 mt-1.5">
                  {role === 'citizen' && '• Access Citizen Dashboard, file grievances, track status, public map.'}
                  {role === 'admin' && '• Access Municipal Command, triage all complaints, dispatch staff, SLA controls.'}
                  {role === 'staff' && '• Access Field Operations, update assigned complaints, submit photo proof.'}
                </p>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                variant="primary"
                className="w-full justify-center shadow-subtle py-2.5 mt-2 font-bold"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {mode === 'signin' ? `Sign In as ${role.toUpperCase()}` : 'Create Citizen Account'}
              </Button>
            </form>

          </CardContent>
        </Card>

        {/* Footer Navigation Link */}
        <p className="text-center text-xs text-slate-500">
          {mode === 'signin' ? (
            <>
              Don’t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setRole('citizen');
                  setError('');
                  navigate('/register', { replace: true });
                }}
                className="font-bold text-forest-800 hover:underline"
              >
                Register as Citizen
              </button>
            </>
          ) : (
            <>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  navigate('/login', { replace: true });
                }}
                className="font-bold text-forest-800 hover:underline"
              >
                Sign in here
              </button>
            </>
          )}
        </p>
      </div>

      {/* Forgot Password Recovery Modal */}
      {resetModalOpen && (
        <Modal
          isOpen={resetModalOpen}
          onClose={() => setResetModalOpen(false)}
          title="Recover Password"
          description="Enter your registered email address to receive a secure password reset link."
          maxWidth="sm"
        >
          {resetSuccess ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium space-y-1 text-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
              <p className="font-bold">Password Reset Request Processed</p>
              <p className="text-slate-600">Please check your inbox for instructions to reset your password.</p>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-navy-900 mb-1">Registered Email Address</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-forest-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" type="button" onClick={() => setResetModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isResetting} leftIcon={<KeyRound className="w-3.5 h-3.5" />}>
                  Send Recovery Link
                </Button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
};

export default AuthCard;
