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
  Info,
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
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
  const [showPassword, setShowPassword] = useState(false);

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
    <div className="min-h-[calc(100vh-5.5rem)] bg-transparent flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="max-w-md w-full space-y-6">
        
        {/* Header with CivicFix Brand */}
        <div className="text-center space-y-2">
          <div 
            className="w-13 h-13 rounded-2xl bg-[#176B65] text-white flex items-center justify-center mx-auto shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] transition-transform hover:scale-105 duration-200" 
            style={{ width: '3.25rem', height: '3.25rem' }}
          >
            <ShieldCheck className="w-7 h-7 text-[#A3BDB2]" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight">
              {mode === 'signin' ? 'Sign In to CivicFix' : 'Join CivicFix'}
            </h1>
            <p className="text-xs sm:text-sm text-[#718096] font-medium mt-1">
              {mode === 'signin'
                ? 'Access your personalized smart city grievance portal'
                : 'Create a verified citizen account to report and track city issues'}
            </p>
          </div>
        </div>

        {/* Elevated Soft Neumorphic Auth Card */}
        <div className="rounded-3xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF] p-6 sm:p-8 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Error Banner */}
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-[#DC5555] text-xs font-semibold leading-relaxed flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC5555]" />
                <span>{error}</span>
              </div>
            )}

            {/* Informational Role Notice */}
            {roleNotice && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[#D99026] text-xs font-medium leading-relaxed flex items-start gap-2.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#D99026]" />
                <span>{roleNotice}</span>
              </div>
            )}

            {/* Sign Up Mode Fields (Full Name & Phone) if fallback needed */}
            {mode === 'signup' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                    Full Name <span className="text-[#DC5555]">*</span>
                  </label>
                  <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#718096]">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                    Mobile Phone <span className="text-[11px] font-normal text-[#718096] lowercase">(for SMS updates)</span>
                  </label>
                  <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#718096]">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                Email Address <span className="text-[#DC5555]">*</span>
              </label>
              <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#718096]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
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
                  className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                  Password <span className="text-[#DC5555]">*</span>
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => setResetModalOpen(true)}
                    className="text-xs font-bold text-[#176B65] hover:text-[#125650] hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#718096]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-transparent text-sm text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#718096] hover:text-[#263746] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Role Selection (Citizen, Admin, Staff) */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                  {mode === 'signin' ? 'Sign In as Role' : 'Account Type'}
                </label>
                {mode === 'signup' && (
                  <span className="text-[11px] font-bold text-[#176B65] bg-[#EDF3F0] px-2.5 py-0.5 rounded-full border border-[#D8E3DE]">
                    Citizen Only
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                {(['citizen', 'admin', 'staff'] as UserRole[]).map((r) => {
                  const isSelected = role === r;
                  const isDisabledInSignup = mode === 'signup' && r !== 'citizen';

                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleSelect(r)}
                      className={`py-2.5 px-2 rounded-xl border capitalize font-bold transition-all duration-150 flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#176B65] text-white border-[#176B65] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF]'
                          : isDisabledInSignup
                          ? 'bg-[#EDF3F0] text-[#718096]/40 border-[#D8E3DE] cursor-not-allowed opacity-60'
                          : 'bg-[#FAF9F6] text-[#263746] border-[#D8E3DE] shadow-[2px_2px_6px_#CBDAD3,-2px_-2px_6px_#FFFFFF] hover:bg-[#EDF3F0] hover:text-[#176B65] hover:border-[#A3BDB2]'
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
              <p className="text-[11px] text-[#718096] mt-2 leading-relaxed">
                {role === 'citizen' && '• Access Citizen Dashboard, file grievances, track status, public map.'}
                {role === 'admin' && '• Access Municipal Command, triage all complaints, dispatch staff, SLA controls.'}
                {role === 'staff' && '• Access Field Operations, update assigned complaints, submit photo proof.'}
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-6 rounded-xl font-bold text-sm text-white bg-[#176B65] hover:bg-[#125650] shadow-[4px_4px_12px_#CBDAD3,-4px_-4px_12px_#FFFFFF] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.25)] transition-all duration-200 flex items-center justify-center gap-2 mt-3 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'signin' ? `Sign In as ${role.toUpperCase()}` : 'Create Citizen Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Navigation Link */}
        <p className="text-center text-xs text-[#718096]">
          {mode === 'signin' ? (
            <>
              Don’t have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  navigate('/register');
                }}
                className="font-bold text-[#176B65] hover:text-[#125650] hover:underline"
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
                className="font-bold text-[#176B65] hover:text-[#125650] hover:underline"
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
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#16856F] text-xs font-medium space-y-1 text-center">
              <CheckCircle2 className="w-6 h-6 text-[#16856F] mx-auto mb-1" />
              <p className="font-bold">Password Reset Request Processed</p>
              <p className="text-[#718096]">Please check your inbox for instructions to reset your password.</p>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#263746] mb-1.5 uppercase tracking-wider text-[11px]">
                  Registered Email Address
                </label>
                <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF]">
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="your.email@example.com"
                    className="w-full px-3.5 py-2.5 bg-transparent text-xs text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#D8E3DE]">
                <button
                  type="button"
                  onClick={() => setResetModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#D8E3DE] text-[#263746] font-bold shadow-[2px_2px_5px_#CBDAD3,-2px_-2px_5px_#FFFFFF] hover:bg-[#EDF3F0] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="px-4 py-2 rounded-xl bg-[#176B65] hover:bg-[#125650] text-white font-bold shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] flex items-center gap-1.5 transition-all"
                >
                  {isResetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                  <span>Send Recovery Link</span>
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
};

export default AuthCard;
