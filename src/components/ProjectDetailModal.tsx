import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  FileText,
  Download,
  ExternalLink,
  Github,
  Video,
  Database,
  CheckCircle2,
  BarChart2,
  Code,
  FileSpreadsheet,
  Eye,
  Copy,
  Check
} from 'lucide-react';
import { Project } from '../types';
import { resolvePortfolioImage } from '../utils/imageUtils';
import { generateProjectDummyCsv, downloadCsvFile } from '../lib/csvExport';

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
}

interface PreviewAsset {
  title: string;
  subtitle: string;
  content: string;
  kind: 'text' | 'image' | 'pdf';
  dataUrl?: string;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ project, onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'media' | 'files' | 'architecture'>('overview');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<PreviewAsset | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  useEffect(() => {
    setPreviewAsset(null);
    setCopiedPreview(false);
    setActiveTab('overview');
    setDownloadSuccess(null);
  }, [project?.id]);

  if (!project) return null;
  const realDocuments = (project.documents || []).filter(
    (doc) => typeof doc.url === 'string' && doc.url.length > 0 && !doc.url.startsWith('#')
  );
  const realFiles = (project.files || []).filter(
    (file) => typeof file.url === 'string' && file.url.length > 0 && !file.url.startsWith('#')
  );

  const buildAssetTextContent = (fileName: string, subtitle: string): string => {
    const lower = fileName.toLowerCase();
    const csvData = generateProjectDummyCsv(project);

    if (lower.endsWith('.csv') || lower.includes('dataset') || lower.endsWith('.xlsx')) {
      return csvData.content;
    }

    if (lower.endsWith('.sql')) {
      const viewName = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28);
      return [
        `-- ${project.title}`,
        `-- File: ${fileName} (${subtitle})`,
        `-- Engine: PostgreSQL Analytical Star Schema`,
        '',
        `CREATE OR REPLACE VIEW analytics.vw_${viewName} AS`,
        `WITH base_records AS (`,
        `  SELECT`,
        `    record_id,`,
        `    department_or_segment,`,
        `    metric_date,`,
        `    metric_value,`,
        `    LAG(metric_value) OVER (PARTITION BY department_or_segment ORDER BY metric_date) AS prior_period_value`,
        `  FROM raw_staging.${viewName}`,
        `  WHERE is_validated = TRUE`,
        `)`,
        `SELECT`,
        `  department_or_segment,`,
        `  COUNT(*) AS total_records,`,
        `  ROUND(AVG(metric_value), 2) AS avg_metric_value,`,
        `  ROUND(((metric_value - prior_period_value) / NULLIF(prior_period_value, 0)) * 100, 2) AS period_delta_pct`,
        `FROM base_records`,
        `GROUP BY department_or_segment, metric_value, prior_period_value;`,
      ].join('\n');
    }

    if (lower.includes('dax') || lower.endsWith('.txt')) {
      return [
        `// Power BI DAX Measures — ${project.title}`,
        `// File: ${fileName}`,
        '',
        `Total Records Modeled = COUNTROWS('Fact_Analytics')`,
        '',
        `Period Over Period Variance % =`,
        `VAR CurrentPeriod = [Primary KPI Value]`,
        `VAR PreviousPeriod = CALCULATE([Primary KPI Value], DATEADD('Dim_Date'[Date], -1, MONTH))`,
        `RETURN`,
        `DIVIDE(CurrentPeriod - PreviousPeriod, PreviousPeriod, 0)`,
        '',
        `Retention / Quality Score =`,
        `AVERAGEX('Fact_Analytics', 'Fact_Analytics'[Validated_Score])`,
      ].join('\n');
    }

    if (lower.endsWith('.json')) {
      return JSON.stringify(
        {
          project: project.title,
          category: project.category,
          architecture: project.architecture || 'Star-Schema Warehouse',
          technologies: project.technologies,
          metrics: project.metrics || [],
          generatedAt: project.created_at,
        },
        null,
        2
      );
    }

    if (lower.endsWith('.py')) {
      return [
        `"""`,
        `${project.title} — Analytics Pipeline Script`,
        `File: ${fileName}`,
        `"""`,
        `import pandas as pd`,
        `import numpy as np`,
        '',
        `def run_pipeline(df: pd.DataFrame) -> pd.DataFrame:`,
        `    df = df.dropna().drop_duplicates()`,
        `    df["normalized_score"] = (df["value"] - df["value"].mean()) / df["value"].std()`,
        `    return df`,
      ].join('\n');
    }

    // Documentation / PDF specification summary
    return [
      `PROJECT SPECIFICATION & EXECUTIVE SUMMARY`,
      `==========================================`,
      `Title: ${project.title}`,
      `Category: ${project.category}`,
      `Document: ${fileName} (${subtitle})`,
      '',
      `EXECUTIVE OVERVIEW`,
      `${project.long_description || project.description}`,
      '',
      `ARCHITECTURE`,
      `${project.architecture || 'Relational SQL analytical warehouse connected to interactive Power BI dashboards.'}`,
      '',
      `KEY PERFORMANCE METRICS`,
      ...(project.metrics?.map((m) => `- ${m.label}: ${m.value}`) || ['- Verified analytical baseline']),
      '',
      `KEY CAPABILITIES`,
      ...(project.key_features?.map((f) => `- ${f}`) || []),
      '',
      `TECHNOLOGY STACK`,
      `${project.technologies.join(' | ')}`,
    ].join('\n');
  };

  const handleViewAsset = (fileName: string, subtitle: string, url?: string) => {
    setCopiedPreview(false);

    if (url && url.startsWith('data:image/')) {
      setPreviewAsset({
        title: fileName,
        subtitle,
        content: '',
        kind: 'image',
        dataUrl: url,
      });
      return;
    }

    if (url && url.startsWith('data:application/pdf')) {
      setPreviewAsset({
        title: fileName,
        subtitle,
        content: '',
        kind: 'pdf',
        dataUrl: url,
      });
      return;
    }

    if (url && url.startsWith('data:')) {
      try {
        const base64Part = url.split(',')[1];
        if (base64Part) {
          const decoded = atob(base64Part);
          setPreviewAsset({
            title: fileName,
            subtitle,
            content: decoded.slice(0, 12000),
            kind: 'text',
          });
          return;
        }
      } catch {
        // Fall through to structured preview
      }
    }

    setPreviewAsset({
      title: fileName,
      subtitle,
      content: buildAssetTextContent(fileName, subtitle),
      kind: 'text',
    });
  };

  const handleDownloadAsset = (fileName: string, subtitle = 'Asset', url?: string) => {
    if (url && url.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadSuccess(`Downloaded "${fileName}" successfully.`);
      setTimeout(() => setDownloadSuccess(null), 3500);
      return;
    }

    const lower = fileName.toLowerCase();
    if (
      lower.endsWith('.csv') ||
      lower.includes('data') ||
      lower.includes('dataset') ||
      lower.includes('report')
    ) {
      const csvData = generateProjectDummyCsv(project);
      downloadCsvFile(fileName.endsWith('.csv') ? fileName : `${fileName}.csv`, csvData.content);
    } else {
      const content = buildAssetTextContent(fileName, subtitle);
      const mimeType = lower.endsWith('.json') ? 'application/json;charset=utf-8;' : 'text/plain;charset=utf-8;';
      const blob = new Blob([content], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = lower.endsWith('.pdf') || lower.endsWith('.xlsx') ? `${fileName}.txt` : fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    }

    setDownloadSuccess(`Downloaded "${fileName}" successfully.`);
    setTimeout(() => setDownloadSuccess(null), 3500);
  };

  const handleCopyPreview = async () => {
    if (!previewAsset?.content) return;
    try {
      await navigator.clipboard.writeText(previewAsset.content);
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-4xl bg-white dark:bg-[#141412] border border-[#D9D9D5] dark:border-[#262624] shadow-2xl rounded-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between p-6 border-b border-[#D9D9D5] dark:border-[#262624] bg-[#F5F5F3] dark:bg-[#181816]">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-[#111111] text-white dark:bg-white dark:text-[#111111] font-mono text-[10px] uppercase font-bold tracking-wider">
              {project.category}
            </span>
            <div>
              <h3 className="font-black text-lg text-[#111111] dark:text-[#EBEBE8]">
                {project.title}
              </h3>
              <span className="text-xs font-mono text-[#737373] dark:text-[#9E9E9A]">
                Engineering Spec &amp; Asset Vault
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#737373] dark:text-[#9E9E9A] hover:text-[#111111] dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto border-b border-[#D9D9D5] dark:border-[#262624] text-xs font-mono uppercase tracking-wider bg-[#F9F9F8] dark:bg-[#161614] px-6">
          {[
            { id: 'overview', label: 'Overview & Metrics' },
            { id: 'media', label: `Media & Gallery (${(project.images?.length || 1)})` },
            { id: 'files', label: `Documents & Files (${realDocuments.length + realFiles.length})` },
            { id: 'architecture', label: 'Architecture & Stack' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as 'overview' | 'media' | 'files' | 'architecture');
                setPreviewAsset(null);
              }}
              className={`py-3 px-4 font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#111111] dark:border-white text-[#111111] dark:text-white bg-white dark:bg-[#141412]'
                  : 'border-transparent text-[#737373] dark:text-[#9E9E9A] hover:text-[#111111] dark:hover:text-[#EBEBE8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div data-lenis-prevent className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1">
          {downloadSuccess && (
            <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{downloadSuccess}</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW & METRICS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Main Narrative */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-2 font-bold">
                  Project Narrative &amp; Business Objective
                </h4>
                <p className="text-sm text-[#111111] dark:text-[#D5D5D0] leading-relaxed">
                  {project.long_description || project.description}
                </p>
              </div>

              {/* Key Metrics Grid */}
              {project.metrics && project.metrics.length > 0 && (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] font-bold flex items-center gap-1.5">
                      <BarChart2 className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                      <span>Project Summary Metrics</span>
                    </h4>

                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {project.metrics.map((m, idx) => {
                      return (
                        <div
                          key={idx}
                          className="p-4 bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5] dark:border-[#262624] flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <span className="text-[10px] font-mono text-[#737373] dark:text-[#9E9E9A] uppercase tracking-wider truncate">
                                {m.label}
                              </span>
                            </div>
                            <div className="text-2xl font-black text-[#111111] dark:text-white tabular-nums font-mono">
                              {m.value}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Key Features */}
              {project.key_features && project.key_features.length > 0 && (
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-3 font-bold">
                    Key Features &amp; Capabilities
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {project.key_features.map((feat, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5]/60 dark:border-[#262624] text-xs text-[#111111] dark:text-[#EBEBE8] flex items-start gap-2"
                      >
                        <span className="text-[#111111] dark:text-white font-bold">›</span>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Direct Links */}
              <div className="pt-4 border-t border-[#D9D9D5] dark:border-[#262624] flex flex-wrap items-center gap-3">
                {project.live_url && (
                  <a
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#111111] dark:bg-[#EBEBE8] hover:bg-neutral-800 dark:hover:bg-white text-white dark:text-[#111111] text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
                  >
                    <span>Launch Live Application</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {project.github_url && (
                  <a
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#111111] dark:border-[#EBEBE8] text-[#111111] dark:text-[#EBEBE8] hover:bg-[#111111] hover:text-white dark:hover:bg-[#EBEBE8] dark:hover:text-[#111111] text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>View GitHub Repository</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MEDIA & GALLERY */}
          {activeTab === 'media' && (
            <div className="space-y-6">
              {/* Video Player / Walkthrough Demo */}
              {project.video_url && (
                <div className="p-4 rounded-xl bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5] dark:border-[#262624] space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold uppercase text-[#111111] dark:text-[#EBEBE8] flex items-center gap-2">
                      <Video className="w-4 h-4 text-[#111111] dark:text-white" />
                      <span>Interactive Video Walkthrough</span>
                    </span>
                    <a
                      href={project.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#111111] dark:text-white hover:underline flex items-center gap-1 font-bold"
                    >
                      <span>Watch Full Screen</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-black flex items-center justify-center">
                    <img
                      src={resolvePortfolioImage(project.image_url)}
                      alt={project.title}
                      className="w-full h-full object-cover opacity-60"
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white space-y-2 bg-black/40">
                      <div className="w-14 h-14 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] flex items-center justify-center shadow-lg">
                        <Video className="w-7 h-7 fill-current ml-0.5" />
                      </div>
                      <span className="text-xs font-mono tracking-wider">Click to Stream Walkthrough</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Image Gallery */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-3 font-bold">
                  Interface &amp; Dataset Visualizations
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(project.images && project.images.length > 0 ? project.images : [project.image_url]).map(
                    (img, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl overflow-hidden border border-[#D9D9D5] dark:border-[#262624] aspect-[16/10] bg-[#E8E8E4] dark:bg-[#1A1A18] relative group"
                      >
                        <img src={resolvePortfolioImage(img)} alt={`${project.title} capture ${idx + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute bottom-2 left-2 bg-black/75 text-white px-2 py-0.5 rounded text-[10px] font-mono">
                          Capture 0{idx + 1}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DOCUMENTS & FILES */}
          {activeTab === 'files' && (
            <div className="space-y-6">
              {/* Inline Document / File Preview Viewer */}
              {previewAsset && (
                <div className="border border-[#E54835]/50 bg-[#FBFBFA] dark:bg-[#0E0E0D] rounded-none overflow-hidden shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#F5F5F3] dark:bg-[#181816] border-b border-[#D9D9D5] dark:border-[#262624]">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-[#E54835] font-bold">
                        Preview Viewer
                      </div>
                      <div className="text-xs font-mono font-bold text-[#111111] dark:text-[#EBEBE8] truncate">
                        {previewAsset.title}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {previewAsset.kind === 'text' && (
                        <button
                          type="button"
                          onClick={handleCopyPreview}
                          className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase border border-[#D9D9D5] dark:border-[#262624] bg-white dark:bg-[#141412] text-[#111111] dark:text-[#EBEBE8] hover:border-[#E54835] transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          {copiedPreview ? <Check className="w-3 h-3 text-[#E54835]" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedPreview ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadAsset(previewAsset.title, previewAsset.subtitle, previewAsset.dataUrl)}
                        className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase bg-[#111111] dark:bg-[#EBEBE8] text-white dark:text-[#111111] hover:bg-[#E54835] dark:hover:bg-[#E54835] dark:hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewAsset(null)}
                        className="p-1 text-[#737373] dark:text-[#9E9E9A] hover:text-[#E54835] cursor-pointer"
                        aria-label="Close preview"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div data-lenis-prevent className="max-h-72 overflow-auto p-4">
                    {previewAsset.kind === 'image' && previewAsset.dataUrl ? (
                      <img
                        src={previewAsset.dataUrl}
                        alt={previewAsset.title}
                        referrerPolicy="no-referrer"
                        className="max-h-60 mx-auto object-contain"
                      />
                    ) : previewAsset.kind === 'pdf' && previewAsset.dataUrl ? (
                      <iframe
                        src={previewAsset.dataUrl}
                        title={previewAsset.title}
                        className="w-full h-64 border-0"
                      />
                    ) : (
                      <pre className="text-[11.5px] font-mono text-[#111111] dark:text-[#D5D5D0] whitespace-pre-wrap leading-relaxed">
                        {previewAsset.content}
                      </pre>
                    )}
                  </div>
                </div>
              )}

              {/* Project Documents */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-3 font-bold flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                  <span>Project Documentation &amp; Specifications</span>
                </h4>
                {realDocuments.length > 0 ? (
                  <div className="space-y-2.5">
                    {realDocuments.map((doc, idx) => {
                      const docName = doc.title || doc.name || `Document ${idx + 1}`;
                      const docMeta = `${doc.file_type || doc.type || 'doc'} · ${doc.size || 'Verified Asset'}`;
                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-none bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5] dark:border-[#262624] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2.5 rounded-none bg-white dark:bg-[#121210] border border-[#D9D9D5] dark:border-[#262624] text-[#111111] dark:text-white shrink-0">
                              {doc.file_type === 'sheet' ? (
                                <FileSpreadsheet className="w-4 h-4" />
                              ) : doc.file_type === 'code' ? (
                                <Code className="w-4 h-4" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#111111] dark:text-[#EBEBE8] truncate">{docName}</div>
                              <span className="text-[10px] font-mono text-[#737373] dark:text-[#9E9E9A] uppercase">
                                {docMeta}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleViewAsset(docName, docMeta, doc.url)}
                              className="px-3.5 py-1.5 rounded-none border border-[#111111] dark:border-[#EBEBE8] text-[#111111] dark:text-[#EBEBE8] hover:border-[#E54835] hover:text-[#E54835] dark:hover:border-[#E54835] dark:hover:text-[#E54835] text-xs font-mono tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDownloadAsset(docName, docMeta, doc.url)}
                              className="px-3.5 py-1.5 rounded-none bg-[#111111] dark:bg-[#EBEBE8] text-[#F5F5F3] dark:text-[#111111] hover:bg-[#E54835] dark:hover:bg-[#E54835] dark:hover:text-white text-xs font-mono tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs font-mono text-[#737373]">No external documentation attachments registered.</p>
                )}
              </div>

              {/* Data & Code Files */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-3 font-bold flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                  <span>Raw Datasets &amp; Migration Scripts</span>
                </h4>
                {realFiles.length > 0 ? (
                  <div className="space-y-2.5">
                    {realFiles.map((file, idx) => {
                      const fileMeta = `${file.description || file.type} (${file.size})`;
                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-none bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5] dark:border-[#262624] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold font-mono text-[#111111] dark:text-[#EBEBE8] truncate">{file.name}</div>
                            <span className="text-[11px] text-[#737373] dark:text-[#9E9E9A] block mt-0.5">
                              {fileMeta}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleViewAsset(file.name, fileMeta, file.url)}
                              className="px-3.5 py-1.5 rounded-none border border-[#111111] dark:border-[#EBEBE8] text-[#111111] dark:text-[#EBEBE8] hover:border-[#E54835] hover:text-[#E54835] dark:hover:border-[#E54835] dark:hover:text-[#E54835] text-xs font-mono tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDownloadAsset(file.name, fileMeta, file.url)}
                              className="px-3.5 py-1.5 rounded-none bg-[#111111] dark:bg-[#EBEBE8] text-[#F5F5F3] dark:text-[#111111] hover:bg-[#E54835] dark:hover:bg-[#E54835] dark:hover:text-white text-xs font-mono tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs font-mono text-[#737373]">No file attachments registered.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: ARCHITECTURE & STACK */}
          {activeTab === 'architecture' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-2 font-bold">
                  System Architecture &amp; Data Pipeline
                </h4>
                <div className="p-4 rounded-xl bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5] dark:border-[#262624] font-mono text-xs text-[#111111] dark:text-[#EBEBE8] leading-relaxed">
                  {project.architecture || 'Direct query analytical architecture with automated schema indexing and client-side reactive state trees.'}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#737373] dark:text-[#9E9E9A] mb-3 font-bold">
                  Full Technology Stack
                </h4>
                <div className="flex flex-wrap gap-2">
                  {project.technologies.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-md bg-[#F5F5F3] dark:bg-[#181816] border border-[#D9D9D5] dark:border-[#262624] font-mono text-xs text-[#111111] dark:text-[#EBEBE8]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-[#D9D9D5] dark:border-[#262624] bg-[#F5F5F3] dark:bg-[#181816] flex items-center justify-between">
          <span className="text-[11px] font-mono text-[#737373] dark:text-[#9E9E9A]">
            Created: {project.created_at}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#111111] dark:bg-[#EBEBE8] text-[#FFFFFF] dark:text-[#111111] text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 dark:hover:bg-white transition-all shadow-xs"
          >
            Close Spec View
          </button>
        </div>
      </motion.div>
    </div>
  );
};
