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

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized: Invalid Supabase token'
        });
      }
      req.user = user;
      return next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Authentication failed'
      });
    }
  }

  // Demo fallback mode for local testing
  req.user = {
    id: 'demo-user-1',
    email: 'citizen@civicfix.org',
    role: req.headers['x-demo-role'] || 'citizen'
  };
  return next();
};

export const requireRole = (roles = []) => {
  return (req, res, next) => {
    const userRole = req.user?.role || req.headers['x-demo-role'] || 'citizen';
    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Requires one of [${roles.join(', ')}] role`
      });
    }
    next();
  };
};
