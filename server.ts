import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface PortfolioContextPayload {
  owner?: {
    name?: string;
    title?: string;
    bio?: string;
    secondaryBio?: string;
    location?: string;
    email?: string;
    linkedin?: string;
    github?: string;
    status?: string;
  };
  projects?: Array<{
    title?: string;
    category?: string;
    description?: string;
    longDescription?: string;
    technologies?: string[];
    architecture?: string;
    metrics?: Array<{ label?: string; value?: string }>;
    keyFeatures?: string[];
  }>;
  experience?: Array<{
    company?: string;
    jobTitle?: string;
    startDate?: string;
    endDate?: string;
    description?: string;
    skills?: string[];
  }>;
  skills?: Array<{
    name?: string;
    category?: string;
    proficiencyLevel?: string;
  }>;
}

const DEFAULT_PORTFOLIO_SUMMARY = `
Owner: GOWTHAM PANDIYAN KANNAN — TAX & GST ANALYST / DATA ANALYST
Location: Chennai, Tamil Nadu, India
Email: gowthampandiyan7@gmail.com
Status: Open to Analyst and Business Intelligence Roles
Bio: Tax and GST professional with 5 years of professional experience, specializing in GST return work, GSTR-2B reconciliation, GSTR-1 and GSTR-3B responsibilities, Advanced Excel and management reporting.

Core responsibilities:
- GST return filing and review
- GSTR-2B reconciliation and discrepancy identification
- GSTR-1 and GSTR-3B responsibilities
- Tax data validation and exception reporting
- Advanced Excel reporting
- Power BI dashboards and management reporting

Skills:
- Core: GST, GSTR-2B, GSTR-1, GSTR-3B, Advanced Excel, data reconciliation, Power BI
- Developing: SQL and Python for data analysis

Experience:
1. Forte Management Services (Chennai) — Tax & GST Analyst (present):
   GST reporting, GSTR-2B reconciliation, GSTR-1 and GSTR-3B filing support, tax-data review, exception tracking and management reporting.
2. Client Technical & Digital Solutions — Tax / Data Reporting Professional (2022 – 2024):
   Worked with business and tax-related data, reconciled records and prepared structured Excel and reporting outputs.
`.trim();

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function formatPortfolioContext(context?: PortfolioContextPayload): string {
  if (!context || typeof context !== 'object') {
    return DEFAULT_PORTFOLIO_SUMMARY;
  }

  const sections: string[] = [];

  if (context.owner) {
    const o = context.owner;
    sections.push(
      [
        `Owner: ${sanitizeText(o.name, 120) || 'GOWTHAM PANDIYAN KANNAN'} — ${sanitizeText(o.title, 120) || 'DATA ANALYST'}`,
        o.location ? `Location: ${sanitizeText(o.location, 120)}` : '',
        o.email ? `Email: ${sanitizeText(o.email, 120)}` : '',
        o.status ? `Status: ${sanitizeText(o.status, 160)}` : '',
        o.bio ? `Bio: ${sanitizeText(o.bio, 500)}` : '',
        o.secondaryBio ? `Focus: ${sanitizeText(o.secondaryBio, 500)}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
  }

  if (Array.isArray(context.projects) && context.projects.length > 0) {
    const projLines = context.projects.slice(0, 15).map((p, idx) => {
      const techs = Array.isArray(p.technologies)
        ? p.technologies.map((t) => sanitizeText(t, 50)).filter(Boolean).join(', ')
        : '';
      const metrics = Array.isArray(p.metrics)
        ? p.metrics
            .map((m) => `${sanitizeText(m.label, 60)}: ${sanitizeText(m.value, 40)}`)
            .filter(Boolean)
            .join(' | ')
        : '';
      const features = Array.isArray(p.keyFeatures)
        ? p.keyFeatures.slice(0, 4).map((f) => sanitizeText(f, 160)).filter(Boolean).join('; ')
        : '';
      return [
        `${idx + 1}. ${sanitizeText(p.title, 150)} (${sanitizeText(p.category, 60)})`,
        `   Summary: ${sanitizeText(p.longDescription || p.description, 500)}`,
        techs ? `   Technologies: ${techs}` : '',
        p.architecture ? `   Architecture: ${sanitizeText(p.architecture, 300)}` : '',
        metrics ? `   Metrics: ${metrics}` : '',
        features ? `   Key Features: ${features}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    });
    sections.push(`Projects:\n${projLines.join('\n')}`);
  }

  if (Array.isArray(context.experience) && context.experience.length > 0) {
    const expLines = context.experience.slice(0, 10).map((e, idx) => {
      const skills = Array.isArray(e.skills)
        ? e.skills.map((s) => sanitizeText(s, 50)).filter(Boolean).join(', ')
        : '';
      return [
        `${idx + 1}. ${sanitizeText(e.jobTitle, 120)} at ${sanitizeText(e.company, 120)} (${sanitizeText(e.startDate, 40)} – ${sanitizeText(e.endDate, 40)})`,
        `   Details: ${sanitizeText(e.description, 500)}`,
        skills ? `   Skills: ${skills}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    });
    sections.push(`Experience:\n${expLines.join('\n')}`);
  }

  if (Array.isArray(context.skills) && context.skills.length > 0) {
    const grouped: Record<string, string[]> = {};
    for (const skill of context.skills.slice(0, 40)) {
      const cat = sanitizeText(skill.category, 60) || 'General';
      const name = sanitizeText(skill.name, 100);
      if (!name) continue;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(
        skill.proficiencyLevel ? `${name} (${sanitizeText(skill.proficiencyLevel, 40)})` : name
      );
    }
    const skillLines = Object.entries(grouped).map(([cat, list]) => `- ${cat}: ${list.join(', ')}`);
    if (skillLines.length > 0) {
      sections.push(`Skills Inventory:\n${skillLines.join('\n')}`);
    }
  }

  return sections.length > 0 ? sections.join('\n\n') : DEFAULT_PORTFOLIO_SUMMARY;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));
  const allowedOrigins = new Set(
    [process.env.APP_URL, 'http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:3000']
      .filter((origin): origin is string => Boolean(origin))
      .map((origin) => origin.replace(/\/$/, ''))
  );
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) {
        callback(null, true);
      } else {
        callback(new Error('Origin is not allowed by CORS.'));
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 600,
  }));
  app.use(express.json({ limit: '256kb' }));

  const chatRateLimit = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many chat requests. Please try again later.' },
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/admin-session', async (req: Request, res: Response) => {
    const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
    const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
    const authorization = req.headers.authorization;
    const accessToken = authorization?.startsWith('Bearer ') ? authorization.slice(7).trim() : '';

    if (!supabaseUrl || !supabaseAnonKey || !accessToken) {
      res.status(401).json({ error: 'Admin session unavailable.' });
      return;
    }

    try {
      const serverSupabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${accessToken}` } },
      });
      const { data: userData, error: userError } = await serverSupabase.auth.getUser(accessToken);
      if (userError || !userData.user) {
        res.status(401).json({ error: 'Invalid or expired session.' });
        return;
      }
      const { data: isAdmin, error: roleError } = await serverSupabase.rpc('is_portfolio_admin');
      if (roleError || isAdmin !== true) {
        res.status(403).json({ error: 'Administrator authorization required.' });
        return;
      }
      res.json({
        authenticated: true,
        email: userData.user.email,
      });
    } catch {
      res.status(502).json({ error: 'Unable to verify administrator session.' });
    }
  });

  const contactNotificationRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many contact notifications. Please try again later.' },
  });

  app.post('/api/contact-notification', contactNotificationRateLimit, async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.RESEND_API_KEY?.trim();
      const to = process.env.CONTACT_NOTIFICATION_EMAIL?.trim() || 'gowthampandiyan7@gmail.com';
      const from = process.env.CONTACT_FROM_EMAIL?.trim();

      if (!apiKey || !from) {
        res.status(503).json({ error: 'Email notifications are not configured.' });
        return;
      }

      const name = sanitizeText(req.body?.name, 120);
      const email = sanitizeText(req.body?.email, 254);
      const subject = sanitizeText(req.body?.subject, 200) || 'Portfolio inquiry';
      const message = sanitizeText(req.body?.message, 5000);
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
        res.status(400).json({ error: 'Please provide a valid contact inquiry.' });
        return;
      }

      const escapeHtml = (value: string) =>
        value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: email,
          subject: `New portfolio inquiry: ${subject}`,
          html: `<h2>New portfolio inquiry</h2><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Subject:</strong> ${escapeHtml(subject)}</p><p><strong>Message:</strong></p><p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
          text: `New portfolio inquiry\\n\\nName: ${name}\\nEmail: ${email}\\nSubject: ${subject}\\n\\nMessage:\\n${message}`,
        }),
      });

      if (!emailResponse.ok) {
        console.error('[contact-notification] Email provider rejected the notification:', emailResponse.status);
        res.status(502).json({ error: 'Email notification could not be sent.' });
        return;
      }

      res.json({ ok: true });
    } catch {
      console.error('[contact-notification] Notification request failed.');
      res.status(502).json({ error: 'Email notification could not be sent.' });
    }
  });

  app.post('/api/chat', chatRateLimit, async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        messages?: unknown;
        portfolioContext?: PortfolioContextPayload;
      };

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Please provide at least one chat message.' });
        return;
      }

      const cleanedMessages: ChatMessageInput[] = body.messages
        .slice(-12)
        .filter((item): item is ChatMessageInput => {
          if (!item || typeof item !== 'object') return false;
          const record = item as Record<string, unknown>;
          return (
            (record.role === 'user' || record.role === 'assistant') &&
            typeof record.content === 'string' &&
            record.content.trim().length > 0
          );
        })
        .map((item) => ({
          role: item.role,
          content: item.content.trim().slice(0, 2000),
        }));

      // Gemini conversation history should begin with a user turn
      while (cleanedMessages.length > 0 && cleanedMessages[0].role !== 'user') {
        cleanedMessages.shift();
      }

      if (cleanedMessages.length === 0) {
        res.status(400).json({ error: 'Please enter a valid question.' });
        return;
      }

      const portfolioSummary = formatPortfolioContext(body.portfolioContext);

      const systemInstruction = [
        'You are the concise, knowledgeable Portfolio Assistant for Gowtham Pandiyan Kannan (Data Analyst).',
        'Answer visitor questions clearly using ONLY the grounded portfolio facts below covering his projects, metrics, technical architecture, skills, work experience, and contact details.',
        'Formatting & Tone Guidelines:',
        '- Keep responses concise (typically 2 to 4 crisp sentences, or 2 to 4 short bullet points for multi-item answers).',
        '- Cite specific project names, technologies, and verified metrics from the portfolio when relevant.',
        '- Do not invent employers, certifications, tools, or metrics that are not present in the portfolio data.',
        '- If a visitor asks about something not covered in the portfolio, briefly state that it is not listed and invite them to reach out via the Contact page or email.',
        '',
        'PORTFOLIO KNOWLEDGE BASE:',
        portfolioSummary,
      ].join('\n');

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const contents = cleanedMessages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      }));

      // Primary model with automatic free-tier fallback during high-demand (503/429) spikes
      const modelCandidates = ['gemini-2.5-flash', 'gemini-2.0-flash'] as const;
      let responseText: string | undefined;
      let lastError: unknown;

      for (const modelName of modelCandidates) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
            },
          });
          responseText = response.text?.trim();
          lastError = undefined;
          break;
        } catch (err: unknown) {
          lastError = err;
          const errStatus = (err as { status?: number })?.status;
          const errMessage = (err as { message?: string })?.message || '';
          const isTransientOrUnavailable =
            errStatus === 503 ||
            errStatus === 429 ||
            errStatus === 404 ||
            errMessage.includes('503') ||
            errMessage.includes('UNAVAILABLE') ||
            errMessage.includes('RESOURCE_EXHAUSTED');
          if (isTransientOrUnavailable) {
            console.warn(`[/api/chat] ${modelName} unavailable (${errStatus ?? 'unknown'}), trying fallback...`);
            continue;
          }
          break;
        }
      }

      if (lastError) {
        throw lastError;
      }

      if (!responseText) {
        res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply: responseText });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 ? errObj.status : 500;
      let message =
        typeof errObj?.message === 'string' && errObj.message.length > 0
          ? errObj.message
          : 'Failed to generate a response from Gemini.';

      // Extract clean human-readable message if the SDK wrapped JSON inside error.message
      if (message.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(message) as { error?: { message?: string }; message?: string };
          message = parsed?.error?.message || parsed?.message || message;
        } catch {
          // Keep original message if not valid JSON
        }
      }

      console.error('[/api/chat] Request failed with status:', status);
      res.status(status >= 400 && status < 500 ? status : 502).json({
        error: 'Unable to generate a response right now. Please try again later.',
      });
    }
  });

  // Never let unmatched /api/* requests fall through to Vite/SPA index.html (status 200 HTML)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
