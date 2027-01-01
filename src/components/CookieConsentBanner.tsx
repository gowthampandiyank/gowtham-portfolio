import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'gp_cookie_notice_v1';

export const CookieConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(STORAGE_KEY) !== 'seen');
    } catch {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    try { localStorage.setItem(STORAGE_KEY, 'seen'); } catch { /* storage may be disabled */ }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside role="region" aria-label="Cookie and storage notice" className="fixed z-[90] bottom-20 md:bottom-4 left-3 right-3 md:left-auto md:right-5 md:max-w-xl border border-[#777770] bg-white dark:bg-[#151515] text-[#171717] dark:text-[#F4F4F0] shadow-2xl p-5">
      <h2 className="font-bold text-sm uppercase tracking-wide">Privacy & browser storage</h2>
      <p className="text-sm mt-2 leading-relaxed text-[#454541] dark:text-[#D0D0CA]">
        This portfolio uses essential browser storage for your theme preference and this notice. It does not currently use advertising or analytics cookies.
      </p>
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <button type="button" onClick={dismiss} className="px-4 py-2 text-sm font-semibold bg-[#171717] text-white dark:bg-white dark:text-[#111] focus-visible:outline-2 focus-visible:outline-offset-4">Continue with essential storage</button>
        <Link to="/cookie-policy" className="px-2 py-2 text-sm underline underline-offset-4 focus-visible:outline-2">Read cookie policy</Link>
      </div>
    </aside>
  );
};
