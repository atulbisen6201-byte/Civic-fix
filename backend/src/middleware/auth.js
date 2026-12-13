import { supabase, isSupabaseConfigured } from '../config/supabase.js';

export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Missing or invalid Authorization header'
    });
  }

  const token = authHeader.split(' ')[1];

  // Demo Token Handling (Strictly restricted to non-production/development environments)
  const isProduction = process.env.NODE_ENV === 'production';
  const DEMO_PERSONAS = {
    'demo-admin-token': {
      id: 'admin-01',
      email: 'elena.admin@civicfix.gov',
      name: 'Elena Rostova',
      role: 'admin',
      department: 'Central Municipal Operations',
      status: 'active'
    },
    'demo-staff-token': {
      id: 'staff-01',
      email: 'vikram.field@civicfix.gov',
      name: 'Vikram Patel',
      role: 'staff',
      department: 'Public Works Department (PWD)',
      status: 'active'
    },
    'demo-staff-sec-token': {
      id: 'staff-02',
      email: 'anil.water@civicfix.gov',
      name: 'Anil Kumar',
      role: 'staff',
      department: 'Water Supply & Sewerage Board',
      status: 'active'
    },
    'demo-staff-b-token': {
      id: 'staff-02',
      email: 'anil.water@civicfix.gov',
      name: 'Anil Kumar',
      role: 'staff',
      department: 'Water Supply & Sewerage Board',
      status: 'active'
    },
    'demo-citizen-token': {
      id: 'citizen-01',
      email: 'aarav.sharma@example.com',
      name: 'Aarav Sharma',
      role: 'citizen',
      department: null,
      status: 'active'
    }
  };

  if (token in DEMO_PERSONAS) {
    if (isProduction) {
      // INVARIANT: Production must NEVER allow demo-token authentication under any circumstance!
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Demo tokens are strictly prohibited in production environments.'
      });
    }

    req.user = { ...DEMO_PERSONAS[token] };
    return next();
  }

  if (!isSupabaseConfigured || !supabase) {
    return res.status(503).json({
      success: false,
      message: 'Authentication service unavailable: Supabase credentials are not configured on backend'
    });
  }

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Invalid or expired token'
      });
    }

    // Authoritative role lookup from public.profiles table
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, name, email, role, department, status')
      .eq('id', user.id)
      .single();

    if (profile && profile.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Account has been suspended by municipal administration'
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: profile?.name || user.user_metadata?.name || user.email?.split('@')[0] || 'User',
      role: profile?.role || 'citizen',
      department: profile?.department || null,
      status: profile?.status || 'active',
      profile: profile || null
    };

    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Authentication failed',
      error: err.message
    });
  }
};

export const requireRole = (roles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Authentication required before checking permissions'
      });
    }

    const userRole = req.user.role;
    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Requires one of [${roles.join(', ')}] role. Current role: ${userRole}`
      });
    }
    next();
  };
};

export const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];
  const isProduction = process.env.NODE_ENV === 'production';

  const DEMO_PERSONAS = {
    'demo-admin-token': {
      id: 'admin-01',
      email: 'elena.admin@civicfix.gov',
      name: 'Elena Rostova',
      role: 'admin',
      department: 'Central Municipal Operations',
      status: 'active'
    },
    'demo-staff-token': {
      id: 'staff-01',
      email: 'vikram.field@civicfix.gov',
      name: 'Vikram Patel',
      role: 'staff',
      department: 'Public Works Department (PWD)',
      status: 'active'
    },
    'demo-staff-sec-token': {
      id: 'staff-02',
      email: 'anil.water@civicfix.gov',
      name: 'Anil Kumar',
      role: 'staff',
      department: 'Water Supply & Sewerage Board',
      status: 'active'
    },
    'demo-staff-b-token': {
      id: 'staff-02',
      email: 'anil.water@civicfix.gov',
      name: 'Anil Kumar',
      role: 'staff',
      department: 'Water Supply & Sewerage Board',
      status: 'active'
    },
    'demo-citizen-token': {
      id: 'citizen-01',
      email: 'aarav.sharma@example.com',
      name: 'Aarav Sharma',
      role: 'citizen',
      department: null,
      status: 'active'
    }
  };

  if (token in DEMO_PERSONAS) {
    if (isProduction) {
      req.user = null;
      return next();
    }
    if (!isSupabaseConfigured || !supabase) {
      req.user = { ...DEMO_PERSONAS[token] };
      return next();
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    req.user = null;
    return next();
  }

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      req.user = null;
      return next();
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, name, email, role, department, status')
      .eq('id', user.id)
      .single();

    req.user = {
      id: user.id,
      email: user.email,
      name: profile?.name || user.user_metadata?.name || 'User',
      role: profile?.role || 'citizen',
      department: profile?.department || null,
      status: profile?.status || 'active'
    };
    return next();
  } catch (err) {
    req.user = null;
    return next();
  }
};

