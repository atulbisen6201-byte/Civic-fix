import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, selectedRole: UserRole) => Promise<User>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<User>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'civicfix_active_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.id && parsed.email && parsed.role) {
          return parsed;
        }
      }
      return null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Authoritative profile lookup from Supabase public.profiles table
  const fetchSupabaseProfile = useCallback(async (userId: string, email: string): Promise<User | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) {
        return null;
      }

      return {
        id: data.id,
        email: data.email || email,
        name: data.name,
        role: data.role as UserRole,
        department: data.department || undefined,
        phone: data.phone || undefined,
        avatar_url: data.avatar_url || undefined,
        status: data.status || 'active',
        created_at: data.created_at,
      };
    } catch (err: any) {
      console.warn('[CivicFix Auth] Error reading from profiles table:', err?.message);
      return null;
    }
  }, []);

  // Initialize and verify genuine session on boot / refresh
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        if (!isSupabaseConfigured) {
          if (isMounted) {
            setUser(null);
            localStorage.removeItem(AUTH_STORAGE_KEY);
            setIsLoading(false);
          }
          return;
        }

        const { data: { session }, error } = await supabase.auth.getSession();
        if (error || !session?.user) {
          if (isMounted) {
            setUser(null);
            localStorage.removeItem(AUTH_STORAGE_KEY);
            setIsLoading(false);
          }
          return;
        }

        if (session.user && isMounted) {
          const dbProfile = await fetchSupabaseProfile(session.user.id, session.user.email || '');

          if (dbProfile) {
            if (dbProfile.status === 'suspended') {
              console.warn('[CivicFix Auth] Account suspended. Terminating session.');
              await supabase.auth.signOut();
              setUser(null);
              localStorage.removeItem(AUTH_STORAGE_KEY);
            } else {
              setUser(dbProfile);
              localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(dbProfile));
            }
          } else {
            // User authenticated in auth.users but profile row pending (strictly citizen)
            const fallbackCitizen: User = {
              id: session.user.id,
              email: session.user.email || '',
              name: (session.user.user_metadata?.name as string) || session.user.email?.split('@')[0] || 'Citizen',
              role: 'citizen',
              phone: session.user.user_metadata?.phone,
              status: 'active',
              created_at: session.user.created_at || new Date().toISOString(),
            };
            setUser(fallbackCitizen);
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(fallbackCitizen));
          }
        }
      } catch (err) {
        console.warn('[CivicFix Auth] Session initialization error:', err);
        if (isMounted) {
          setUser(null);
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!isMounted) return;

        if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
          const dbProfile = await fetchSupabaseProfile(session.user.id, session.user.email || '');
          if (dbProfile) {
            if (dbProfile.status === 'suspended') {
              await supabase.auth.signOut();
              setUser(null);
              localStorage.removeItem(AUTH_STORAGE_KEY);
            } else {
              setUser(dbProfile);
              localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(dbProfile));
            }
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      });

      return () => {
        isMounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      isMounted = false;
    };
  }, [fetchSupabaseProfile]);

  /**
   * Genuine Supabase Auth Login with strict database-backed role validation.
   * Eliminates all hardcoded credentials and demo password bypasses.
   */
  const login = async (email: string, password: string, selectedRole: UserRole): Promise<User> => {
    setIsLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    if (!selectedRole || !['citizen', 'admin', 'staff'].includes(selectedRole)) {
      setIsLoading(false);
      throw new Error('Please select a valid portal role (Citizen, Admin, or Staff).');
    }

    if (!isSupabaseConfigured) {
      setIsLoading(false);
      throw new Error(
        'Authentication service is not configured. Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your environment file.'
      );
    }

    try {
      // 1. Authenticate against Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid email or password. Please verify your credentials.');
      }

      // 2. Fetch authoritative profile from database
      const profile = await fetchSupabaseProfile(data.user.id, data.user.email || normalizedEmail);

      // 3. Status verification
      if (profile && profile.status === 'suspended') {
        await supabase.auth.signOut();
        throw new Error('This account has been suspended by municipal administration. Please contact support.');
      }

      // 4. Determine authoritative role strictly from database profile
      // Never allow an unprofiled user to assume admin or staff privileges!
      const authoritativeRole: UserRole = profile?.role || 'citizen';

      // 5. Strict Role Validation
      if (authoritativeRole !== selectedRole) {
        // Immediately terminate the Supabase session to prevent lingering unauthorized access
        await supabase.auth.signOut();
        const actualUpper = authoritativeRole.toUpperCase();
        const selectedUpper = selectedRole.toUpperCase();
        throw new Error(
          `Access Denied: This account is registered with the role "${actualUpper}", but you selected "${selectedUpper}". Please select the "${authoritativeRole}" role button to sign in.`
        );
      }

      const verifiedUser: User = profile || {
        id: data.user.id,
        email: data.user.email || normalizedEmail,
        name: (data.user.user_metadata?.name as string) || normalizedEmail.split('@')[0],
        role: authoritativeRole,
        phone: data.user.user_metadata?.phone,
        status: 'active',
        created_at: data.user.created_at || new Date().toISOString(),
      };

      setUser(verifiedUser);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(verifiedUser));
      return verifiedUser;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Citizen Registration:
   * Public registration can create Citizen accounts ONLY.
   * Administrative & Staff accounts must be provisioned through trusted administrative processes.
   */
  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string
  ): Promise<User> => {
    setIsLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    if (!isSupabaseConfigured) {
      setIsLoading(false);
      throw new Error(
        'Registration is unavailable: Supabase credentials are not configured.'
      );
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            name: name.trim(),
            phone: phone?.trim(),
          },
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.user) {
        throw new Error('Registration failed. Please try again.');
      }

      // If Supabase project has email confirmation enabled
      if (!data.session) {
        throw new Error(
          'Registration successful! A confirmation email has been sent. Please confirm your email address before signing in.'
        );
      }

      // If session established immediately (auto-confirm enabled)
      const initialProfile = await fetchSupabaseProfile(data.user.id, normalizedEmail);
      const registeredUser: User = initialProfile || {
        id: data.user.id,
        name: name.trim(),
        email: normalizedEmail,
        phone: phone?.trim(),
        role: 'citizen',
        status: 'active',
        created_at: new Date().toISOString(),
      };

      setUser(registeredUser);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(registeredUser));
      return registeredUser;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Genuine Sign Out:
   * Terminates Supabase session, purges session storage, and resets state.
   */
  const logout = async () => {
    setIsLoading(true);
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('[CivicFix Auth] Sign out error:', err);
    } finally {
      setUser(null);
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!isSupabaseConfigured) {
      throw new Error('Password reset is unavailable: Supabase credentials are not configured.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Password update is unavailable: Supabase credentials are not configured.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const role: UserRole = user ? user.role : 'guest';
  const isAuthenticated = user !== null;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
        resetPassword,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
