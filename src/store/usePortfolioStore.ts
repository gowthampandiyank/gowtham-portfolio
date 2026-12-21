import { create } from 'zustand';
import {
  Project,
  SkillItem,
  ExperienceItem,
  ContactMessage,
  SiteSettings,
  UserAccount,
  SecuritySession,
  UserRole,
  PermissionSettings,
} from '../types';
import {
  initialProjects,
  initialSkills,
  initialExperience,
  initialSiteSettings,
} from '../data/initialData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface CursorState {
  label: string;
  active: boolean;
  type: 'default' | 'view' | 'open' | 'explore' | 'contact' | 'magnetic';
}

interface PortfolioState {
  settings: SiteSettings;
  projects: Project[];
  skills: SkillItem[];
  experience: ExperienceItem[];
  messages: ContactMessage[];
  theme: 'light' | 'dark';
  cursor: CursorState;

  // Security & Authentication State
  isAdminAuthenticated: boolean;
  adminEmail: string | null;
  currentUser: UserAccount | null;
  activeSession: SecuritySession | null;
  isSecurityModalOpen: boolean;
  securityModalMode: 'login' | 'register' | 'forgot_password' | 'admin_reset' | 'otp_verify' | 'session_info';
  otpPendingEmail: string | null;
  lastOtpGenerated: string | null;
  loginSecurityAlert: string | null;
  emailVerificationNotification: string | null;
  registeredUsers: UserAccount[];

  // Actions
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setCursor: (cursor: Partial<CursorState>) => void;
  resetCursor: () => void;

  // Data Sync
  fetchData: () => Promise<void>;

  // Site Settings
  updateSettings: (newSettings: Partial<SiteSettings>) => Promise<boolean>;

  // Projects
  addProject: (project: Omit<Project, 'id' | 'created_at'>) => Promise<boolean>;
  updateProject: (id: string, project: Partial<Project>) => Promise<boolean>;
  deleteProject: (id: string) => Promise<boolean>;

  // Skills
  addSkill: (skill: Omit<SkillItem, 'id'>) => Promise<boolean>;
  updateSkill: (id: string, skill: Partial<SkillItem>) => Promise<boolean>;
  deleteSkill: (id: string) => Promise<boolean>;

  // Experience
  addExperience: (exp: Omit<ExperienceItem, 'id'>) => Promise<boolean>;
  updateExperience: (id: string, exp: Partial<ExperienceItem>) => Promise<boolean>;
  deleteExperience: (id: string) => Promise<boolean>;

  // Messages
  submitMessage: (message: Omit<ContactMessage, 'id' | 'created_at' | 'is_read'>) => Promise<{ saved: boolean; emailSent: boolean }>;
  markMessageRead: (id: string) => Promise<boolean>;
  deleteMessage: (id: string) => Promise<boolean>;

  // Security, RBAC & Auth System
  openSecurityModal: (mode?: 'login' | 'register' | 'forgot_password' | 'admin_reset' | 'otp_verify' | 'session_info') => void;
  closeSecurityModal: () => void;
  loginUser: (email: string, password: string, role?: UserRole) => Promise<{ success: boolean; requiresOtp?: boolean; error?: string }>;
  verifyOtpCode: (code: string) => Promise<{ success: boolean; error?: string }>;
  resendOtpCode: () => string;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  completePasswordReset: (email: string, newPassword: string, otpCode: string) => Promise<{ success: boolean; error?: string }>;
  adminResetUserPassword: (targetEmail: string, newTempPassword: string) => Promise<{ success: boolean; error?: string }>;
  verifyUserEmail: (email?: string) => Promise<boolean>;
  clearSecurityAlert: () => void;
  setAdminAuth: (authenticated: boolean, email?: string | null) => void;
  checkSupabaseAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

// Local storage keys for state persistence
const STORAGE_KEYS = {
  SETTINGS: 'gp_portfolio_settings_v6',
  PROJECTS: 'gp_portfolio_projects_v6',
  SKILLS: 'gp_portfolio_skills_v6',
  EXPERIENCE: 'gp_portfolio_experience_v6',
  MESSAGES: 'gp_portfolio_messages_v6',
  THEME: 'gp_portfolio_theme_v1',
  AUTH: 'gp_portfolio_auth_v2',
  USERS: 'gp_portfolio_users_v2',
  SESSION: 'gp_portfolio_session_v2',
};

const getStored = <T>(key: string, fallback: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
};

const getInitialTheme = (): 'light' | 'dark' => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed === 'dark' || parsed === 'light') return parsed;
    }
  } catch {
    // Fall through to the operating-system preference when storage is unavailable.
  }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const setStored = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
};

export const usePortfolioStore = create<PortfolioState>((set, get) => {

  return {
    settings: getStored(STORAGE_KEYS.SETTINGS, initialSiteSettings),
    projects: getStored(STORAGE_KEYS.PROJECTS, initialProjects),
    skills: getStored(STORAGE_KEYS.SKILLS, initialSkills),
    experience: getStored(STORAGE_KEYS.EXPERIENCE, initialExperience),
    // Contact inquiries are private admin data; never hydrate or persist them in browser storage.
    messages: [],
    theme: getInitialTheme(),
    cursor: { label: '', active: false, type: 'default' },

    // Authentication is always revalidated against Supabase; browser storage is never trusted.
    isAdminAuthenticated: false,
    adminEmail: null,
    currentUser: null,
    activeSession: null,
    isSecurityModalOpen: false,
    securityModalMode: 'login',
    otpPendingEmail: null,
    lastOtpGenerated: null,
    loginSecurityAlert: null,
    emailVerificationNotification: null,
    registeredUsers: [],

    setTheme: (theme) => {
      set({ theme });
      setStored(STORAGE_KEYS.THEME, theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
      }
    },

    toggleTheme: () => {
      const nextTheme = get().theme === 'light' ? 'dark' : 'light';
      get().setTheme(nextTheme);
    },

    setCursor: (cursorUpdate) => {
      set((state) => ({
        cursor: { ...state.cursor, ...cursorUpdate, active: true },
      }));
    },

    resetCursor: () => {
      set({
        cursor: { label: '', active: false, type: 'default' },
      });
    },

    fetchData: async () => {
      if (!isSupabaseConfigured() || !supabase) {
        return;
      }

      try {
        const [settingsResult, skillsResult, projectsResult, experienceResult] = await Promise.all([
          supabase.from('site_settings').select('*').single(),
          supabase.from('skills').select('*').order('display_order', { ascending: true }),
          supabase.from('projects').select('*').order('display_order', { ascending: true }),
          supabase.from('experience').select('*').order('display_order', { ascending: true }),
        ]);
        const settingsData = settingsResult.data;
        if (settingsData) {
          set({ settings: settingsData });
          setStored(STORAGE_KEYS.SETTINGS, settingsData);
        }

        const skillsData = skillsResult.data;
        if (skillsData && skillsData.length > 0) {
          set({ skills: skillsData });
          setStored(STORAGE_KEYS.SKILLS, skillsData);
        }

        const projectsData = projectsResult.data;
        if (projectsData && projectsData.length > 0) {
          set({ projects: projectsData });
          setStored(STORAGE_KEYS.PROJECTS, projectsData);
        }

        const expData = experienceResult.data;
        if (expData && expData.length > 0) {
          set({ experience: expData });
          setStored(STORAGE_KEYS.EXPERIENCE, expData);
        }

        if (get().isAdminAuthenticated) {
          const { data: msgData } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
          if (msgData) {
            set({ messages: msgData });
          }
        }
      } catch (err) {
        console.warn('Supabase sync skipped/offline:', err);
      }
    },

    updateSettings: async (newSettings) => {
      const updated = { ...get().settings, ...newSettings };
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase
          .from('site_settings')
          .upsert({ id: 'primary', ...updated, updated_at: new Date().toISOString() })
          .select('id')
          .single();
        if (error || !data) {
          console.error('Supabase settings update error:', error?.message || 'No updated row returned.');
          return false;
        }
      }
      set({ settings: updated });
      setStored(STORAGE_KEYS.SETTINGS, updated);
      return true;
    },

    addProject: async (projectData) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase
          .from('projects')
          .insert([projectData])
          .select()
          .single();
        if (error || !data) {
          console.error('Supabase add project error:', error?.message || 'No project returned.');
          return false;
        }
        const updated = [...get().projects, data as Project];
        set({ projects: updated });
        setStored(STORAGE_KEYS.PROJECTS, updated);
        return true;
      }

      const newProj: Project = {
        ...projectData,
        id: 'proj-' + Date.now(),
        created_at: new Date().toISOString().split('T')[0],
      } as Project;
      const updated = [...get().projects, newProj];
      set({ projects: updated });
      setStored(STORAGE_KEYS.PROJECTS, updated);
      return true;
    },

    updateProject: async (id, projectUpdate) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('projects').update(projectUpdate).eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase update project error:', error?.message || 'No authorised project row was updated.');
          return false;
        }
      }
      const updated = get().projects.map((p) => (p.id === id ? { ...p, ...projectUpdate } : p));
      set({ projects: updated });
      setStored(STORAGE_KEYS.PROJECTS, updated);
      return true;
    },

    deleteProject: async (id) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('projects').delete().eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase delete project error:', error?.message || 'No authorised project row was deleted.');
          return false;
        }
      }
      const updated = get().projects.filter((p) => p.id !== id);
      set({ projects: updated });
      setStored(STORAGE_KEYS.PROJECTS, updated);
      return true;
    },

    addSkill: async (skillData) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase
          .from('skills')
          .insert([skillData])
          .select()
          .single();
        if (error || !data) {
          console.error('Supabase add skill error:', error?.message || 'No skill returned.');
          return false;
        }
        const updated = [...get().skills, data as SkillItem];
        set({ skills: updated });
        setStored(STORAGE_KEYS.SKILLS, updated);
        return true;
      }

      const newSkill: SkillItem = {
        ...skillData,
        id: 'skill-' + Date.now(),
      };
      const updated = [...get().skills, newSkill];
      set({ skills: updated });
      setStored(STORAGE_KEYS.SKILLS, updated);
      return true;
    },

    updateSkill: async (id, skillUpdate) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('skills').update(skillUpdate).eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase update skill error:', error?.message || 'No authorised skill row was updated.');
          return false;
        }
      }
      const updated = get().skills.map((s) => (s.id === id ? { ...s, ...skillUpdate } : s));
      set({ skills: updated });
      setStored(STORAGE_KEYS.SKILLS, updated);
      return true;
    },

    deleteSkill: async (id) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('skills').delete().eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase delete skill error:', error?.message || 'No authorised skill row was deleted.');
          return false;
        }
      }
      const updated = get().skills.filter((s) => s.id !== id);
      set({ skills: updated });
      setStored(STORAGE_KEYS.SKILLS, updated);
      return true;
    },

    addExperience: async (expData) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase
          .from('experience')
          .insert([expData])
          .select()
          .single();
        if (error || !data) {
          console.error('Supabase add experience error:', error?.message || 'No experience returned.');
          return false;
        }
        const updated = [...get().experience, data as ExperienceItem];
        set({ experience: updated });
        setStored(STORAGE_KEYS.EXPERIENCE, updated);
        return true;
      }

      const newExp: ExperienceItem = {
        ...expData,
        id: 'exp-' + Date.now(),
      };
      const updated = [...get().experience, newExp];
      set({ experience: updated });
      setStored(STORAGE_KEYS.EXPERIENCE, updated);
      return true;
    },

    updateExperience: async (id, expUpdate) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('experience').update(expUpdate).eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase update experience error:', error?.message || 'No authorised experience row was updated.');
          return false;
        }
      }
      const updated = get().experience.map((e) => (e.id === id ? { ...e, ...expUpdate } : e));
      set({ experience: updated });
      setStored(STORAGE_KEYS.EXPERIENCE, updated);
      return true;
    },

    deleteExperience: async (id) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('experience').delete().eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase delete experience error:', error?.message || 'No authorised experience row was deleted.');
          return false;
        }
      }
      const updated = get().experience.filter((e) => e.id !== id);
      set({ experience: updated });
      setStored(STORAGE_KEYS.EXPERIENCE, updated);
      return true;
    },

    submitMessage: async (msgData) => {
      const payload = {
        name: msgData.name.trim().slice(0, 120),
        email: msgData.email.trim().slice(0, 254),
        subject: msgData.subject.trim().slice(0, 200),
        message: msgData.message.trim().slice(0, 10000),
      };

      if (isSupabaseConfigured() && supabase) {
        // Public visitors may INSERT contact messages but intentionally cannot SELECT
        // them under RLS. Do not chain .select().single() onto this public insert.
        const { error } = await supabase
          .from('contact_messages')
          .insert([payload]);
        if (error) {
          console.error('Contact submission rejected by the server:', error.message);
          return { saved: false, emailSent: false };
        }

        // The database insert is authoritative. Email notification runs separately
        // through a Supabase Edge Function and never uses a browser-visible SMTP secret.
        let notificationError: Error | null = null;
        try {
          const result = await supabase.functions.invoke('contact-notification', {
            body: payload,
          });
          notificationError = result.error;
        } catch (error) {
          notificationError = error instanceof Error ? error : new Error('Email notification request failed.');
        }
        if (notificationError) {
          console.warn('Inquiry saved in Supabase, but its email notification failed:', notificationError.message);
          return { saved: true, emailSent: false };
        }
        return { saved: true, emailSent: true };
      }

      return { saved: false, emailSent: false };
    },

    markMessageRead: async (id) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('contact_messages').update({ is_read: true }).eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase mark read error:', error?.message || 'No authorised message row was updated.');
          return false;
        }
      }
      const updated = get().messages.map((m) => (m.id === id ? { ...m, is_read: true } : m));
      set({ messages: updated });
      return true;
    },

    deleteMessage: async (id) => {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('contact_messages').delete().eq('id', id).select('id').maybeSingle();
        if (error || !data) {
          console.error('Supabase delete message error:', error?.message || 'No authorised message row was deleted.');
          return false;
        }
      }
      const updated = get().messages.filter((m) => m.id !== id);
      set({ messages: updated });
      return true;
    },

    // Security Modal & Session Controls
    openSecurityModal: (mode = 'login') => {
      set({ isSecurityModalOpen: true, securityModalMode: mode });
    },

    closeSecurityModal: () => {
      set({ isSecurityModalOpen: false });
    },

    loginUser: async (email, password) => {
      if (!supabase) {
        return { success: false, error: 'Administrator sign-in is unavailable until Supabase is configured.' };
      }

      const normalizedEmail = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error || !data.user) {
        return { success: false, error: 'Invalid email or password.' };
      }

      const { data: isAdmin, error: roleError } = await supabase.rpc('is_portfolio_admin');
      if (roleError || isAdmin !== true) {
        await supabase.auth.signOut();
        return { success: false, error: 'This account is not authorized for the administrator console.' };
      }


      const user: UserAccount = {
        id: data.user.id,
        email: data.user.email || normalizedEmail,
        name: data.user.user_metadata?.full_name || data.user.email || normalizedEmail,
        role: 'admin',
        is_verified: Boolean(data.user.email_confirmed_at),
        created_at: data.user.created_at,
      };

      set({
        currentUser: user,
        activeSession: null,
        isAdminAuthenticated: true,
        adminEmail: user.email,
        isSecurityModalOpen: false,
        otpPendingEmail: null,
        lastOtpGenerated: null,
      });
      return { success: true };
    },

    verifyOtpCode: async () => ({
      success: false,
      error: 'Locally generated OTPs are disabled. Use Supabase email authentication instead.',
    }),

    resendOtpCode: () => '',

    requestPasswordReset: async (email) => {
      if (!supabase) return { success: false, error: 'Password recovery is unavailable until Supabase is configured.' };
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== 'gowthampandiyan7@gmail.com') {
        return { success: false, error: 'Password recovery is restricted to the authorized administrator account.' };
      }
      const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
      const redirectTo = `${window.location.origin}${basePath}/admin`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo,
      });
      return error
        ? { success: false, error: `Supabase could not send the recovery email: ${error.message}` }
        : { success: true };
    },

    completePasswordReset: async (_email, newPassword) => {
      if (!supabase) return { success: false, error: 'Password recovery is unavailable until Supabase is configured.' };
      if (newPassword.length < 12) {
        return { success: false, error: 'Use a password with at least 12 characters.' };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return error
        ? { success: false, error: `Password update failed: ${error.message}` }
        : { success: true };
    },

    adminResetUserPassword: async () => ({
      success: false,
      error: 'Password overrides are disabled. Use Supabase password recovery.',
    }),

    verifyUserEmail: async () => false,

    clearSecurityAlert: () => {
      set({ loginSecurityAlert: null, emailVerificationNotification: null });
    },

    setAdminAuth: (authenticated, email = null) => {
      // This is presentation state only. Supabase RLS remains the authorization boundary.
      set({
        isAdminAuthenticated: authenticated,
        adminEmail: authenticated ? email : null,
      });
    },

    checkSupabaseAuth: async () => {
      if (!supabase) {
        set({ isAdminAuthenticated: false, adminEmail: null, currentUser: null, messages: [] });
        localStorage.removeItem(STORAGE_KEYS.MESSAGES);
        return;
      }

      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        const user = sessionData.session?.user;
        if (sessionError || !user) {
          set({ isAdminAuthenticated: false, adminEmail: null, currentUser: null, messages: [] });
          localStorage.removeItem(STORAGE_KEYS.MESSAGES);
          return;
        }

        const { data: isAdmin, error: roleError } = await supabase.rpc('is_portfolio_admin');
        if (roleError || isAdmin !== true) {
          await supabase.auth.signOut();
          set({ isAdminAuthenticated: false, adminEmail: null, currentUser: null, messages: [] });
          localStorage.removeItem(STORAGE_KEYS.MESSAGES);
          return;
        }


        const account: UserAccount = {
          id: user.id,
          email: user.email || '',
          name: user.user_metadata?.full_name || user.email || 'Administrator',
          role: 'admin',
          is_verified: Boolean(user.email_confirmed_at),
          created_at: user.created_at,
        };
        set({ isAdminAuthenticated: true, adminEmail: account.email, currentUser: account });
        // Fetch private inquiries only after the database-backed role check succeeds.
        await get().fetchData();
      } catch {
        set({ isAdminAuthenticated: false, adminEmail: null, currentUser: null, messages: [] });
        localStorage.removeItem(STORAGE_KEYS.MESSAGES);
      }
    },

    signOut: async () => {
      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase.auth.signOut();
        } catch (e) {
          console.warn('Sign out warning:', e);
        }
      }
      set({
        isAdminAuthenticated: false,
        adminEmail: null,
        currentUser: null,
        activeSession: null,
        messages: [],
        loginSecurityAlert: 'Signed out securely. Session destroyed.',
      });
      localStorage.removeItem(STORAGE_KEYS.AUTH);
      localStorage.removeItem(STORAGE_KEYS.USERS);
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      localStorage.removeItem(STORAGE_KEYS.MESSAGES);
    },
  };
});
