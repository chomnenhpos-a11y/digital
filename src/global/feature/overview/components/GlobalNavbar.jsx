import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import logoImg from "../../../assets/logo.jpg";

const GlobalNavbar = ({ lang, onToggleLang, t }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navLinks = [
    { name: t.nav_why_us, href: "#why-us" },
    { name: t.nav_businesses, href: "#businesses" },
    { name: t.nav_features, href: "#features" },
    { name: t.nav_customers, href: "#customers" },
    { name: t.nav_mobile_app, href: "#mobile-app" },
    { name: t.nav_contact, href: "#contact" },
  ];

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    setIsMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-100 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center gap-4 h-16 sm:h-20">
          {/* Logo Brand */}
          <a href="#" className="logo-wrapper flex items-center gap-2.5 shrink-0">
            <img
              src={logoImg}
              onError={(e) => {
                e.target.src = "https://digital.muchtrading.com/logo.jpg";
              }}
              alt="Logo"
              className="site-logo rounded shrink-0"
            />
            <div className="logo-brand flex flex-col items-start">
              <span className="brand-name flex items-center gap-1.5 leading-none whitespace-nowrap">
                {t.brand_name}
                <span className="highlight">{t.brand_highlight}</span>
              </span>

              <span className="brand-tagline leading-none whitespace-nowrap">
                {t.brand_tagline}
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <div className="hidden xl:flex items-center justify-center gap-5 2xl:gap-4 min-w-0">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="text-gray-700 hover:text-[#8b2f67] font-medium text-[15px] transition-colors duration-200 py-1 whitespace-nowrap shrink-0 leading-khmer"
              >
                {link.name}
              </a>
            ))}
          </div>

          {/* Action Buttons & Language Switcher */}
          <div className="hidden xl:flex items-center gap-2.5 shrink-0">
            <Link
              to="/login"
              className="btn-outline-primary h-9 px-4 rounded font-medium text-sm transition-all inline-flex items-center justify-center whitespace-nowrap shrink-0"
            >
              {t.nav_signin}
            </Link>
            <Link
              to="/register"
              className="btn-primary h-9 px-4 rounded font-medium text-sm shadow-sm transition-all inline-flex items-center justify-center whitespace-nowrap shrink-0"
            >
              {t.nav_signup}
            </Link>

            {/* Language Switcher */}
            <button
              type="button"
              onClick={onToggleLang}
              className="lang-btn inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded bg-gray-100 hover:bg-gray-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="ប្តូរភាសា / Switch Language"
            >
              <img
                src={
                  lang === "km"
                    ? "https://flagicons.lipis.dev/flags/4x3/kh.svg"
                    : "https://flagicons.lipis.dev/flags/4x3/gb.svg"
                }
                alt={lang === "km" ? "Khmer" : "English"}
                className="flag-icon rounded shrink-0"
              />
              <span className="font-semibold text-xs text-gray-700">
                {lang === "km" ? "ខ្មែរ" : "EN"}
              </span>
            </button>
          </div>

          {/* Mobile & Tablet menu button */}
          <div className="flex items-center gap-2 xl:hidden shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="lang-btn inline-flex items-center gap-1.5 h-9 px-2.5 rounded bg-gray-100 hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer"
              title="ប្តូរភាសា / Switch Language"
            >
              <img
                src={
                  lang === "km"
                    ? "https://flagicons.lipis.dev/flags/4x3/kh.svg"
                    : "https://flagicons.lipis.dev/flags/4x3/gb.svg"
                }
                alt="Language"
                className="flag-icon !w-5 !h-4 rounded shrink-0"
              />
              <span className="font-semibold text-xs text-gray-700">
                {lang === "km" ? "ខ្មែរ" : "EN"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="w-9 h-9 inline-flex items-center justify-center rounded border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none cursor-pointer transition-colors"
              aria-label="Toggle navigation"
              aria-expanded={isMobileOpen}
            >
              {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer Menu */}
      <div
        aria-hidden={!isMobileOpen}
        className={`xl:hidden absolute top-full left-0 right-0 bg-white border-t border-gray-200 shadow-lg will-change-[transform,opacity] transition-[transform,opacity] duration-200 ease-out ${
          isMobileOpen
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-2 opacity-0 pointer-events-none"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-5 space-y-3">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="text-gray-700 hover:text-[#8b2f67] font-medium py-2 px-3 text-sm rounded hover:bg-gray-50 transition-colors leading-khmer"
              >
                {link.name}
              </a>
            ))}
          </div>
          <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row gap-2">
            <Link
              to="/login"
              onClick={() => setIsMobileOpen(false)}
              className="btn-outline-primary w-full h-10 rounded font-medium text-sm inline-flex items-center justify-center whitespace-nowrap"
            >
              {t.nav_signin}
            </Link>
            <Link
              to="/register"
              onClick={() => setIsMobileOpen(false)}
              className="btn-primary w-full h-10 rounded font-medium text-sm inline-flex items-center justify-center whitespace-nowrap"
            >
              {t.nav_signup}
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default GlobalNavbar;
