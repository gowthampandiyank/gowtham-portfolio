import React from 'react';
import { motion } from 'framer-motion';
import { Database, BarChart3, FileSpreadsheet, Filter, LineChart, TrendingUp } from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';

export const AboutSection: React.FC = () => {
  const { settings } = usePortfolioStore();

  const standardColor = {
    iconColor: 'bg-[#E54835]/10 text-[#E54835] border-[#E54835]/25',
    tagColor: 'text-[#E54835]',
  };

  const coreFocusAreas = [
    {
      title: 'Tax & GST Compliance',
      tag: 'GST // RETURNS',
      description: 'Supporting GST reporting and filing responsibilities, including GSTR-1 and GSTR-3B preparation and review.',
      icon: Database,
      ...standardColor,
    },
    {
      title: 'GSTR-2B Reconciliation',
      tag: 'ITC // RECON',
      description: 'Matching purchase records with GSTR-2B, identifying discrepancies and supporting timely follow-up and exception resolution.',
      icon: BarChart3,
      ...standardColor,
    },
    {
      title: 'Advanced Excel',
      tag: 'EXCEL // REPORTING',
      description: 'Using formulas, pivot tables, validation checks and structured workbooks to clean data and prepare management reports.',
      icon: FileSpreadsheet,
      ...standardColor,
    },
    {
      title: 'Power BI Reporting',
      tag: 'POWER BI // KPI',
      description: 'Building clear dashboards and KPI views for business and management reporting.',
      icon: Filter,
      ...standardColor,
    },
    {
      title: 'Tax Data Review',
      tag: 'DATA // EXCEPTIONS',
      description: 'Reviewing tax and transactional data, validating records and highlighting mismatches for timely correction.',
      icon: LineChart,
      ...standardColor,
    },
    {
      title: 'Management Reporting',
      tag: 'KPI // INSIGHTS',
      description: 'Preparing concise, accurate reports that help stakeholders monitor tax positions, operational activity and key variances.',
      icon: TrendingUp,
      ...standardColor,
    },
  ];

  return (
    <section
      id="about"
      className="py-28 md:py-36 bg-[#F9F9F7] dark:bg-[#0D0D0D] border-b border-[#E2E2DE] dark:border-[#262624] relative z-10"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-24 pb-8 border-b border-[#E2E2DE] dark:border-[#262624]">
          <div>
            <span className="text-xs font-mono tracking-widest text-[#E54835] uppercase mb-2 block font-bold">
              01. Profile &amp; Capabilities
            </span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight text-[#111111] dark:text-[#EBEBE8] uppercase">
              About Gowtham
            </h2>
          </div>
          <p className="mt-4 md:mt-0 text-xs sm:text-sm font-mono text-[#6B6B67] dark:text-[#9E9E9A] max-w-xs md:text-right">
            Where analytical rigor meets strategic business intelligence and predictive modeling.
          </p>
        </div>

        {/* Editorial Narrative Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 mb-20 items-start">
          <div className="lg:col-span-5">
            <h3 className="text-2xl md:text-3xl font-bold tracking-tight text-[#111111] dark:text-[#EBEBE8] leading-snug">
              Transforming complex data architectures into clear executive decisions and automated intelligence.
            </h3>
            <div className="mt-6 flex flex-col space-y-3 text-xs font-mono">
              <div className="flex items-center gap-2.5 p-2 bg-[#E54835]/5 border border-[#E54835]/20 text-[#111111] dark:text-[#EBEBE8]">
                <span className="w-2 h-2 rounded-none bg-[#E54835] shrink-0" />
                <span className="font-bold text-[#E54835] uppercase tracking-wider">Discipline:</span>
                <span>Data Analytics &amp; Business Intelligence</span>
              </div>
              <div className="flex items-center gap-2.5 p-2 bg-[#E54835]/5 border border-[#E54835]/20 text-[#111111] dark:text-[#EBEBE8]">
                <span className="w-2 h-2 rounded-none bg-[#E54835] shrink-0" />
                <span className="font-bold text-[#E54835] uppercase tracking-wider">Location:</span>
                <span>{settings.location || 'Chennai, Tamil Nadu, India'}</span>
              </div>
              <div className="flex items-center gap-2.5 p-2 bg-[#E54835]/5 border border-[#E54835]/20 text-[#111111] dark:text-[#EBEBE8]">
                <span className="w-2 h-2 rounded-none bg-[#E54835] animate-pulse shrink-0" />
                <span className="font-bold text-[#E54835] uppercase tracking-wider">Engagement:</span>
                <span>Actively Modeling &amp; Delivering Projects</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col space-y-6 text-base text-[#6B6B67] dark:text-[#9E9E9A] leading-relaxed">
            <p className="text-lg text-[#111111] dark:text-[#EBEBE8] font-medium leading-relaxed">
              {settings.bio}
            </p>
            <p>
              {settings.secondary_bio}
            </p>
            <p>
              By combining rigorous statistical thinking with modern business intelligence platforms, Gowtham bridges the gap between deep transactional data warehouses and intuitive executive dashboards, delivering platforms that are both mathematically sound and commercially decisive.
            </p>
          </div>
        </div>

        {/* Technical Focus Grid - 3-column layout */}
        <div>
          <h4 className="text-xs font-mono tracking-widest text-[#6B6B67] dark:text-[#9E9E9A] uppercase mb-6 font-bold flex items-center gap-2">
            <span className="w-2 h-2 bg-[#E54835] inline-block" />
            <span>Core Technical Domains</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#E2E2DE] dark:bg-[#262624] border border-[#E2E2DE] dark:border-[#262624] rounded-none overflow-hidden shadow-sm">
            {coreFocusAreas.map((area) => {
              const IconComponent = area.icon;
              return (
                <div
                  key={area.title}
                  className="p-8 bg-[#FFFFFF] dark:bg-[#0D0D0D] flex flex-col justify-between border-t-2 border-transparent"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className={`w-10 h-10 rounded-none border flex items-center justify-center shadow-xs ${area.iconColor}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <span className={`text-[10px] font-mono font-bold tracking-wider uppercase ${area.tagColor}`}>
                        {area.tag}
                      </span>
                    </div>
                    <h5 className="font-bold text-base text-[#111111] dark:text-[#EBEBE8] mb-2.5">
                      {area.title}
                    </h5>
                    <p className="text-xs sm:text-sm text-[#6B6B67] dark:text-[#9E9E9A] leading-relaxed">
                      {area.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
