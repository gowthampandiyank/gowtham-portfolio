import React from 'react';
import { Link } from 'react-router-dom';

export const CookiePolicyPage: React.FC = () => (
  <LegalLayout title="Cookie & Storage Policy" updated="January 1, 2027">
    <p>This portfolio is designed to use as little browser storage as practical. It does not currently use advertising pixels or analytics cookies.</p>
    <h2>Storage used by the site</h2>
    <ul>
      <li><strong>Theme preference:</strong> local browser storage remembers light or dark appearance.</li>
      <li><strong>Cookie notice choice:</strong> local browser storage remembers that you have seen the notice. This is not used to identify you.</li>
      <li><strong>Administrator session:</strong> if an authorised site administrator signs in, the authentication provider may store session-related data needed to keep that session secure.</li>
    </ul>
    <h2>Third-party services</h2>
    <p>The contact form and portfolio assistant may send information you choose to submit to the site's Supabase-hosted backend. The assistant is only contacted when you send a message. External links, including GitHub and LinkedIn, are governed by those providers' own policies.</p>
    <h2>Your choices</h2>
    <p>You can clear site data in your browser settings. Clearing it may reset the theme preference or sign an administrator out. This site currently has no optional advertising or analytics cookie category to enable.</p>
    <p>Questions: <a href="mailto:gowthampandiyan7@gmail.com">gowthampandiyan7@gmail.com</a>.</p>
  </LegalLayout>
);

export const RefundPolicyPage: React.FC = () => (
  <LegalLayout title="Refund Policy" updated="January 1, 2027">
    <p>This website is an informational personal portfolio. It does not currently offer products, paid subscriptions, bookings, paid downloads, or payment checkout.</p>
    <h2>Refunds</h2>
    <p>Because no purchases or payments are accepted through this website, there are currently no website transactions to refund. No fee is charged to browse the portfolio or use its publicly available contact form.</p>
    <h2>If a paid service is introduced</h2>
    <p>Any future paid service will have its price, scope, cancellation terms and refund conditions displayed before payment is requested. This page will be updated before such a service is offered.</p>
    <p>For questions, contact <a href="mailto:gowthampandiyan7@gmail.com">gowthampandiyan7@gmail.com</a>.</p>
  </LegalLayout>
);

function LegalLayout({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="pt-28 pb-24 min-h-[70vh] bg-[#F5F5F3] dark:bg-[#0D0D0D]">
      <article className="max-w-4xl mx-auto px-6 md:px-12 text-[#454541] dark:text-[#C4C4BE]">
        <Link to="/" className="inline-flex mb-10 text-sm underline underline-offset-4 focus-visible:outline-2">Back to home</Link>
        <p className="text-xs font-mono uppercase tracking-widest mb-3">Site policies</p>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#111] dark:text-white">{title}</h1>
        <p className="text-xs mt-4 mb-10">Last updated: {updated}</p>
        <div className="space-y-5 leading-7 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-[#111] [&_h2]:dark:text-white [&_ul]:list-disc [&_ul]:pl-6 [&_a]:underline [&_a]:underline-offset-4">{children}</div>
      </article>
    </main>
  );
}
