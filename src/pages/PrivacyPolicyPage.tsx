import React from 'react';
import { Link } from 'react-router-dom';
import { usePortfolioStore } from '../store/usePortfolioStore';

export const PrivacyPolicyPage: React.FC = () => {
  const { settings } = usePortfolioStore();
  return (
    <main className="pt-28 pb-24 min-h-[70vh] bg-[#F5F5F3] dark:bg-[#0D0D0D]">
      <article className="max-w-4xl mx-auto px-6 md:px-12 text-[#454541] dark:text-[#C4C4BE]">
        <Link to="/" className="inline-flex mb-10 underline underline-offset-4">Back to home</Link>
        <p className="text-xs font-mono uppercase tracking-widest mb-3">Legal & privacy</p>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#111] dark:text-white">Privacy Policy</h1>
        <p className="text-xs mt-4 mb-10">Last updated: January 1, 2027</p>
        <div className="space-y-6 leading-7">
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Who operates this site</h2><p>This is a personal portfolio operated by Gowtham Pandiyan Kannan, based in Chennai, Tamil Nadu, India. It is not presented as a company or a registered business. Contact: <a className="underline" href={`mailto:${settings.email}`}>{settings.email}</a>.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Information you choose to provide</h2><p>If you use the contact form, the site processes the name, email address, subject and message you submit so the portfolio owner can respond. If you use the portfolio assistant, the text of your messages is sent to the site's backend to generate a reply. Please do not submit passwords, financial account details, government identifiers, health information or other sensitive data.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Information processed automatically</h2><p>Hosting and security infrastructure may process technical request information such as IP address, browser and device metadata, timestamps and security logs. The portfolio owner does not use this site to build advertising profiles or sell personal information.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Browser storage and cookies</h2><p>The site uses local browser storage for the light/dark theme preference and to remember that the storage notice has been seen. Authenticated administrator sessions may use session storage managed by the authentication provider. See the <Link className="underline" to="/cookie-policy">Cookie & Storage Policy</Link> for details. No advertising or analytics cookies are intentionally deployed by the public portfolio.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Service providers</h2><p>The site uses Supabase for database and authentication functions, including contact submissions and the portfolio assistant backend. Information you submit may be processed on infrastructure operated by Supabase and any AI service configured behind the assistant. Their processing is subject to their own terms and privacy documentation. The site also links to third-party services such as GitHub and LinkedIn; visiting those sites is subject to their policies.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Purpose and data minimisation</h2><p>Submitted information is used to respond to enquiries, operate the portfolio assistant, maintain site security and administer the website. Do not provide more information than is needed for your enquiry. No newsletter or marketing email subscription is offered through this portfolio.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Retention and security</h2><p>Enquiry and assistant data may remain in the configured backend until it is no longer needed for the purpose collected or a valid deletion request is handled. Security controls are used, but no internet transmission or storage system can be guaranteed completely secure.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Your requests</h2><p>You may contact the site owner to ask about access, correction or deletion of information you submitted. Requests will be assessed under applicable law and may require reasonable verification. Contact: <a className="underline" href={`mailto:${settings.email}`}>{settings.email}</a>.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Children</h2><p>This portfolio is a general professional website and is not directed at children. It does not intentionally request personal information from children. If you believe a child has submitted personal information, contact the email above so the matter can be reviewed.</p></section>
          <section><h2 className="font-bold text-lg text-[#111] dark:text-white">Changes</h2><p>This policy may be updated when site functionality or applicable requirements change. The updated date above will be revised when changes are made.</p></section>
        </div>
      </article>
    </main>
  );
};
