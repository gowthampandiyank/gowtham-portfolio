import React from 'react';
import { Link } from 'react-router-dom';

export const TermsPage: React.FC = () => (
  <main className="pt-28 pb-24 min-h-[70vh] bg-[#F5F5F3] dark:bg-[#0D0D0D]">
    <article className="max-w-4xl mx-auto px-6 md:px-12 text-[#454541] dark:text-[#C4C4BE]">
      <Link to="/" className="inline-flex mb-10 underline underline-offset-4">Back to home</Link>
      <p className="text-xs font-mono uppercase tracking-widest mb-3">Website terms</p>
      <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#111] dark:text-white">Terms & Conditions</h1>
      <p className="text-xs mt-4 mb-10">Last updated: January 1, 2027</p>
      <div className="space-y-6 leading-7">
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">1. About this website</h2><p>This is a personal portfolio operated by Gowtham Pandiyan Kannan in Chennai, Tamil Nadu, India. It presents professional background, projects and contact options.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">2. Informational content</h2><p>Portfolio descriptions are provided for general information and may change. Project demonstrations and examples are not professional tax, legal, investment or financial advice, and should not be relied upon as a substitute for advice from a qualified professional.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">3. Acceptable use</h2><p>You agree not to misuse the site, interfere with its operation, attempt unauthorised access, submit unlawful or harmful content, or use the contact form or assistant to send spam.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">4. Intellectual property</h2><p>Unless otherwise stated, original text and original portfolio design elements are owned by the portfolio operator. Third-party names, logos, software, fonts, images and other materials remain the property of their respective owners and are used only where permitted. Open-source code and assets remain subject to their applicable licences.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">5. External services and links</h2><p>Links and integrations may lead to services operated by third parties. Their availability, content, terms and privacy practices are outside the portfolio operator's control.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">6. No paid service</h2><p>Browsing this portfolio and submitting a general enquiry are free. The website does not currently offer paid products or services, and does not collect payment details.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">7. Availability and liability</h2><p>The website is provided on an as-available basis. To the extent permitted by applicable law, the operator does not warrant uninterrupted or error-free availability. Nothing in these terms excludes liability that cannot lawfully be excluded.</p></section>
        <section><h2 className="font-bold text-lg text-[#111] dark:text-white">8. Updates and contact</h2><p>These terms may be updated as the website changes. Questions can be sent to <a className="underline" href="mailto:gowthampandiyan7@gmail.com">gowthampandiyan7@gmail.com</a>.</p></section>
      </div>
    </article>
  </main>
);
