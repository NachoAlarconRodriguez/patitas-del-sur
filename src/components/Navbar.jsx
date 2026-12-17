import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useVisibleSpecies } from '../hooks/useVisibleSpecies';

export default function Navbar({ cartCount = 0, onOpenCart, user }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreMenuRef = useRef(null);
  const location = useLocation();
  const visibleSpecies = useVisibleSpecies();

  // Close menus when switching routes
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMoreOpen(false);
  }, [location.pathname]);

  // Handle Escape key and click outside
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isMobileMenuOpen) setIsMobileMenuOpen(false);
        if (isMoreOpen) setIsMoreOpen(false);
      }
    };
    const handleClickOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setIsMoreOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobileMenuOpen, isMoreOpen]);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // Do not render on login, customer account, or admin dashboard
  if (
    location.pathname === '/login' ||
    location.pathname === '/mi-cuenta' ||
    location.pathname.startsWith('/admin')
  ) {
    return null;
  }

  const isActive = (path) => location.pathname === path;
  // Hasta 3 especies activas se muestran directo; desde 4+ dejamos Perros, Gatos y un desplegable limpio
  const showDirectAll = visibleSpecies.length <= 3;
  const directSpecies = showDirectAll ? visibleSpecies : visibleSpecies.slice(0, 2);
  const overflowSpecies = showDirectAll ? [] : visibleSpecies.slice(2);
  const isOverflowActive = overflowSpecies.some((sp) => isActive(sp.route));

  return (
    <div className="kibo-page kibo-nav-shell">
      {/* Shared SVG Symbol (#i-paw) for the navbar */}
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
        <symbol id="i-paw" viewBox="0 0 24 24">
          <g fill="currentColor">
            <ellipse cx="12" cy="16.2" rx="5.2" ry="4.4" />
            <ellipse cx="5.4" cy="10.4" rx="2.1" ry="2.6" transform="rotate(-20 5.4 10.4)" />
            <ellipse cx="9.5" cy="6.3" rx="2.2" ry="2.8" transform="rotate(-8 9.5 6.3)" />
            <ellipse cx="14.5" cy="6.3" rx="2.2" ry="2.8" transform="rotate(8 14.5 6.3)" />
            <ellipse cx="18.6" cy="10.4" rx="2.1" ry="2.6" transform="rotate(20 18.6 10.4)" />
          </g>
        </symbol>
      </svg>

      <header className="kibo-nav is-floating" data-open={isMobileMenuOpen ? 'true' : 'false'}>
        <Link
          className="nav__logo"
          to="/"
          aria-label="Patitas del Sur, inicio"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <svg className="paw" viewBox="0 0 24 24" aria-hidden="true">
            <use href="#i-paw" />
          </svg>
          <span>patitas del sur</span>
        </Link>

        <nav
          className="nav__links"
          id="global-nav-links"
          aria-label="Principal"
          onClick={(e) => {
            if (e.target.closest('a')) {
              setIsMobileMenuOpen(false);
              setIsMoreOpen(false);
            }
          }}
        >
          <Link to="/" className={isActive('/') ? 'is-active' : ''}>
            Inicio
          </Link>
          {directSpecies.map((sp) => (
            <Link key={sp.id} to={sp.route} className={isActive(sp.route) ? 'is-active' : ''}>
              {sp.label}
            </Link>
          ))}
          {overflowSpecies.length > 0 && (
            <div ref={moreMenuRef} className="relative inline-flex items-center">
              <button
                type="button"
                onClick={() => setIsMoreOpen((prev) => !prev)}
                aria-expanded={isMoreOpen}
                className={`inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 font-inherit text-inherit p-0 ${
                  isOverflowActive ? 'is-active' : ''
                }`}
              >
                <span>Más especies</span>
                <span className={`text-[10px] transition-transform ${isMoreOpen ? 'rotate-180' : ''}`}>▾</span>
              </button>
              {isMoreOpen && (
                <div className="absolute left-0 top-full mt-2 min-w-[180px] rounded-2xl bg-white border border-slate-200/90 shadow-xl p-1.5 z-50 flex flex-col gap-0.5">
                  {overflowSpecies.map((sp) => (
                    <Link
                      key={sp.id}
                      to={sp.route}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                        isActive(sp.route)
                          ? 'bg-[#FEF3C7] text-[#1D1D1F]'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-[#1D1D1F]'
                      }`}
                    >
                      <span>{sp.emoji}</span>
                      <span>{sp.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
          <Link
            to={user ? (user.role === 'admin' ? '/admin' : '/mi-cuenta') : '/login'}
            className={isActive('/login') || isActive('/mi-cuenta') ? 'is-active' : ''}
          >
            {user ? user.name?.split(' ')[0] || 'Mi Cuenta' : 'Ingresar'}
          </Link>
        </nav>

        <div className="nav__actions">
          <button
            type="button"
            onClick={onOpenCart}
            className="nav__cta btn btn--ink"
            aria-label="Abrir carrito"
          >
            {cartCount > 0 ? `Carrito (${cartCount})` : 'Pedir ahora'}
          </button>
          <button
            className="nav__burger"
            type="button"
            aria-expanded={isMobileMenuOpen ? 'true' : 'false'}
            aria-controls="global-nav-links"
            aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>
    </div>
  );
}
