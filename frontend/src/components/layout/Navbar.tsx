import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Menu, 
  X, 
  LogOut,
  LayoutDashboard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { Logo } from '../common/Logo';

export const Navbar: React.FC = () => {
  const { user, role, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isProgrammaticScrollRef = useRef(false);

  const navLinks = [
    { label: 'Home', path: '/#home', isAnchor: true },
    { label: 'Public Feed', path: '/explore', isAnchor: false },
    { label: 'City Map', path: '/map', isAnchor: false },
    { label: 'How It Works', path: '/#how-it-works', isAnchor: true },
    { label: 'Categories', path: '/#categories', isAnchor: true },
    { label: 'About', path: '/#about', isAnchor: true },
  ];

  const getInitialActive = () => {
    if (location.pathname === '/explore' || location.pathname === '/feed') return 'Public Feed';
    if (location.pathname === '/map') return 'City Map';
    if (location.pathname === '/') {
      if (location.hash === '#about') return 'About';
      if (location.hash === '#categories') return 'Categories';
      if (location.hash === '#how-it-works') return 'How It Works';
      return 'Home';
    }
    return '';
  };

  const [activeNav, setActiveNav] = useState<string>(getInitialActive);

  // Sync active nav item with route and hash
  useEffect(() => {
    if (location.pathname === '/explore' || location.pathname === '/feed') {
      setActiveNav('Public Feed');
    } else if (location.pathname === '/map') {
      setActiveNav('City Map');
    } else if (location.pathname === '/') {
      if (location.hash === '#about') setActiveNav('About');
      else if (location.hash === '#categories') setActiveNav('Categories');
      else if (location.hash === '#how-it-works') setActiveNav('How It Works');
      else if (location.hash === '#home' || !location.hash) setActiveNav('Home');
    } else {
      setActiveNav('');
    }
  }, [location.pathname, location.hash]);

  const isLoginPage = location.pathname === '/login';
  const isRegisterPage = location.pathname === '/register';

  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  // Auto-hide navbar on scroll down, show on scroll up, plus scroll spy for landing page
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Keep navbar visible if menu open or programmatically scrolling
      if (mobileMenuOpen || isProgrammaticScrollRef.current) {
        setIsVisible(true);
        return;
      }

      if (currentScrollY <= 20) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 50) {
        // Scrolling down -> hide navbar
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY) {
        // Scrolling up -> show navbar
        setIsVisible(true);
      }
      setLastScrollY(currentScrollY);

      // Section highlight scroll spy on home page
      if (location.pathname === '/') {
        if (currentScrollY < 250) {
          setActiveNav('Home');
          return;
        }

        const sections = [
          { id: 'about', label: 'About Us' },
          { id: 'how-it-works', label: 'How It Works' },
          { id: 'categories', label: 'Categories' },
          { id: 'explore', label: 'Explore' },
        ];

        for (const section of sections) {
          const el = document.getElementById(section.id);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= 200 && rect.bottom >= 80) {
              setActiveNav(section.label);
              return;
            }
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY, location.pathname, mobileMenuOpen]);

  const scrollToAnchor = (anchorId: string) => {
    isProgrammaticScrollRef.current = true;
    setIsVisible(true);
    if (anchorId === 'home') {
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
      window.history.replaceState(null, '', '/');
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 800);
      return;
    }
    const elem = document.getElementById(anchorId);
    if (elem) {
      const navbarOffset = 90;
      const elementPosition = elem.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navbarOffset;
      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth',
      });
      window.history.replaceState(null, '', `/#${anchorId}`);
    }
    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 800);
  };

  const handleNavClick = (link: { label: string; path: string; isAnchor: boolean }) => {
    setActiveNav(link.label);
    setMobileMenuOpen(false);
    setIsVisible(true);

    if (link.isAnchor) {
      const anchorId = link.path.replace('/#', '');
      if (location.pathname !== '/') {
        navigate(`/#${anchorId}`);
      } else {
        scrollToAnchor(anchorId);
      }
    } else {
      if (link.path === '/') {
        if (location.pathname === '/') {
          scrollToAnchor('home');
        } else {
          navigate('/');
        }
      }
    }
  };

  const getDashboardPath = () => {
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
    <header
      className={`sticky top-2.5 z-40 w-full px-3.5 sm:px-6 lg:px-8 max-w-7xl mx-auto transition-all duration-300 ease-in-out ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-28 opacity-0 pointer-events-none'
      }`}
    >
      <div className="navbar-curved-container px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Left Column: Brand Logo */}
          <div className="flex items-center justify-start flex-1 min-w-0">
            <Logo size="md" />
          </div>

          {/* Center Column: Desktop Navigation Links (Clean Coated Cylindrical Pills) */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center justify-center gap-1.5">
            {navLinks.map((link) => {
              const active = activeNav === link.label;
              const linkClasses = `px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-all duration-200 ${
                active
                  ? 'cylindrical-pill-active font-bold'
                  : 'cylindrical-pill text-slate-700 hover:text-navy-900'
              }`;

              return link.isAnchor ? (
                <a
                  key={link.label}
                  href={link.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link);
                  }}
                  className={linkClasses}
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.label}
                  to={link.path}
                  onClick={() => handleNavClick(link)}
                  className={linkClasses}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Column: Auth / Portal Actions (Coated Cylindrical Buttons) */}
          <div className="hidden md:flex items-center justify-end flex-1 gap-2.5 shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <Link to={getDashboardPath()}>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<LayoutDashboard className="w-3.5 h-3.5" />}
                    className="cylindrical-pill-active font-bold text-xs px-4 py-1.5"
                  >
                    Portal
                  </Button>
                </Link>
                <button
                  onClick={() => logout()}
                  title="Sign out"
                  className="cylindrical-pill p-2 text-slate-500 hover:text-rose-600 hover:border-rose-300"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button
                    variant={isLoginPage ? 'primary' : 'ghost'}
                    size="sm"
                    className={`text-xs px-4 py-1.5 transition-all ${
                      isLoginPage
                        ? 'cylindrical-pill-active font-bold'
                        : 'cylindrical-pill text-forest-800 hover:text-forest-900 font-semibold'
                    }`}
                  >
                    Log In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    variant={isRegisterPage ? 'primary' : 'ghost'}
                    size="sm"
                    className={`text-xs px-4 py-1.5 transition-all ${
                      isRegisterPage
                        ? 'cylindrical-pill-active font-bold'
                        : 'cylindrical-pill text-slate-700 hover:text-forest-900 font-semibold'
                    }`}
                  >
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Toggle Button */}
          <div className="flex items-center md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="cylindrical-pill p-2 text-navy-800 hover:text-forest-900 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-forest-700/20 py-3 space-y-3">
            {/* Links */}
            <nav className="space-y-1.5">
              {navLinks.map((link) => {
                const active = activeNav === link.label;
                const mobileLinkClasses = `block px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'cylindrical-pill-active font-bold text-center'
                    : 'cylindrical-pill text-slate-700 hover:text-navy-900 text-center'
                }`;

                return link.isAnchor ? (
                  <a
                    key={link.label}
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link);
                    }}
                    className={mobileLinkClasses}
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.label}
                    to={link.path}
                    onClick={() => handleNavClick(link)}
                    className={mobileLinkClasses}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-slate-300/80 space-y-2">
              {user ? (
                <div className="pt-1 flex items-center justify-between">
                  <Link
                    to={getDashboardPath()}
                    onClick={() => setMobileMenuOpen(false)}
                    className="cylindrical-pill px-3.5 py-1.5 text-xs font-bold text-forest-800 flex items-center gap-1.5"
                  >
                    <LayoutDashboard className="w-4 h-4" /> Open {role} Portal
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="cylindrical-pill px-3 py-1.5 text-xs text-rose-600 font-bold hover:border-rose-300"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button
                      variant={isLoginPage ? 'primary' : 'outline'}
                      className={`w-full justify-center text-xs py-2 transition-all ${
                        isLoginPage
                          ? 'cylindrical-pill-active font-bold'
                          : 'cylindrical-pill text-forest-800 font-semibold'
                      }`}
                    >
                      Log In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button
                      variant={isRegisterPage ? 'primary' : 'outline'}
                      className={`w-full justify-center text-xs py-2 transition-all ${
                        isRegisterPage
                          ? 'cylindrical-pill-active font-bold'
                          : 'cylindrical-pill text-slate-700 font-semibold'
                      }`}
                    >
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
