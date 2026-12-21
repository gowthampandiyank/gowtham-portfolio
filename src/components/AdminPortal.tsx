import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  LogOut,
  FolderKanban,
  Wrench,
  Briefcase,
  Mail,
  Settings,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ExternalLink,
  Shield,
  Eye,
  EyeOff,
  Calendar,
  AlertCircle,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  Paperclip,
  FileText,
  FileCode,
  Image as ImageIcon,
  Sun,
  Moon,
} from 'lucide-react';
import { usePortfolioStore } from '../store/usePortfolioStore';
import { Project, SkillItem, ExperienceItem, ContactMessage, SiteSettings, AttachedFile } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AdminFileUpload } from './AdminFileUpload';

interface SecurityAuditLog {
  id: string;
  timestamp: string;
  event: string;
  status: 'SUCCESS' | 'INFO' | 'WARNING';
  ip: string;
  role: string;
}

export const AdminPortal: React.FC = () => {
  const {
    settings,
    theme,
    toggleTheme,
    updateSettings,
    projects,
    addProject,
    updateProject,
    deleteProject,
    skills,
    addSkill,
    updateSkill,
    deleteSkill,
    experience,
    addExperience,
    updateExperience,
    deleteExperience,
    messages,
    markMessageRead,
    deleteMessage,
    isAdminAuthenticated,
    setAdminAuth,
    signOut,
    fetchData,
  } = usePortfolioStore();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'projects' | 'skills' | 'experience' | 'messages' | 'settings' | 'security'>('dashboard');

  // Login Form State & Permissions
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [dashboardActionError, setDashboardActionError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const authorizedAdminEmail = 'gowthampandiyan7@gmail.com';
  const adminRole = 'Super Administrator' as const;

  // Security CAPTCHA Challenge State
  const [captchaCode, setCaptchaCode] = useState('');
  const [userCaptchaAnswer, setUserCaptchaAnswer] = useState('');
  const [captchaError, setCaptchaError] = useState(false);

  // Forgot Password / OTP State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'otp' | 'done'>('email');
  const [forgotEmail, setForgotEmail] = useState('gowthampandiyan7@gmail.com');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  // Session-only activity notes; these are not server-side immutable audit records.
  const [securityLogs, setSecurityLogs] = useState<SecurityAuditLog[]>([]);

  const generateCaptcha = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(6);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
    else bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
    setCaptchaCode(Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join(''));
    setUserCaptchaAnswer('');
    setCaptchaError(false);
  };

  useEffect(() => {
    generateCaptcha();
  }, []);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    const activateRecovery = (email?: string | null) => {
      if (!active) return;
      if ((email || '').trim().toLowerCase() !== authorizedAdminEmail) {
        void supabase.auth.signOut();
        setShowForgotModal(true);
        setForgotStep('email');
        setRecoveryNotice('This recovery session is not for the authorised administrator account.');
        return;
      }
      setShowForgotModal(true);
      setForgotStep('otp');
      setForgotEmail(authorizedAdminEmail);
      setRecoveryNotice('Secure recovery session verified. Choose a new password below.');
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session?.user) {
        activateRecovery(session.user.email);
      }
    });

    // Supabase may restore the recovery session from the email link before this
    // component mounts; verify the actual session rather than trusting URL text.
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, '').replace(/^\?/, ''));
    const isRecovery = params.get('type') === 'recovery' || hashParams.get('type') === 'recovery';
    if (isRecovery) {
      void supabase.auth.getSession().then(({ data, error }) => {
        if (!active) return;
        if (!error && data.session?.user) {
          activateRecovery(data.session.user.email);
        } else {
          setShowForgotModal(true);
          setForgotStep('email');
          setRecoveryNotice('This recovery link is invalid or expired. Request a new recovery email.');
        }
      });
    }

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const addAuditLog = (event: string, status: 'SUCCESS' | 'INFO' | 'WARNING', role = adminRole) => {
    const newLog: SecurityAuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      event,
      status,
      ip: 'Not collected',
      role,
    };
    setSecurityLogs((prev) => [newLog, ...prev]);
  };

  // Project Modal / Edit State
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState<{
    title: string;
    description: string;
    category: string;
    technologies: string;
    image_url: string;
    live_url: string;
    github_url: string;
    is_featured: boolean;
    display_order: number;
    files: AttachedFile[];
  }>({
    title: '',
    description: '',
    category: 'Data',
    technologies: '',
    image_url: '/src/assets/images/hr_analytics_dashboard_1790452353542.jpg',
    live_url: '',
    github_url: '',
    is_featured: false,
    display_order: 1,
    files: [],
  });

  // Skill Modal / Edit State
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillForm, setSkillForm] = useState<{
    name: string;
    category: string;
    proficiency_level: string;
    display_order: number;
    files: AttachedFile[];
  }>({
    name: '',
    category: 'Data Analytics & BI',
    proficiency_level: 'Core Expertise',
    display_order: 1,
    files: [],
  });

  // Experience Modal / Edit State
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState<{
    company: string;
    job_title: string;
    start_date: string;
    end_date: string;
    summary_headline: string;
    background_image: string;
    description: string;
    skills: string;
    display_order: number;
    files: AttachedFile[];
  }>({
    company: '',
    job_title: '',
    start_date: '',
    end_date: 'Present',
    summary_headline: '',
    background_image: '',
    description: '',
    skills: '',
    display_order: 1,
    files: [],
  });

  // Dedicated Quick File Manager Modal State
  const [activeFileModal, setActiveFileModal] = useState<{
    type: 'project' | 'skill' | 'experience';
    id: string;
    title: string;
    files: AttachedFile[];
  } | null>(null);

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Authentication is delegated to Supabase; the database independently checks admin membership.
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (userCaptchaAnswer.trim().toUpperCase() !== captchaCode) {
      setCaptchaError(true);
      setAuthError('Security challenge incorrect. Please try again.');
      generateCaptcha();
      return;
    }

    if (!isSupabaseConfigured() || !supabase) {
      setAuthError('Administrator sign-in is unavailable. Configure the Supabase URL and anon key first.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim().toLowerCase(),
        password: authPassword,
      });
      if (error || !data.user) {
        setAuthError(error?.message || 'Supabase did not return an authenticated administrator account.');
        addAuditLog('Rejected invalid administrator credentials', 'WARNING');
        return;
      }

      const { data: isAdmin, error: roleError } = await supabase.rpc('is_portfolio_admin');
      if (roleError || isAdmin !== true) {
        await supabase.auth.signOut();
        setAuthError('This account is not authorized for the administrator console.');
        addAuditLog('Rejected account without administrator membership', 'WARNING');
        return;
      }


      setAdminAuth(true, data.user.email);
      await fetchData();
      addAuditLog('Supabase administrator session verified', 'SUCCESS');
    } catch {
      setAuthError('Authentication service unavailable. Please try again later.');
      addAuditLog('Administrator authentication service error', 'WARNING');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Password recovery is delivered and verified by Supabase Auth.
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !isSupabaseConfigured()) {
      setRecoveryNotice('Password recovery is unavailable until Supabase is configured.');
      return;
    }
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (normalizedEmail !== authorizedAdminEmail) {
      setRecoveryNotice('Password recovery is restricted to the authorized administrator account.');
      return;
    }

    const basePath = import.meta.env.BASE_URL || '/';
    const adminUrl = new URL(`${basePath.replace(/\/$/, '')}/admin`, window.location.origin).toString();
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: adminUrl,
      });
      if (error) {
        setRecoveryNotice(`Supabase could not send the recovery email: ${error.message}`);
        return;
      }
      setForgotStep('done');
      setRecoveryNotice('If this address belongs to an account, Supabase will send a password recovery email.');
      addAuditLog('Supabase password recovery requested', 'INFO');
    } catch (error) {
      setRecoveryNotice(`Password recovery request failed: ${error instanceof Error ? error.message : 'Network error'}`);
    }
  };

  const handleVerifyOtpAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPassword.length < 12) {
      setRecoveryNotice('Use a password with at least 12 characters.');
      return;
    }
    if (!supabase) {
      setRecoveryNotice('Supabase is not configured.');
      return;
    }
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        setRecoveryNotice('This recovery session is missing or expired. Request a new recovery email.');
        return;
      }
      if ((sessionData.session.user.email || '').trim().toLowerCase() !== authorizedAdminEmail) {
        setRecoveryNotice('This recovery session is not for the authorised administrator account.');
        return;
      }
      const { data: isAdmin, error: roleError } = await supabase.rpc('is_portfolio_admin');
      if (roleError || isAdmin !== true) {
        setRecoveryNotice('This account is not authorised to manage the portfolio.');
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: newAdminPassword });
      if (error) {
        setRecoveryNotice(`Password update failed: ${error.message}`);
        return;
      }
      setForgotStep('done');
      setRecoveryNotice('Administrator password updated successfully.');
      addAuditLog('Administrator password changed through Supabase recovery', 'SUCCESS');
    } catch (error) {
      setRecoveryNotice(`Password update failed: ${error instanceof Error ? error.message : 'Network error'}`);
    }
  };

  // Project Handlers
  const handleOpenProjectModal = (proj?: Project) => {
    if (proj) {
      setEditingProjectId(proj.id);
      setProjectForm({
        title: proj.title,
        description: proj.description,
        category: proj.category,
        technologies: proj.technologies.join(', '),
        image_url: proj.image_url,
        live_url: proj.live_url || '',
        github_url: proj.github_url || '',
        is_featured: proj.is_featured,
        display_order: proj.display_order,
        files: proj.files || [],
      });
    } else {
      setEditingProjectId(null);
      setProjectForm({
        title: '',
        description: '',
        category: 'Data Analytics & BI',
        technologies: 'SQL, Power BI, Advanced Excel, React',
        image_url: '/src/assets/images/hr_analytics_dashboard_1790452353542.jpg',
        live_url: '',
        github_url: '',
        is_featured: false,
        display_order: projects.length + 1,
        files: [],
      });
    }
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const techArray = projectForm.technologies
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingProjectId) {
      const saved = await updateProject(editingProjectId, {
        title: projectForm.title,
        description: projectForm.description,
        category: projectForm.category,
        technologies: techArray,
        image_url: projectForm.image_url,
        live_url: projectForm.live_url || undefined,
        github_url: projectForm.github_url || undefined,
        is_featured: projectForm.is_featured,
        display_order: Number(projectForm.display_order),
        files: projectForm.files,
      });
      if (!saved) { setDashboardActionError('Project update failed. Check database permissions and try again.'); return; }
      setDashboardActionError('');
      addAuditLog(`Updated project: ${projectForm.title}`, 'INFO');
    } else {
      const saved = await addProject({
        title: projectForm.title,
        description: projectForm.description,
        category: projectForm.category,
        technologies: techArray,
        image_url: projectForm.image_url,
        live_url: projectForm.live_url || undefined,
        github_url: projectForm.github_url || undefined,
        is_featured: projectForm.is_featured,
        display_order: Number(projectForm.display_order),
        files: projectForm.files,
      });
      if (!saved) { setDashboardActionError('Project creation failed. Check database permissions and try again.'); return; }
      setDashboardActionError('');
      addAuditLog(`Created project: ${projectForm.title}`, 'INFO');
    }
    setIsProjectModalOpen(false);
  };

  // Skill Handlers
  const handleOpenSkillModal = (skill?: SkillItem) => {
    if (skill) {
      setEditingSkillId(skill.id);
      setSkillForm({
        name: skill.name,
        category: skill.category,
        proficiency_level: skill.proficiency_level || 'Proficient',
        display_order: skill.display_order,
        files: skill.files || [],
      });
    } else {
      setEditingSkillId(null);
      setSkillForm({
        name: '',
        category: 'Data Analytics & BI',
        proficiency_level: 'Core Expertise',
        display_order: skills.length + 1,
        files: [],
      });
    }
    setIsSkillModalOpen(true);
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSkillId) {
      const saved = await updateSkill(editingSkillId, {
        name: skillForm.name,
        category: skillForm.category,
        proficiency_level: skillForm.proficiency_level,
        display_order: Number(skillForm.display_order),
        files: skillForm.files,
      });
      if (!saved) { setDashboardActionError('Skill update failed. Check database permissions and try again.'); return; }
      setDashboardActionError('');
      addAuditLog(`Updated technical skill: ${skillForm.name}`, 'INFO');
    } else {
      const saved = await addSkill({
        name: skillForm.name,
        category: skillForm.category,
        proficiency_level: skillForm.proficiency_level,
        display_order: Number(skillForm.display_order),
        files: skillForm.files,
      });
      if (!saved) { setDashboardActionError('Skill creation failed. Check database permissions and try again.'); return; }
      setDashboardActionError('');
      addAuditLog(`Added technical skill: ${skillForm.name}`, 'INFO');
    }
    setIsSkillModalOpen(false);
  };

  // Experience Handlers
  const handleOpenExpModal = (exp?: ExperienceItem) => {
    if (exp) {
      setEditingExpId(exp.id);
      setExpForm({
        company: exp.company,
        job_title: exp.job_title,
        start_date: exp.start_date,
        end_date: exp.end_date,
        summary_headline: exp.summary_headline || '',
        background_image: exp.background_image || '',
        description: exp.description,
        skills: exp.skills.join(', '),
        display_order: exp.display_order,
        files: exp.files || [],
      });
    } else {
      setEditingExpId(null);
      setExpForm({
        company: '',
        job_title: '',
        start_date: '2024',
        end_date: 'Present',
        summary_headline: '',
        background_image: '',
        description: '',
        skills: 'SQL, Power BI, Advanced Excel, PostgreSQL, DAX',
        display_order: experience.length + 1,
        files: [],
      });
    }
    setIsExpModalOpen(true);
  };

  const handleSaveExp = async (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArray = expForm.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingExpId) {
      const saved = await updateExperience(editingExpId, {
        company: expForm.company,
        job_title: expForm.job_title,
        start_date: expForm.start_date,
        end_date: expForm.end_date,
        summary_headline: expForm.summary_headline.trim() || undefined,
        background_image: expForm.background_image.trim() || undefined,
        description: expForm.description,
        skills: skillsArray,
        display_order: Number(expForm.display_order),
        files: expForm.files,
      });
      if (!saved) { setDashboardActionError('Experience update failed. Check database permissions and try again.'); return; }
    } else {
      const saved = await addExperience({
        company: expForm.company,
        job_title: expForm.job_title,
        start_date: expForm.start_date,
        end_date: expForm.end_date,
        summary_headline: expForm.summary_headline.trim() || undefined,
        background_image: expForm.background_image.trim() || undefined,
        description: expForm.description,
        skills: skillsArray,
        display_order: Number(expForm.display_order),
        files: expForm.files,
      });
      if (!saved) { setDashboardActionError('Experience creation failed. Check database permissions and try again.'); return; }
    }
    setDashboardActionError('');
    setIsExpModalOpen(false);
  };

  // Quick Direct File Manager Saver
  const handleSaveQuickFiles = async (updatedFiles: AttachedFile[]) => {
    if (!activeFileModal) return;
    if (activeFileModal.type === 'project') {
      const saved = await updateProject(activeFileModal.id, { files: updatedFiles });
      if (!saved) { setDashboardActionError("Could not save project attachments."); return; }
      addAuditLog(`Updated attached files for project "${activeFileModal.title}"`, 'INFO');
    } else if (activeFileModal.type === 'skill') {
      const saved = await updateSkill(activeFileModal.id, { files: updatedFiles });
      if (!saved) { setDashboardActionError("Could not save skill attachments."); return; }
      addAuditLog(`Updated attached files for skill "${activeFileModal.title}"`, 'INFO');
    } else if (activeFileModal.type === 'experience') {
      const saved = await updateExperience(activeFileModal.id, { files: updatedFiles });
      if (!saved) { setDashboardActionError("Could not save experience attachments."); return; }
      addAuditLog(`Updated attached files for experience "${activeFileModal.title}"`, 'INFO');
    }
    setDashboardActionError('');
    setActiveFileModal((prev) => (prev ? { ...prev, files: updatedFiles } : null));
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await updateSettings(settingsForm);
    if (!saved) { setDashboardActionError('The database rejected the site profile update. Your saved data was not changed.'); return; }
    setDashboardActionError('');
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  // LOGIN SCREEN
  // LOGIN SCREEN - Classic Dedicated Dark Console Theme
  if (!isAdminAuthenticated) {
    return (
      <div className={`admin-console ${theme === 'dark' ? 'dark' : 'light'} bg-[var(--admin-bg)] text-[var(--admin-text)] min-h-screen pt-24 pb-24 flex items-center justify-center px-6 admin-grid-bg selection:bg-[var(--admin-action-bg)] selection:text-[var(--admin-action-text)]`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-[var(--admin-card)] p-8 md:p-10 border border-[var(--admin-border)] shadow-2xl relative rounded-none"
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[var(--admin-border)]">
            <div className="p-2.5 bg-[var(--admin-muted-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] rounded-none">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold uppercase tracking-tight text-[var(--admin-text)]">
                Admin Console
              </h2>
              <span className="text-xs font-mono text-[var(--admin-muted)] flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                <span>Protected by Supabase Auth &amp; Database Role Guard</span>
              </span>
            </div>
            <button type="button" onClick={toggleTheme} className="ml-auto inline-flex items-center gap-2 px-3 py-2 border border-[var(--admin-border)] text-xs font-mono uppercase hover:border-[#E54835] transition-colors" aria-label="Toggle admin colour theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          {/* Password recovery status */}
          {recoveryNotice && (
            <div className="mb-5 p-3.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono whitespace-pre-line rounded-none flex items-start gap-2">
              <Mail className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{recoveryNotice}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="gowthampandiyan7@gmail.com"
                className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(true);
                    setForgotStep('email');
                  }}
                  className="text-[11px] font-mono text-[var(--admin-text)] underline hover:text-[var(--admin-text)]"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showAuthPassword ? 'text' : 'password'}
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 pr-11 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                />
                <button
                  type="button"
                  onClick={() => setShowAuthPassword((visible) => !visible)}
                  aria-label={showAuthPassword ? 'Hide password' : 'Show password'}
                  title={showAuthPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                >
                  {showAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Interactive Security CAPTCHA Challenge */}
            <div className="p-3 bg-[var(--admin-input)] border border-[var(--admin-border)] rounded-none space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--admin-muted)]">
                <span className="flex items-center gap-1.5 font-bold text-[var(--admin-text)]">
                  <Shield className="w-3.5 h-3.5 text-[var(--admin-text)]" />
                  <span>Security CAPTCHA</span>
                </span>
                <button
                  type="button"
                  onClick={generateCaptcha}
                  className="hover:text-[var(--admin-text)] flex items-center gap-1 text-[11px]"
                  title="Generate new challenge"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-3 py-2 bg-white/5 border border-dashed border-[var(--admin-border)] font-mono text-sm font-bold text-[var(--admin-text)] select-none tracking-wider rounded-none">
                  {captchaCode}
                </div>
                <input
                  type="text"
                  required
                  value={userCaptchaAnswer}
                  onChange={(e) => setUserCaptchaAnswer(e.target.value)}
                  placeholder="Enter 6 characters"
                  maxLength={6}
                  autoComplete="off"
                  className="flex-1 px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none font-mono rounded-none"
                />
              </div>
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-xs font-mono text-red-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] text-xs font-bold uppercase tracking-widest hover:bg-[var(--admin-action-hover)] transition-all rounded-none shadow-sm disabled:opacity-60"
            >
              {isLoggingIn ? 'Verifying & Authenticating...' : 'Sign In as Admin'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[var(--admin-border)] text-[11px] font-mono text-[var(--admin-muted)] space-y-2">
            <div className="flex items-center justify-between">
              <span>Admin: <strong className="text-[var(--admin-text)]">gowthampandiyan7@gmail.com</strong></span>

            </div>
            <div>Authorized role: Full portfolio mutation &amp; analytics logs management.</div>
          </div>
        </motion.div>

        {/* FORGOT PASSWORD & OTP MODAL */}
        <AnimatePresence>
          {showForgotModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md bg-[var(--admin-card)] p-6 border border-[var(--admin-border)] shadow-2xl rounded-none text-[var(--admin-text)]"
              >
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--admin-border)]">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-white" />
                    <h3 className="font-bold text-sm uppercase text-[var(--admin-text)]">
                      Admin Password Recovery
                    </h3>
                  </div>
                  <button onClick={() => setShowForgotModal(false)} className="hover:text-[var(--admin-text)] text-[var(--admin-muted)]">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {forgotStep === 'email' && (
                  <form onSubmit={handleRequestOtp} className="space-y-4">
                    <p className="text-xs font-mono text-[var(--admin-muted)]">
                      Enter your account email. Supabase will send a secure password recovery link if the account exists.
                    </p>
                    <div>
                      <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                        Registered Administrator Email
                      </label>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] text-xs font-mono font-bold uppercase tracking-wider transition-all rounded-none"
                    >
                      Send Supabase Recovery Email
                    </button>
                  </form>
                )}

                {forgotStep === 'otp' && (
                  <form onSubmit={handleVerifyOtpAndReset} className="space-y-4">
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
                      <div>Authorized recovery account:</div>
                      <strong>{forgotEmail}</strong>
                      <div className="mt-1 text-[11px] text-[var(--admin-muted)]">
                        This form is available only after opening the secure Supabase recovery link.
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                        New Administrator Password
                      </label>
                      <div className="relative">
                        <input
                          type={showNewAdminPassword ? 'text' : 'password'}
                          required
                          minLength={12}
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          placeholder="At least 12 characters"
                          className="w-full px-3 pr-10 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewAdminPassword((visible) => !visible)}
                          aria-label={showNewAdminPassword ? 'Hide password' : 'Show password'}
                          title={showNewAdminPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                        >
                          {showNewAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="submit"
                        className="flex-1 py-2.5 bg-[var(--admin-action-bg)] hover:bg-[var(--admin-action-hover)] text-[var(--admin-action-text)] text-xs font-mono font-bold uppercase tracking-wider transition-all rounded-none"
                      >
                        Continue
                      </button>
                    </div>
                  </form>
                )}

                {forgotStep === 'done' && (
                  <div className="py-6 text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                    <h4 className="text-sm font-bold uppercase text-[var(--admin-text)]">
                      {newAdminPassword ? 'Password Updated' : 'Recovery Email Requested'}
                    </h4>
                    <p className="text-xs font-mono text-[var(--admin-muted)]">
                      Follow the secure password recovery link sent by Supabase, then return here to sign in.
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // AUTHENTICATED DASHBOARD - Classic Dedicated Dark Console Theme
  return (
    <div className={`admin-console ${theme === 'dark' ? 'dark' : 'light'} bg-[var(--admin-bg)] text-[var(--admin-text)] min-h-screen pt-12 pb-20 px-6 md:px-12 admin-grid-bg selection:bg-[var(--admin-action-bg)] selection:text-[var(--admin-action-text)]`}>
      <div className="max-w-7xl mx-auto">
        {/* Top Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-[var(--admin-border)]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--admin-muted)]">
                Admin Console
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black uppercase text-[var(--admin-text)]">
              Portfolio Management
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button type="button" onClick={toggleTheme} className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-card)] hover:border-[#E54835] transition-colors" aria-label="Toggle admin colour theme">
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
            <button
              onClick={() => signOut()}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-card)] hover:border-red-500 hover:text-red-400 transition-colors rounded-none"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {dashboardActionError && (
          <div role="alert" className="mb-6 border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
            {dashboardActionError}
          </div>
        )}

        {/* Navigation Tabs (Functional button controls) */}
        <div className="flex flex-wrap gap-2 mb-8 pb-4 border-b border-[var(--admin-border)]">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: FolderKanban },
            { id: 'projects', label: `Projects (${projects.length})`, icon: FolderKanban },
            { id: 'skills', label: `Skills (${skills.length})`, icon: Wrench },
            { id: 'experience', label: `Experience (${experience.length})`, icon: Briefcase },
            { id: 'messages', label: `Inquiries (${messages.length})`, icon: Mail },
            { id: 'settings', label: 'Site Profile', icon: Settings },
            { id: 'security', label: 'Security & Logs', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all rounded-none ${
                  isActive
                    ? 'bg-[var(--admin-action-bg)] text-[var(--admin-action-text)]'
                    : 'bg-[var(--admin-card)] text-[var(--admin-muted)] border border-[var(--admin-border)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <span className="text-xs font-mono text-[var(--admin-muted)] uppercase">Total Projects</span>
                <div className="text-3xl font-extrabold text-[var(--admin-text)] mt-2 tabular-nums">
                  {projects.length}
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-text)] font-bold mt-1 block">
                  {projects.filter((p) => p.is_featured).length} Featured
                </span>
              </div>

              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <span className="text-xs font-mono text-[var(--admin-muted)] uppercase">Technical Skills</span>
                <div className="text-3xl font-extrabold text-[var(--admin-text)] mt-2 tabular-nums">
                  {skills.length}
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-muted)] mt-1 block">
                  Across 3 categories
                </span>
              </div>

              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <span className="text-xs font-mono text-[var(--admin-muted)] uppercase">Experience Entries</span>
                <div className="text-3xl font-extrabold text-[var(--admin-text)] mt-2 tabular-nums">
                  {experience.length}
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-muted)] mt-1 block">
                  Timeline milestones
                </span>
              </div>

              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <span className="text-xs font-mono text-[var(--admin-muted)] uppercase">Contact Inquiries</span>
                <div className="text-3xl font-extrabold text-[var(--admin-text)] mt-2 tabular-nums">
                  {messages.length}
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-text)] font-bold mt-1 block">
                  {messages.filter((m) => !m.is_read).length} Unread
                </span>
              </div>
            </div>

            {/* Quick Actions & Recent Messages */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--admin-text)] mb-4">
                  Quick Actions
                </h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setActiveTab('projects');
                      handleOpenProjectModal();
                    }}
                    className="px-4 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] flex items-center gap-1.5 hover:bg-[var(--admin-action-hover)] transition-all shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Project</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('skills');
                      handleOpenSkillModal();
                    }}
                    className="px-4 py-2 text-xs font-bold uppercase rounded-none border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] hover:text-[var(--admin-text)] flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Skill</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('experience');
                      handleOpenExpModal();
                    }}
                    className="px-4 py-2 text-xs font-bold uppercase rounded-none border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] hover:text-[var(--admin-text)] flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Experience</span>
                  </button>
                </div>
              </div>

              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--admin-text)] mb-4">
                  Recent Inquiries
                </h3>
                {messages.length === 0 ? (
                  <p className="text-xs font-mono text-[var(--admin-muted)]">
                    No messages received yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {messages.slice(0, 3).map((msg) => (
                      <div
                        key={msg.id}
                        className="p-3 bg-[var(--admin-bg)] border border-[var(--admin-border)] flex items-center justify-between text-xs rounded-none"
                      >
                        <div>
                          <div className="font-bold text-[var(--admin-text)]">{msg.name}</div>
                          <div className="text-[var(--admin-muted)]">{msg.subject}</div>
                        </div>
                        <button
                          onClick={() => setActiveTab('messages')}
                          className="text-[11px] font-mono text-[var(--admin-text)] underline hover:text-[var(--admin-text)]"
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROJECTS MANAGEMENT */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold uppercase text-[var(--admin-text)]">
                Manage Projects
              </h2>
              <button
                onClick={() => handleOpenProjectModal()}
                className="px-4 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
            </div>

            <div className="space-y-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-5 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-none"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={proj.image_url}
                      alt={proj.title}
                      className="w-20 h-14 object-cover border border-[var(--admin-border)] rounded-none"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-[var(--admin-text)]">
                          {proj.title}
                        </h3>
                        {proj.is_featured && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-none bg-white text-black font-semibold">
                            Featured
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[var(--admin-muted)] font-mono">
                        {proj.category} · Order: {proj.display_order}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto">
                    <button
                      onClick={() =>
                        setActiveFileModal({
                          type: 'project',
                          id: proj.id,
                          title: proj.title,
                          files: proj.files || [],
                        })
                      }
                      className="px-3 py-1.5 border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] hover:text-[var(--admin-text)] transition-colors rounded-none text-xs font-mono flex items-center gap-1"
                      title="Upload and Manage Files"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>{proj.files?.length || 0} Files</span>
                    </button>
                    <button
                      onClick={() => handleOpenProjectModal(proj)}
                      className="p-2 border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] transition-colors rounded-none"
                      title="Edit Project"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => { const ok = await deleteProject(proj.id); setDashboardActionError(ok ? '' : 'Project deletion failed. No database row was removed.'); }}
                      className="p-2 border border-[var(--admin-border)] text-red-400 bg-[var(--admin-bg)] hover:border-red-500 hover:bg-red-950/20 transition-colors rounded-none"
                      title="Delete Project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SKILLS MANAGEMENT */}
        {activeTab === 'skills' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold uppercase text-[var(--admin-text)]">
                Manage Skills
              </h2>
              <button
                onClick={() => handleOpenSkillModal()}
                className="px-4 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="p-4 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-bold text-sm text-[var(--admin-text)]">
                      {skill.name}
                    </h4>
                    <span className="text-[11px] font-mono text-[var(--admin-muted)]">
                      {skill.category} · {skill.proficiency_level}
                    </span>
                    {skill.files && skill.files.length > 0 && (
                      <div className="mt-1">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-none bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                          {skill.files.length} Cert / Doc Attached
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        setActiveFileModal({
                          type: 'skill',
                          id: skill.id,
                          title: skill.name,
                          files: skill.files || [],
                        })
                      }
                      className="p-1.5 border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] transition-colors rounded-none"
                      title="Upload Certificate"
                    >
                      <Paperclip className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleOpenSkillModal(skill)}
                      className="p-1.5 border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] transition-colors rounded-none"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={async () => { const ok = await deleteSkill(skill.id); setDashboardActionError(ok ? '' : 'Skill deletion failed. No database row was removed.'); }}
                      className="p-1.5 border border-[var(--admin-border)] text-red-400 bg-[var(--admin-bg)] hover:border-red-500 hover:bg-red-950/20 transition-colors rounded-none"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: EXPERIENCE MANAGEMENT */}
        {activeTab === 'experience' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold uppercase text-[var(--admin-text)]">
                Manage Experience
              </h2>
              <button
                onClick={() => handleOpenExpModal()}
                className="px-4 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] flex items-center gap-1.5 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Experience</span>
              </button>
            </div>

            <div className="space-y-4">
              {experience.map((exp) => (
                <div
                  key={exp.id}
                  className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-base text-[var(--admin-text)]">
                        {exp.job_title}
                      </h3>
                      <span className="text-xs font-mono text-white font-semibold">
                        ({exp.start_date} - {exp.end_date})
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--admin-muted)]">
                      {exp.company}
                    </div>
                    <p className="text-xs text-[var(--admin-muted)] leading-relaxed">
                      {exp.description}
                    </p>
                    <div className="text-[11px] font-mono text-[var(--admin-muted)]">
                      Skills: {exp.skills.join(', ')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() =>
                        setActiveFileModal({
                          type: 'experience',
                          id: exp.id,
                          title: `${exp.job_title} at ${exp.company}`,
                          files: exp.files || [],
                        })
                      }
                      className="px-3 py-1.5 border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] transition-colors rounded-none text-xs font-mono flex items-center gap-1"
                      title="Upload Deliverables"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>{exp.files?.length || 0} Deliverables</span>
                    </button>
                    <button
                      onClick={() => handleOpenExpModal(exp)}
                      className="p-2 border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] transition-colors rounded-none"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => { const ok = await deleteExperience(exp.id); setDashboardActionError(ok ? '' : 'Experience deletion failed. No database row was removed.'); }}
                      className="p-2 border border-[var(--admin-border)] text-red-400 bg-[var(--admin-bg)] hover:border-red-500 hover:bg-red-950/20 transition-colors rounded-none"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: MESSAGES MANAGEMENT */}
        {activeTab === 'messages' && (
          <div className="space-y-6">
            <h2 className="text-lg font-bold uppercase text-[var(--admin-text)]">
              Contact Inquiries ({messages.length})
            </h2>

            {messages.length === 0 ? (
              <div className="p-12 text-center bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none">
                <Mail className="w-8 h-8 text-[var(--admin-muted)] mx-auto mb-2" />
                <p className="text-xs font-mono text-[var(--admin-muted)]">
                  No submissions recorded yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-6 bg-[var(--admin-card)] border transition-colors rounded-none ${
                      msg.is_read
                        ? 'border-[var(--admin-border)]'
                        : 'border-[var(--admin-border)] shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-3 border-b border-[var(--admin-border)]">
                      <div>
                        <span className="font-bold text-sm text-[var(--admin-text)] mr-3">
                          {msg.name}
                        </span>
                        <a
                          href={`mailto:${msg.email}`}
                          className="text-xs font-mono text-[var(--admin-text)] underline hover:opacity-80"
                        >
                          {msg.email}
                        </a>
                      </div>
                      <span className="text-[11px] font-mono text-[var(--admin-muted)]">
                        {new Date(msg.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="mb-3">
                      <span className="text-xs font-bold text-[var(--admin-text)]">
                        Subject: {msg.subject}
                      </span>
                    </div>

                    <p className="text-sm text-[var(--admin-muted)] leading-relaxed mb-4 whitespace-pre-wrap">
                      {msg.message}
                    </p>

                    <div className="flex items-center gap-3">
                      {!msg.is_read && (
                        <button
                          onClick={async () => { const ok = await markMessageRead(msg.id); setDashboardActionError(ok ? '' : 'Could not update inquiry status.'); }}
                          className="px-3.5 py-1.5 text-xs font-mono border border-[var(--admin-border)] text-[var(--admin-text)] bg-[var(--admin-bg)] hover:border-[var(--admin-text)] rounded-none transition-colors"
                        >
                          Mark as Read
                        </button>
                      )}
                      <button
                        onClick={async () => { const ok = await deleteMessage(msg.id); setDashboardActionError(ok ? '' : 'Inquiry deletion failed. No database row was removed.'); }}
                        className="px-3.5 py-1.5 text-xs font-mono text-red-400 border border-[var(--admin-border)] bg-[var(--admin-bg)] hover:border-red-500 hover:bg-red-950/20 rounded-none transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: SITE SETTINGS */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl bg-[var(--admin-card)] p-8 border border-[var(--admin-border)] rounded-none shadow-none">
            <h2 className="text-lg font-bold uppercase text-[var(--admin-text)] mb-6 pb-3 border-b border-[var(--admin-border)]">
              Site & Profile Settings
            </h2>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={settingsForm.name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                  Professional Title
                </label>
                <input
                  type="text"
                  value={settingsForm.professional_title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, professional_title: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                  Status Indicator Badge
                </label>
                <input
                  type="text"
                  value={settingsForm.status_badge}
                  onChange={(e) => setSettingsForm({ ...settingsForm, status_badge: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                  Primary Bio
                </label>
                <textarea
                  rows={3}
                  value={settingsForm.bio}
                  onChange={(e) => setSettingsForm({ ...settingsForm, bio: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                  Secondary Bio
                </label>
                <textarea
                  rows={3}
                  value={settingsForm.secondary_bio}
                  onChange={(e) => setSettingsForm({ ...settingsForm, secondary_bio: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={settingsForm.location}
                    onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.linkedin}
                    onChange={(e) => setSettingsForm({ ...settingsForm, linkedin: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--admin-muted)] mb-1">
                    GitHub URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.github}
                    onChange={(e) => setSettingsForm({ ...settingsForm, github: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] text-xs font-bold uppercase tracking-wider hover:bg-[var(--admin-action-hover)] transition-all shadow-sm"
                >
                  Save Profile Settings
                </button>

                {settingsSaved && (
                  <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved successfully</span>
                  </span>
                )}
              </div>
            </form>
          </div>
        )}

        {/* TAB 7: SECURITY & AUDIT LOGS */}
        {activeTab === 'security' && (
          <div className="space-y-8">
            {/* Security Posture Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--admin-muted)] uppercase mb-1">
                  <Shield className="w-3.5 h-3.5 text-white" />
                  <span>Session Access Role</span>
                </div>
                <div className="text-xl font-bold text-[var(--admin-text)] mt-1">
                  {adminRole}
                </div>
                <span className="text-[11px] font-mono text-emerald-400 mt-2 block">
                  {adminRole === 'Super Administrator' ? '● Full Read & Write Privileges Active' : '● Read-Only Security Auditor Mode'}
                </span>
              </div>

              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--admin-muted)] uppercase mb-1">
                  <KeyRound className="w-3.5 h-3.5 text-white" />
                  <span>Multi-factor authentication</span>
                </div>
                <div className="text-xl font-bold text-[var(--admin-text)] mt-1">
                  Not enabled
                </div>
                <span className="text-[11px] font-mono text-[var(--admin-muted)] mt-2 block">
                  Supabase MFA enrollment is not implemented in this project
                </span>
              </div>

              <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none shadow-none">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--admin-muted)] uppercase mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Anti-Brute Force Shield</span>
                </div>
                <div className="text-xl font-bold text-[var(--admin-text)] mt-1">
                  Client-side CAPTCHA
                </div>
                <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 mt-2 block">
                  Not a server-side bot or brute-force control
                </span>
              </div>
            </div>

            {/* Whitelisted Administrative Credentials Card */}
            <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] space-y-3 rounded-none shadow-none">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--admin-text)] font-bold">
                  Administrative Access Policies &amp; Whitelist
                </h3>
                <span className="px-2 py-0.5 bg-neutral-800 text-neutral-200 text-[10px] font-mono font-bold border border-[var(--admin-border)] rounded-none">
                  POLICY ENFORCED
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-[var(--admin-muted)]">
                <div className="p-3 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-none">
                  <span className="text-[var(--admin-text)] block mb-0.5 font-bold">Super Admin Contact:</span>
                  <span className="text-[var(--admin-text)]">gowthampandiyan7@gmail.com</span>
                </div>
                <div className="p-3 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-none">
                  <span className="text-[var(--admin-text)] block mb-0.5 font-bold">Session Security Protocol:</span>
                  <span className="text-[var(--admin-text)]">Supabase Auth session + database role check + RLS</span>
                </div>
              </div>
            </div>

            {/* Live Security Audit Log Stream */}
            <div className="p-6 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-none">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--admin-border)]">
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--admin-text)] font-bold">
                    Security Audit Trail &amp; Telemetry
                  </h3>
                  <span className="text-[11px] font-mono text-[var(--admin-muted)]">
                    Temporary activity notes for this page session; not a persistent server audit trail
                  </span>
                </div>

                <span className="text-[10px] font-mono text-[var(--admin-muted)]">No server-side audit log connected</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-[var(--admin-border)] text-[var(--admin-muted)]">
                      <th className="pb-2">TIMESTAMP</th>
                      <th className="pb-2">EVENT DESCRIPTION</th>
                      <th className="pb-2">STATUS</th>
                      <th className="pb-2">CLIENT ORIGIN</th>
                      <th className="pb-2">ROLE CONTEXT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262624]">
                    {securityLogs.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-[var(--admin-muted)]">No activity recorded in this page session yet.</td></tr>}
                    {securityLogs.map((log) => (
                      <tr key={log.id} className="text-[var(--admin-text)]">
                        <td className="py-2.5 text-[var(--admin-muted)] whitespace-nowrap">
                          {log.timestamp}
                        </td>
                        <td className="py-2.5 font-semibold">
                          {log.event}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-none text-[10px] font-bold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                : log.status === 'WARNING'
                                ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-[var(--admin-muted)]">
                          {log.ip}
                        </td>
                        <td className="py-2.5 text-[var(--admin-muted)]">
                          {log.role}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PROJECT MODAL - Dark Console Theme */}
      <AnimatePresence>
        {isProjectModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl bg-[var(--admin-card)] p-6 md:p-8 border border-[var(--admin-border)] text-[var(--admin-text)] max-h-[90vh] overflow-y-auto rounded-none shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[var(--admin-border)]">
                <h3 className="font-bold text-base uppercase text-[var(--admin-text)]">
                  {editingProjectId ? 'Edit Project' : 'Add New Project'}
                </h3>
                <button
                  onClick={() => setIsProjectModalOpen(false)}
                  className="p-1 text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProject} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      Category
                    </label>
                    <select
                      value={projectForm.category}
                      onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    >
                      <option value="Data">Data Analytics &amp; BI</option>
                      <option value="Web">Web Development</option>
                      <option value="UI / UX">UI / UX &amp; Tools</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={projectForm.display_order}
                      onChange={(e) => setProjectForm({ ...projectForm, display_order: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    />
                  </div>
                </div>

                {/* File Upload Section for Project Images, Videos, Docs, and PDFs */}
                <div className="pt-2">
                  <AdminFileUpload
                    files={projectForm.files || []}
                    onChange={(newFiles) => {
                      const firstImage = newFiles.find((f) => f.type === 'image');
                      setProjectForm({
                        ...projectForm,
                        files: newFiles,
                        image_url: firstImage ? firstImage.url : projectForm.image_url,
                      });
                    }}
                    title="Project Files, Media & Documents"
                    description="Upload project images, demo videos, documentation PDFs, and spreadsheets (replaces raw URL inputs)"
                    itemTypeLabel="Project"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={projectForm.description}
                    onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Technologies (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={projectForm.technologies}
                    onChange={(e) => setProjectForm({ ...projectForm, technologies: e.target.value })}
                    placeholder="SQL, Power BI, Advanced Excel, React"
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      value={projectForm.github_url}
                      onChange={(e) => setProjectForm({ ...projectForm, github_url: e.target.value })}
                      placeholder="https://github.com/..."
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      Live URL
                    </label>
                    <input
                      type="url"
                      value={projectForm.live_url}
                      onChange={(e) => setProjectForm({ ...projectForm, live_url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isFeatured"
                    checked={projectForm.is_featured}
                    onChange={(e) => setProjectForm({ ...projectForm, is_featured: e.target.checked })}
                    className="accent-white"
                  />
                  <label htmlFor="isFeatured" className="text-xs font-mono uppercase text-[var(--admin-text)]">
                    Set as Featured Project
                  </label>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(false)}
                    className="px-4 py-2 text-xs font-mono uppercase border border-[var(--admin-border)] rounded-none text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-text)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] transition-all shadow-sm"
                  >
                    Save Project
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SKILL MODAL - Dark Console Theme */}
      <AnimatePresence>
        {isSkillModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-[var(--admin-card)] p-6 border border-[var(--admin-border)] text-[var(--admin-text)] max-h-[90vh] overflow-y-auto rounded-none shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--admin-border)]">
                <h3 className="font-bold text-sm uppercase text-[var(--admin-text)]">
                  {editingSkillId ? 'Edit Skill' : 'Add Skill'}
                </h3>
                <button onClick={() => setIsSkillModalOpen(false)} className="hover:text-[var(--admin-text)] text-[var(--admin-muted)]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveSkill} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Skill Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={skillForm.name}
                    onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Category
                  </label>
                  <select
                    value={skillForm.category}
                    onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  >
                    <option value="Data Analytics & BI">Data Analytics &amp; BI</option>
                    <option value="Web Development">Web Development</option>
                    <option value="UI / UX & Tools">UI / UX &amp; Tools</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      Proficiency Level
                    </label>
                    <select
                      value={skillForm.proficiency_level}
                      onChange={(e) => setSkillForm({ ...skillForm, proficiency_level: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    >
                      <option value="Core Expertise">Core Expertise</option>
                      <option value="Advanced">Advanced</option>
                      <option value="Proficient">Proficient</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Foundational">Foundational</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      Order
                    </label>
                    <input
                      type="number"
                      value={skillForm.display_order}
                      onChange={(e) => setSkillForm({ ...skillForm, display_order: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    />
                  </div>
                </div>

                {/* Optional Certifications Upload Section */}
                <div className="pt-2">
                  <AdminFileUpload
                    files={skillForm.files || []}
                    onChange={(newFiles) => setSkillForm({ ...skillForm, files: newFiles })}
                    title="Optional Certifications & Credentials"
                    description="Upload certificate PDFs, credentials, badges, or verification docs"
                    itemTypeLabel="Skill Certificate"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSkillModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-mono border border-[var(--admin-border)] rounded-none text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-text)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] transition-all shadow-sm"
                  >
                    Save Skill
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EXPERIENCE MODAL - Dark Console Theme */}
      <AnimatePresence>
        {isExpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-[var(--admin-card)] p-6 border border-[var(--admin-border)] text-[var(--admin-text)] max-h-[90vh] overflow-y-auto rounded-none shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--admin-border)]">
                <h3 className="font-bold text-sm uppercase text-[var(--admin-text)]">
                  {editingExpId ? 'Edit Experience' : 'Add Experience'}
                </h3>
                <button onClick={() => setIsExpModalOpen(false)} className="hover:text-[var(--admin-text)] text-[var(--admin-muted)]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveExp} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={expForm.job_title}
                    onChange={(e) => setExpForm({ ...expForm, job_title: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Company / Organization *
                  </label>
                  <input
                    type="text"
                    required
                    value={expForm.company}
                    onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      Start Date *
                    </label>
                    <input
                      type="text"
                      required
                      value={expForm.start_date}
                      onChange={(e) => setExpForm({ ...expForm, start_date: e.target.value })}
                      placeholder="e.g. 2024"
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                      End Date
                    </label>
                    <input
                      type="text"
                      value={expForm.end_date}
                      onChange={(e) => setExpForm({ ...expForm, end_date: e.target.value })}
                      placeholder="Present"
                      className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    1-Line Quick Work Headline
                  </label>
                  <input
                    type="text"
                    value={expForm.summary_headline}
                    onChange={(e) => setExpForm({ ...expForm, summary_headline: e.target.value })}
                    placeholder="e.g. Building PostgreSQL warehouses & executive Power BI dashboards."
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Background Image URL (optional, auto-blurred backdrop)
                  </label>
                  <input
                    type="text"
                    value={expForm.background_image}
                    onChange={(e) => setExpForm({ ...expForm, background_image: e.target.value })}
                    placeholder="/src/assets/images/exp_bi_analyst_bg_1795281654732.jpg"
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Description & Key Deliverables *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={expForm.description}
                    onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-[var(--admin-muted)] mb-1">
                    Skills Used (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={expForm.skills}
                    onChange={(e) => setExpForm({ ...expForm, skills: e.target.value })}
                    placeholder="SQL, Power BI, Advanced Excel, React, TypeScript"
                    className="w-full px-3 py-2 bg-[var(--admin-bg)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] focus:border-[#E54835] focus:outline-none rounded-none"
                  />
                </div>

                {/* Optional Deliverables & Experience Proof Upload */}
                <div className="pt-2">
                  <AdminFileUpload
                    files={expForm.files || []}
                    onChange={(newFiles) => setExpForm({ ...expForm, files: newFiles })}
                    title="Experience Deliverables & Documents"
                    description="Upload recommendation letters, case studies, project documentation or PDFs"
                    itemTypeLabel="Experience Deliverable"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsExpModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-mono border border-[var(--admin-border)] rounded-none text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:border-[var(--admin-text)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] transition-all shadow-sm"
                  >
                    Save Experience
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DEDICATED QUICK FILE MANAGER MODAL - Dark Console Theme */}
      <AnimatePresence>
        {activeFileModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl bg-[var(--admin-card)] p-6 md:p-8 border border-[var(--admin-border)] text-[var(--admin-text)] max-h-[90vh] overflow-y-auto rounded-none shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--admin-border)]">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--admin-muted)]">
                    Quick File &amp; Media Attachments
                  </span>
                  <h3 className="font-bold text-base uppercase text-[var(--admin-text)]">
                    {activeFileModal.title}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveFileModal(null)}
                  className="p-1 text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <AdminFileUpload
                files={activeFileModal.files || []}
                onChange={handleSaveQuickFiles}
                title={`Manage ${activeFileModal.type.toUpperCase()} Files`}
                description="Upload images, videos, documents, and PDFs (saved immediately)"
                itemTypeLabel={activeFileModal.type}
              />

              <div className="mt-6 pt-4 border-t border-[var(--admin-border)] flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveFileModal(null)}
                  className="px-5 py-2 text-xs font-bold uppercase rounded-none bg-[var(--admin-action-bg)] text-[var(--admin-action-text)] hover:bg-[var(--admin-action-hover)] transition-all shadow-sm"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
