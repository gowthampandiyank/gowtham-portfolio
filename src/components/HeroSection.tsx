import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { resolvePortfolioImage } from '../utils/imageUtils';
import styles from './HeroSection.module.css';

const HERO_STACK = ['PYTHON', 'SQL', 'TABLEAU', 'POWER BI', 'EXCEL', 'PANDAS', 'DAX'];

function formatSessionDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

export const HeroSection: React.FC = () => {
  const { settings, projects } = usePortfolioStore();
  const [sessionSeconds, setSessionSeconds] = useState(0);

  const primaryPortrait = resolvePortfolioImage('/src/assets/images/gowtham_cutout.png');
  const fallbackPortrait = resolvePortfolioImage('/src/assets/images/gowtham_portrait_1790451073382.jpg');
  const [portraitSrc, setPortraitSrc] = useState(primaryPortrait || fallbackPortrait);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const scrollTo = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const rawName = (settings.name || 'GOWTHAM PANDIYAN').trim().toUpperCase();
  const nameTokens = rawName.split(/\s+/);
  const firstName = nameTokens[0] || 'GOWTHAM';
  const lastName = nameTokens[1] || 'PANDIYAN';

  const statusText = (settings.status_badge || 'OPEN TO ROLES')
    .split('|')
    .pop()
    ?.trim()
    .toUpperCase() || 'OPEN TO ROLES';

  const locationLabel = settings.location
    ? settings.location.toUpperCase().replace(', INDIA', '').replace('TAMIL NADU', 'TN')
    : 'CHENNAI, TN';

  return (
    <section id="home" className={styles.hero}>
      {/* Geometric concentric reticle, crosshairs, and faint honeycomb accents */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 760"
        className={styles.reticleBackdrop}
        preserveAspectRatio="xMidYMid slice"
      >
        <circle
          cx="600"
          cy="390"
          r="290"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-black/20 dark:text-white/25"
        />
        <circle
          cx="600"
          cy="390"
          r="380"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeDasharray="4 6"
          className="text-black/20 dark:text-white/20"
        />
        {[
          [320, 120],
          [880, 120],
          [205, 420],
          [995, 420],
          [360, 620],
          [840, 620],
        ].map(([x, y], i) => (
          <g key={i} className="text-black/30 dark:text-white/35">
            <line x1={x - 9} y1={y} x2={x + 9} y2={y} stroke="currentColor" strokeWidth="1" />
            <line x1={x} y1={y - 9} x2={x} y2={y + 9} stroke="currentColor" strokeWidth="1" />
          </g>
        ))}
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
          className="text-black/10 dark:text-white/15"
        >
          <polygon points="1030,240 1052,227 1074,240 1074,266 1052,279 1030,266" />
          <polygon points="1074,240 1096,227 1118,240 1118,266 1096,279 1074,266" />
          <polygon points="1052,279 1074,266 1096,279 1096,305 1074,318 1052,305" />
          <polygon points="120,500 142,487 164,500 164,526 142,539 120,526" />
          <polygon points="164,500 186,487 208,500 208,526 186,539 164,526" />
          <polygon points="142,539 164,526 186,539 186,565 164,578 142,565" />
        </g>
      </svg>

      {/* Main container with clearance for original fixed top Navbar, left rail on desktop, and bottom bar on mobile */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 md:pl-20 lg:pl-24 lg:pr-10 pt-20 sm:pt-24 pb-24 md:pb-8 flex flex-col justify-between min-h-[calc(100svh-3.5rem)] md:min-h-[760px] lg:min-h-[100svh] lg:max-h-[920px]">
        {/* Row 1: Tagline & status (left) + Role title (center) + Calibration label (right) */}
        <div className="relative z-30 grid grid-cols-1 lg:grid-cols-12 items-start gap-3 lg:gap-0">
          <div className="lg:col-span-3 flex flex-col items-center lg:items-start text-center lg:text-left">
            <p className="font-mono text-[10px] sm:text-[11px] leading-relaxed tracking-[0.08em] text-[#121212]/75 dark:text-white/80 max-w-[270px] lg:max-w-[250px] uppercase">
              « TRANSFORMING RAW DATA INTO ACTIONABLE INSIGHTS &amp; STRATEGIC DECISIONS »
            </p>
            <div
              className={`${styles.statusPill} mt-2 inline-flex items-center px-3 py-1 font-mono text-[10px] tracking-[0.14em] uppercase`}
            >
              [// {statusText}]
            </div>
          </div>

          <div className="lg:col-span-6 text-center mt-1 lg:mt-0">
            <h2
              className={`${styles.subDisplay} text-2xl sm:text-4xl lg:text-[2.5rem] font-extrabold leading-[1.06] text-[#121212] dark:text-white`}
            >
              DATA ANALYST
            </h2>
            <p
              className={`${styles.subDisplay} mt-1 text-[13px] sm:text-lg lg:text-[1.35rem] font-bold text-[#121212]/80 dark:text-white/90`}
            >
              UNCOVERING INSIGHTS FROM COMPLEX DATA
            </p>
          </div>

          <div className="hidden lg:flex lg:col-span-3 flex-col items-end text-right font-mono text-[10px] tracking-[0.14em] text-[#121212]/45 dark:text-white/40 uppercase space-y-1">
            <span>[// CALIBRATION]</span>
            <span>[// SYS_DIAGNOSTICS]</span>
          </div>
        </div>

        {/* Row 2: Dedicated isolated stage for giant orange name + cutout portrait + CTAs */}
        <div className="relative z-10 w-full flex flex-col items-center justify-end mt-4 sm:mt-6 lg:mt-2 flex-1">
          <div className="relative w-full max-w-[1120px] h-[290px] sm:h-[390px] lg:h-[465px] flex items-center justify-center">
            {/* Giant Orange Name behind portrait */}
            <h1
              aria-label={`${firstName} ${lastName}`}
              className="relative z-0 flex flex-col items-center justify-center select-none pointer-events-none px-2 sm:px-6 -translate-y-4 sm:-translate-y-6 lg:-translate-y-4"
            >
              <span className="relative inline-flex flex-col items-center px-1 sm:px-2">
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute -top-2 -right-3 w-5 h-5 border-t-2 border-r-2 border-black/30 dark:border-white/45"
                />
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute -bottom-2 -left-3 w-5 h-5 border-b-2 border-l-2 border-black/30 dark:border-white/45"
                />
                <span
                  className={styles.nameDisplay}
                  style={{ fontSize: 'clamp(3.15rem, 12.6vw, 10rem)' }}
                >
                  {firstName}
                </span>
                <span
                  className={styles.nameDisplay}
                  style={{ fontSize: 'clamp(3.05rem, 12.2vw, 9.7rem)' }}
                >
                  {lastName}
                </span>
              </span>
            </h1>

            {/* Cutout Portrait strictly contained inside stage height */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-center h-full">
              <img
                src={portraitSrc}
                alt={`${settings.name || 'Gowtham Pandiyan'} - Data Analyst`}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onError={() => {
                  if (portraitSrc !== fallbackPortrait && fallbackPortrait) {
                    setPortraitSrc(fallbackPortrait);
                  }
                }}
                className="h-full max-h-[290px] sm:max-h-[390px] lg:max-h-[465px] w-auto object-contain object-bottom drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
              />
            </div>

            {/* Subtle mobile calibration caption matching reference */}
            <div className="lg:hidden absolute right-0 bottom-14 z-20 text-right font-mono text-[8px] tracking-[0.1em] text-[#121212]/45 dark:text-white/40 uppercase leading-relaxed pointer-events-none">
              <div>[// CALIBRATION]</div>
              <div>[// SYS_DIAGNOSTICS]</div>
            </div>

            {/* Primary CTA Buttons overlapping lower portrait edge */}
            <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center gap-2 sm:gap-3.5 w-full px-2">
              <button
                type="button"
                onClick={() => scrollTo('work')}
                className={`${styles.ctaPrimary} inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-7 py-2.5 sm:py-3 font-mono text-[10.5px] sm:text-xs font-bold tracking-[0.08em] uppercase cursor-pointer whitespace-nowrap`}
              >
                <span>Explore Projects</span>
                <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollTo('contact')}
                className={`${styles.ctaSecondary} inline-flex items-center justify-center px-4 sm:px-6 py-2.5 sm:py-3 font-mono text-[10.5px] sm:text-xs font-semibold tracking-[0.08em] uppercase cursor-pointer whitespace-nowrap`}
              >
                <span>Get In Touch</span>
              </button>
            </div>
          </div>

          {/* Row 3: Stack box (left) + Snapshot card (right), spaced clear of original floating Ask AI widget */}
          <div className="relative z-20 w-full grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-5 items-end pt-3 md:pt-4 md:pr-24 lg:pr-28">
            <div className="md:col-span-6 lg:col-span-5 space-y-2">
              <div className={`${styles.bracketBox} px-4 py-3`}>
                <div className="font-mono text-[10px] tracking-[0.14em] text-[#121212]/50 dark:text-white/45 uppercase mb-1.5">
                  [// STACK]
                </div>
                <div className="font-mono text-[10px] sm:text-[10.5px] tracking-[0.05em] text-[#121212] dark:text-white/90 uppercase leading-relaxed sm:whitespace-nowrap overflow-x-auto">
                  {HERO_STACK.join(' · ')}
                </div>
              </div>
              <div className="hidden md:block font-mono text-[10px] tracking-[0.14em] text-[#121212]/45 dark:text-white/40 uppercase">
                [// SERVER STATUS: 100% UP]
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-2" />

            <div className="md:col-span-6 lg:col-span-5 space-y-2">
              <div className={`${styles.bracketBox} px-4 py-3.5`}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#121212]/50 dark:text-white/45 uppercase">
                    [ LATEST SNAPSHOT ]
                  </span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 bg-black/20 dark:bg-white/25" />
                    <span className="w-1.5 h-1.5 bg-[#ff5a00]" />
                    <span className="w-2.5 h-1.5 bg-[#4ade80]" />
                  </div>
                </div>
                <div className={`${styles.signalGreen} font-mono text-xs sm:text-[13px] font-semibold mb-2`}>
                  // Ready For Analyst Roles
                </div>
                <div className="space-y-1 font-mono text-[11px] tabular-nums pr-24 md:pr-0">
                  <div className="flex items-center justify-between text-[#121212]/75 dark:text-white/75">
                    <span className="text-[#121212]/50 dark:text-white/45">Session Uptime</span>
                    <span>{formatSessionDuration(sessionSeconds)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#121212]/75 dark:text-white/75">
                    <span className="text-[#121212]/50 dark:text-white/45">Portfolio Projects</span>
                    <span>{projects.length || 6} Published</span>
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-black/10 dark:border-white/10 font-mono text-[9px] sm:text-[10px] tracking-[0.06em] text-[#121212]/55 dark:text-white/50 uppercase truncate pr-24 md:pr-0">
                  LOC: {locationLabel} // 13.0827° N, 80.2707° E
                </div>
              </div>
              <div className="hidden md:flex items-center justify-end font-mono text-[10px] tracking-[0.12em] text-[#121212]/45 dark:text-white/40 uppercase">
                <button
                  type="button"
                  onClick={() => scrollTo('about')}
                  className="hover:text-[#ff5a00] transition-colors cursor-pointer"
                >
                  [// SCROLL TO EXPLORE ↓]
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
