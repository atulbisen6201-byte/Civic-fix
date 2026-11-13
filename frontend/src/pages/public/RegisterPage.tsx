import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  ShieldCheck, 
  User, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  AlertCircle, 
  Loader2, 
  Sparkles,
  Phone,
  Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../../components/common/Logo';

export const RegisterPage: React.FC = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-redirect if already logged in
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please create a secure password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both password fields.');
      return;
    }
    if (!agreeTerms) {
      setError('Please accept the Terms of Service & Privacy Policy.');
      return;
    }

    setIsLoading(true);
    try {
      await register(name.trim(), email.trim(), password, phone.trim() || undefined);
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
  };

  return (
    <div className="min-h-[calc(100vh-5.5rem)] bg-transparent flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
        
        {/* Left Column: Branding, Tagline, Feature Highlights & City Illustration */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF9F6] border border-[#D8E3DE] shadow-[3px_3px_8px_#CBDAD3,-3px_-3px_8px_#FFFFFF] text-[#176B65] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#176B65] shrink-0" />
            <span>Smart City Grievance Redressal Network</span>
          </div>

          {/* Headline & Description */}
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#263746] tracking-tight leading-[1.18]">
              Empower Your Voice. <br />
              <span className="text-[#176B65]">Transform Your Ward.</span>
            </h1>
            <p className="text-sm sm:text-base text-[#718096] leading-relaxed max-w-lg">
              Join thousands of proactive citizens using CivicFix to report neighborhood defects, monitor municipal turnaround SLAs, and verify physical repairs.
            </p>
          </div>

          {/* Three Feature Highlights (Soft Neumorphic Mini-Cards) */}
          <div className="space-y-3 pt-2">
            
            {/* Feature 1 */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] flex items-start gap-3.5 transition-transform hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_2px_2px_4px_#D5E2DB,inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center shrink-0 text-[#176B65]">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[#263746]">
                  Instant GPS Geotagged Reporting
                </h2>
                <p className="text-xs text-[#718096] leading-relaxed">
                  Pinpoint road, drainage, or electricity faults with automatic municipal ward detection—zero paperwork required.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] flex items-start gap-3.5 transition-transform hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_2px_2px_4px_#D5E2DB,inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center shrink-0 text-[#176B65]">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[#263746]">
                  Transparent SLA Resolution Clock
                </h2>
                <p className="text-xs text-[#718096] leading-relaxed">
                  Watch complaints progress from triage to workforce dispatch with mandated turnaround deadlines.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] flex items-start gap-3.5 transition-transform hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-xl bg-[#EDF3F0] border border-[#D8E3DE] shadow-[inset_2px_2px_4px_#D5E2DB,inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center shrink-0 text-[#16856F]">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[#263746]">
                  Verified Photographic Proof
                </h2>
                <p className="text-xs text-[#718096] leading-relaxed">
                  No ticket is ever closed with excuses—field crews must upload verified photographic evidence of completed repairs.
                </p>
              </div>
            </div>

          </div>

          {/* Subtle City Skyline Illustration */}
          <div className="pt-2 hidden sm:block">
            <svg
              viewBox="0 0 520 80"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-16 text-[#A3BDB2]/60"
            >
              {/* Ground baseline */}
              <line x1="10" y1="75" x2="510" y2="75" stroke="#D8E3DE" strokeWidth="2" strokeDasharray="4 4" />
              
              {/* Buildings silhouette */}
              <rect x="30" y="35" width="30" height="40" rx="3" fill="#A3BDB2" fillOpacity="0.25" stroke="#D8E3DE" />
              <rect x="70" y="20" width="36" height="55" rx="3" fill="#A3BDB2" fillOpacity="0.35" stroke="#D8E3DE" />
              <rect x="116" y="42" width="28" height="33" rx="2" fill="#A3BDB2" fillOpacity="0.2" stroke="#D8E3DE" />
              
              {/* Municipal Hall with Dome */}
              <path d="M154 50 L174 30 L194 50 Z" fill="#176B65" fillOpacity="0.35" stroke="#176B65" strokeWidth="1.5" />
              <rect x="156" y="50" width="36" height="25" rx="2" fill="#FAF9F6" stroke="#D8E3DE" />
              <line x1="174" y1="20" x2="174" y2="30" stroke="#176B65" strokeWidth="2" />
              <circle cx="174" cy="18" r="2.5" fill="#176B65" />

              {/* Tower buildings */}
              <rect x="202" y="15" width="44" height="60" rx="4" fill="#A3BDB2" fillOpacity="0.3" stroke="#D8E3DE" />
              <line x1="224" y1="5" x2="224" y2="15" stroke="#176B65" strokeWidth="2" />
              
              <rect x="256" y="38" width="32" height="37" rx="3" fill="#A3BDB2" fillOpacity="0.25" stroke="#D8E3DE" />
              <rect x="298" y="25" width="40" height="50" rx="3" fill="#A3BDB2" fillOpacity="0.35" stroke="#D8E3DE" />

              {/* Solar / Eco Park & Trees */}
              <circle cx="355" cy="58" r="10" fill="#16856F" fillOpacity="0.3" stroke="#16856F" strokeWidth="1" />
              <line x1="355" y1="68" x2="355" y2="75" stroke="#16856F" strokeWidth="2" />
              <circle cx="375" cy="62" r="8" fill="#16856F" fillOpacity="0.3" stroke="#16856F" strokeWidth="1" />
              <line x1="375" y1="70" x2="375" y2="75" stroke="#16856F" strokeWidth="2" />

              {/* Modern City Center */}
              <rect x="395" y="18" width="46" height="57" rx="4" fill="#A3BDB2" fillOpacity="0.3" stroke="#D8E3DE" />
              <rect x="450" y="32" width="34" height="43" rx="3" fill="#A3BDB2" fillOpacity="0.25" stroke="#D8E3DE" />

              {/* Subtle connection dots / smart civic mesh */}
              <circle cx="88" cy="12" r="2" fill="#176B65" />
              <line x1="88" y1="12" x2="174" y2="18" stroke="#A3BDB2" strokeWidth="1" strokeDasharray="2 3" />
              <line x1="174" y1="18" x2="224" y2="5" stroke="#A3BDB2" strokeWidth="1" strokeDasharray="2 3" />
              <line x1="224" y1="5" x2="418" y2="12" stroke="#A3BDB2" strokeWidth="1" strokeDasharray="2 3" />
              <circle cx="418" cy="12" r="2" fill="#176B65" />
            </svg>
          </div>

        </div>

        {/* Right Column: Elevated Neumorphic Registration Card */}
        <div className="lg:col-span-6 w-full max-w-lg mx-auto">
          <div className="rounded-3xl bg-[#FAF9F6] border border-[#D8E3DE] shadow-[8px_8px_20px_#CBDAD3,-8px_-8px_20px_#FFFFFF] p-6 sm:p-9 space-y-6">
            
            {/* Card Header with CivicFix Brand */}
            <div className="text-center space-y-2">
              <div className="w-13 h-13 rounded-2xl bg-[#176B65] text-white flex items-center justify-center mx-auto shadow-[4px_4px_10px_#CBDAD3,-4px_-4px_10px_#FFFFFF] transition-transform hover:scale-105 duration-200" style={{ width: '3.25rem', height: '3.25rem' }}>
                <ShieldCheck className="w-7 h-7 text-[#A3BDB2]" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight">
                  Create Your Account
                </h2>
                <p className="text-xs sm:text-sm text-[#718096] font-medium mt-1">
                  Sign up as a Citizen
                </p>
              </div>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-[#DC5555] text-xs font-semibold leading-relaxed flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC5555]" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Full Name Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                  Full Name <span className="text-[#DC5555]">*</span>
                </label>
                <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#718096]">
                    <User className="w-4 h-4" />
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

              {/* Email Address Field */}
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
                    placeholder="aarav.sharma@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Optional Phone Number Toggle / Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                    Mobile Phone <span className="text-[11px] font-normal text-[#718096] lowercase">(optional for SMS updates)</span>
                  </label>
                  {!showPhone && (
                    <button
                      type="button"
                      onClick={() => setShowPhone(true)}
                      className="text-xs font-bold text-[#176B65] hover:underline"
                    >
                      + Add Phone
                    </button>
                  )}
                </div>
                {showPhone && (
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
                )}
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                  Password <span className="text-[#DC5555]">*</span>
                </label>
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
                <p className="text-[11px] text-[#718096]">Must be at least 6 characters.</p>
              </div>

              {/* Confirm Password Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#263746] uppercase tracking-wider">
                  Confirm Password <span className="text-[#DC5555]">*</span>
                </label>
                <div className="relative rounded-xl border border-[#D8E3DE] bg-[#EDF3F0] shadow-[inset_4px_4px_8px_#D5E2DB,inset_-4px_-4px_8px_#FFFFFF] focus-within:border-[#176B65] transition-all">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#718096]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-transparent text-sm text-[#263746] placeholder:text-[#718096]/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#718096] hover:text-[#263746] transition-colors"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Terms & Conditions Checkbox */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#718096] leading-relaxed">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D8E3DE] text-[#176B65] focus:ring-[#176B65] cursor-pointer"
                  />
                  <span>
                    I agree to the{' '}
                    <span className="font-bold text-[#176B65] underline hover:text-[#125650]">Terms of Service</span>
                    {' '}and{' '}
                    <span className="font-bold text-[#176B65] underline hover:text-[#125650]">Privacy Policy</span>
                    {' '}for smart city civic participation.
                  </span>
                </label>
              </div>

              {/* Primary CTA Button: Sign Up as Citizen */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-6 rounded-xl font-bold text-sm text-white bg-[#176B65] hover:bg-[#125650] shadow-[4px_4px_12px_#CBDAD3,-4px_-4px_12px_#FFFFFF] active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.25)] transition-all duration-200 flex items-center justify-center gap-2 mt-4 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Creating Citizen Account...</span>
                  </>
                ) : (
                  <>
                    <span>Sign Up as Citizen</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            {/* Existing Login Navigation Link */}
            <div className="pt-2 text-center text-xs text-[#718096] border-t border-[#D8E3DE]/60">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-bold text-[#176B65] hover:text-[#125650] hover:underline transition-colors"
              >
                Sign in here
              </Link>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default RegisterPage;
