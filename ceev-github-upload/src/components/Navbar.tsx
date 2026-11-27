import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppPage, UserProfile } from '../types/cv';

interface NavbarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  userProfile: UserProfile;
}

const NAV_ITEMS: { id: AppPage; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'documents', label: 'My CVs' },
  { id: 'history', label: 'Analysis History' },
  { id: 'help', label: 'Help & Support' },
];

export function Navbar({ activePage, onNavigate, userProfile }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const initials =
    userProfile.fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CV';

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark & wordmark (attached ceev logo) */}
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="ceev home"
        >
          {!logoError ? (
            <span className="relative block w-[124px] h-[36px] overflow-hidden shrink-0">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_cveyhvcveyhvcvey_f4f46462.jpg"
                alt="ceev"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="absolute max-w-none w-[240px] h-[135px] left-1/2 -translate-x-1/2 -top-[45px] brightness-[1.05] contrast-[1.09] mix-blend-multiply select-none pointer-events-none"
              />
            </span>
          ) : (
            <span className="font-semibold text-[19px] tracking-tight text-[#587A88]">
              ceev<span className="text-[#6BA8A4]">.</span>
            </span>
          )}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activePage === item.id ||
              (item.id === 'dashboard' && (activePage === 'upload' || activePage === 'processing')) ||
              (item.id === 'documents' && activePage === 'analysis');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#235A84]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: User profile control + mobile trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            aria-label={`Open profile and settings for ${userProfile.fullName}`}
            aria-current={activePage === 'profile' ? 'page' : undefined}
            className={`flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'profile'
                ? 'bg-slate-100 text-slate-900'
                : 'hover:bg-slate-100/80 text-slate-700'
            }`}
          >
            {!avatarError && userProfile.avatarUrl ? (
              <img
                src={userProfile.avatarUrl}
                alt={userProfile.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-[#235A84]/10 text-[#235A84] text-xs font-semibold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <span className="hidden sm:inline text-sm font-medium text-slate-800 max-w-[140px] truncate">
              {userProfile.fullName}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-sm"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activePage === 'profile'
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            Profile &amp; Settings
          </button>
        </nav>
      )}
    </header>
  );
}
