import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import {
  clearSessionCookie,
  extractSessionToken,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isSafeUrl,
  isValidEmail,
  requireAdminAuth,
  sanitizeText,
  SESSION_TTL_MS,
  setSessionCookie,
  validatePasswordStrength,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  createAdminSession,
  createContactMessage,
  createExperience,
  createInitialAdmin,
  createProject,
  createSkill,
  deleteAdminSession,
  deleteContactMessage,
  deleteExperience,
  deleteProject,
  deleteSkill,
  findAdminByEmail,
  getAdminCount,
  getAdminOverviewStats,
  getAdminSessionByTokenHash,
  getPortfolioData,
  listContactMessages,
  setContactMessageReadStatus,
  updateExperience,
  updatePortfolioProfile,
  updateProject,
  updateSkill,
} from './db.ts';
import { buildResumePdfBuffer } from './pdf.ts';

dotenv.config();

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a moment before trying again.',
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/portfolio', (_req, res) => {
    try {
      const data = getPortfolioData();
      res.json({ ok: true, data });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to load portfolio data.' });
    }
  });

  app.get('/api/github/projects', (_req, res) => {
    try {
      const data = getPortfolioData();
      res.json({ ok: true, projects: data.projects });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to load projects.' });
    }
  });

  app.get('/api/cv', (_req, res) => {
    try {
      const portfolio = getPortfolioData();
      const pdfBuffer = buildResumePdfBuffer(portfolio);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="Ali_Murtaza_CV.pdf"');
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.send(pdfBuffer);
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to generate CV PDF.' });
    }
  });

  app.post('/api/contact', rateLimit(15, 60_000), (req, res) => {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 254).toLowerCase();
    const subject = sanitizeText(req.body?.subject, 180);
    const message = sanitizeText(req.body?.message, 4000);

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (subject.length < 2) {
      res.status(400).json({ ok: false, error: 'Please provide a subject for your message.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ ok: false, error: 'Please write a message of at least 10 characters.' });
      return;
    }

    const id = `MSG-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const createdAt = new Date().toISOString();

    try {
      createContactMessage({
        id,
        name,
        email,
        subject,
        message,
        createdAt,
      });

      res.status(201).json({
        ok: true,
        id,
        deliveredVia: 'server-inbox',
        timestamp: createdAt,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to record your message.' });
    }
  });

  app.get('/api/admin/status', (req, res) => {
    try {
      const hasAdmin = getAdminCount() > 0;
      const { token } = extractSessionToken(req);
      if (!token) {
        res.json({ ok: true, hasAdmin, authenticated: false, admin: null });
        return;
      }
      const tokenHash = hashSessionToken(token);
      const session = getAdminSessionByTokenHash(tokenHash);
      if (!session) {
        res.json({ ok: true, hasAdmin, authenticated: false, admin: null });
        return;
      }
      res.json({
        ok: true,
        hasAdmin,
        authenticated: true,
        admin: session.admin,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to verify administrator status.' });
    }
  });

  app.post('/api/admin/register', rateLimit(10, 60_000), (req, res) => {
    try {
      if (getAdminCount() > 0) {
        res.status(403).json({
          ok: false,
          error: 'Admin registration is closed. An administrator account already exists.',
        });
        return;
      }

      const fullName = sanitizeText(req.body?.fullName, 100);
      const email = sanitizeText(req.body?.email, 254).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

      if (fullName.length < 2) {
        res.status(400).json({ ok: false, error: 'Full name must be at least 2 characters.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
        return;
      }
      const passwordError = validatePasswordStrength(password);
      if (passwordError) {
        res.status(400).json({ ok: false, error: passwordError });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ ok: false, error: 'Passwords do not match.' });
        return;
      }

      const passwordHash = hashPassword(password);
      createInitialAdmin(fullName, email, passwordHash);
      res.status(201).json({
        ok: true,
        message: 'Admin account registered successfully. Please log in to continue.',
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'ADMIN_ALREADY_EXISTS') {
        res.status(403).json({
          ok: false,
          error: 'Admin registration is closed. An administrator account already exists.',
        });
        return;
      }
      res.status(500).json({ ok: false, error: 'Failed to create admin account.' });
    }
  });

  app.post('/api/admin/login', rateLimit(15, 60_000), (req, res) => {
    try {
      if (getAdminCount() === 0) {
        res.status(403).json({
          ok: false,
          needsRegistration: true,
          error: 'No administrator account exists yet. Please complete initial admin registration first.',
        });
        return;
      }

      const email = sanitizeText(req.body?.email, 254).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!isValidEmail(email) || !password) {
        res.status(400).json({ ok: false, error: 'Please enter a valid email and password.' });
        return;
      }

      const admin = findAdminByEmail(email);
      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        res.status(401).json({ ok: false, error: 'Invalid email or password.' });
        return;
      }

      const rawToken = generateSessionToken();
      const tokenHash = hashSessionToken(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
      createAdminSession(tokenHash, admin.id, expiresAt);
      setSessionCookie(req, res, rawToken);

      res.json({
        ok: true,
        token: rawToken,
        admin: {
          id: admin.id,
          fullName: admin.fullName,
          email: admin.email,
          createdAt: admin.createdAt,
        },
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to sign in.' });
    }
  });

  app.post('/api/admin/logout', (req, res) => {
    const { token } = extractSessionToken(req);
    if (token) {
      deleteAdminSession(hashSessionToken(token));
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/admin/overview', requireAdminAuth, (_req: AuthenticatedRequest, res) => {
    try {
      const stats = getAdminOverviewStats();
      res.json({ ok: true, stats });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to load dashboard overview.' });
    }
  });

  app.get('/api/admin/messages', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const search = sanitizeText(req.query.search, 120);
    const statusParam = typeof req.query.status === 'string' ? req.query.status : 'all';
    const status = statusParam === 'read' || statusParam === 'unread' ? statusParam : 'all';
    try {
      const messages = listContactMessages(search, status);
      res.json({ ok: true, messages });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to load messages.' });
    }
  });

  app.patch('/api/admin/messages/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const isRead = Boolean(req.body?.isRead);
    const updated = setContactMessageReadStatus(id, isRead);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Message not found.' });
      return;
    }
    res.json({ ok: true, message: updated });
  });

  app.delete('/api/admin/messages/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 64);
    const deleted = deleteContactMessage(id);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.put('/api/admin/profile', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const name = sanitizeText(body.name, 100);
    const title = sanitizeText(body.title, 120);
    const email = sanitizeText(body.email, 254);
    const location = sanitizeText(body.location, 160);
    const whatsappDisplay = sanitizeText(body.whatsappDisplay, 60);
    const whatsappLink = sanitizeText(body.whatsappLink, 300);
    const githubUrl = sanitizeText(body.githubUrl, 300);
    const heroBio = sanitizeText(body.heroBio, 600);
    const aboutHeading = sanitizeText(body.aboutHeading, 120);
    const aboutParagraph1 = sanitizeText(body.aboutParagraph1, 1500);
    const aboutParagraph2 = sanitizeText(body.aboutParagraph2, 1500);

    if (name.length < 2 || title.length < 2) {
      res.status(400).json({ ok: false, error: 'Name and professional title are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ ok: false, error: 'Please provide a valid contact email address.' });
      return;
    }
    if (!isSafeUrl(whatsappLink) || !isSafeUrl(githubUrl)) {
      res.status(400).json({ ok: false, error: 'WhatsApp and GitHub URLs must start with http:// or https://.' });
      return;
    }
    if (!location || !whatsappDisplay || !heroBio || !aboutHeading || !aboutParagraph1) {
      res.status(400).json({ ok: false, error: 'All profile and about fields are required.' });
      return;
    }

    const profile = updatePortfolioProfile({
      name,
      title,
      email,
      location,
      whatsappDisplay,
      whatsappLink,
      githubUrl,
      heroBio,
      aboutHeading,
      aboutParagraph1,
      aboutParagraph2,
    });
    res.json({ ok: true, profile });
  });

  app.post('/api/admin/projects', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const title = sanitizeText(body.title, 140);
    const category = body.category === 'game' ? 'game' : body.category === 'website' ? 'website' : null;
    const repoOwner = sanitizeText(body.repoOwner, 80) || 'DotAliMurtaza';
    const repoName = sanitizeText(body.repoName, 100);
    const htmlUrl = sanitizeText(body.htmlUrl, 400);
    const homepageUrl = sanitizeText(body.homepageUrl, 400);
    const description = sanitizeText(body.description, 1000);
    const primaryLanguage = sanitizeText(body.primaryLanguage, 60) || 'TypeScript';
    const imageUrl = sanitizeText(body.imageUrl, 500) || '/src/assets/images/project_car_game_1794906899639.jpg';
    const stars = Math.max(0, Math.min(100000, Number(body.stars) || 0));
    const languages = Array.isArray(body.languages)
      ? body.languages.map((l: unknown) => sanitizeText(l, 40)).filter(Boolean).slice(0, 10)
      : [primaryLanguage];

    if (
      !title ||
      !category ||
      !description ||
      !isSafeUrl(htmlUrl) ||
      (homepageUrl && !isSafeUrl(homepageUrl)) ||
      !isSafeUrl(imageUrl, true)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Valid title, category, description, repository URL, and image URL are required.',
      });
      return;
    }

    const baseSlug =
      (repoName || title)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '') || `project-${Date.now()}`;
    const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;

    const project = createProject({
      slug,
      title,
      category,
      repoOwner,
      repoName: repoName || baseSlug,
      htmlUrl,
      homepageUrl: homepageUrl || htmlUrl,
      description,
      primaryLanguage,
      languages: languages.length > 0 ? languages : [primaryLanguage],
      stars,
      updatedAt: new Date().toISOString(),
      imageUrl,
    });
    res.status(201).json({ ok: true, project });
  });

  app.put('/api/admin/projects/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid project ID.' });
      return;
    }

    const body = req.body ?? {};
    const title = sanitizeText(body.title, 140);
    const category = body.category === 'game' ? 'game' : body.category === 'website' ? 'website' : null;
    const repoOwner = sanitizeText(body.repoOwner, 80);
    const repoName = sanitizeText(body.repoName, 100);
    const htmlUrl = sanitizeText(body.htmlUrl, 400);
    const homepageUrl = sanitizeText(body.homepageUrl, 400);
    const description = sanitizeText(body.description, 1000);
    const primaryLanguage = sanitizeText(body.primaryLanguage, 60);
    const imageUrl = sanitizeText(body.imageUrl, 500);
    const stars = Math.max(0, Math.min(100000, Number(body.stars) || 0));
    const languages = Array.isArray(body.languages)
      ? body.languages.map((l: unknown) => sanitizeText(l, 40)).filter(Boolean).slice(0, 10)
      : undefined;

    if (
      !title ||
      !category ||
      !description ||
      !isSafeUrl(htmlUrl) ||
      (homepageUrl && !isSafeUrl(homepageUrl)) ||
      !isSafeUrl(imageUrl, true)
    ) {
      res.status(400).json({ ok: false, error: 'Please provide valid project fields and URLs.' });
      return;
    }

    const updated = updateProject(id, {
      title,
      category,
      repoOwner: repoOwner || 'DotAliMurtaza',
      repoName: repoName || 'project',
      htmlUrl,
      homepageUrl: homepageUrl || htmlUrl,
      description,
      primaryLanguage: primaryLanguage || 'TypeScript',
      languages,
      stars,
      imageUrl,
    });
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }
    res.json({ ok: true, project: updated });
  });

  app.delete('/api/admin/projects/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid project ID.' });
      return;
    }
    if (!deleteProject(id)) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/skills', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const name = sanitizeText(body.name, 80);
    const category = sanitizeText(body.category, 80);
    const defaultLevel = Math.max(20, Math.min(100, Number(body.defaultLevel) || 80));
    const iconKey = sanitizeText(body.iconKey, 30) || 'ai';

    if (!name || !category) {
      res.status(400).json({ ok: false, error: 'Skill name and category are required.' });
      return;
    }

    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
    const skill = createSkill({ id, name, category, defaultLevel, iconKey });
    res.status(201).json({ ok: true, skill });
  });

  app.put('/api/admin/skills/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 80);
    const body = req.body ?? {};
    const name = sanitizeText(body.name, 80);
    const category = sanitizeText(body.category, 80);
    const defaultLevel = Math.max(20, Math.min(100, Number(body.defaultLevel) || 80));
    const iconKey = sanitizeText(body.iconKey, 30) || 'ai';

    if (!name || !category) {
      res.status(400).json({ ok: false, error: 'Skill name and category are required.' });
      return;
    }

    const updated = updateSkill(id, { name, category, defaultLevel, iconKey });
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Skill not found.' });
      return;
    }
    res.json({ ok: true, skill: updated });
  });

  app.delete('/api/admin/skills/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 80);
    if (!deleteSkill(id)) {
      res.status(404).json({ ok: false, error: 'Skill not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/experience', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const title = sanitizeText(body.title, 120);
    const focus = sanitizeText(body.focus, 140);
    const points = Array.isArray(body.points)
      ? body.points.map((p: unknown) => sanitizeText(p, 240)).filter(Boolean).slice(0, 10)
      : [];

    if (!title || !focus || points.length === 0) {
      res.status(400).json({ ok: false, error: 'Title, focus, and at least one highlight point are required.' });
      return;
    }

    const id = `exp-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const experience = createExperience({ id, title, focus, points });
    res.status(201).json({ ok: true, experience });
  });

  app.put('/api/admin/experience/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 80);
    const body = req.body ?? {};
    const title = sanitizeText(body.title, 120);
    const focus = sanitizeText(body.focus, 140);
    const points = Array.isArray(body.points)
      ? body.points.map((p: unknown) => sanitizeText(p, 240)).filter(Boolean).slice(0, 10)
      : [];

    if (!title || !focus || points.length === 0) {
      res.status(400).json({ ok: false, error: 'Title, focus, and at least one highlight point are required.' });
      return;
    }

    const updated = updateExperience(id, { title, focus, points });
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Experience item not found.' });
      return;
    }
    res.json({ ok: true, experience: updated });
  });

  app.delete('/api/admin/experience/:id', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const id = sanitizeText(req.params.id, 80);
    if (!deleteExperience(id)) {
      res.status(404).json({ ok: false, error: 'Experience item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  return app;
}
