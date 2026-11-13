import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const ScrollManager: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const scrollToHashElement = (attempts = 0) => {
        const elem = document.getElementById(id);
        if (elem) {
          const navbarOffset = 90;
          const elementPosition = elem.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - navbarOffset;
          window.scrollTo({
            top: Math.max(0, offsetPosition),
            behavior: 'smooth',
          });
        } else if (attempts < 12) {
          setTimeout(() => scrollToHashElement(attempts + 1), 60);
        }
      };

      const timer = setTimeout(() => {
        scrollToHashElement();
      }, 50);

      return () => clearTimeout(timer);
    } else {
      // Standard page change without hash: reset scroll to top
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return null;
};
