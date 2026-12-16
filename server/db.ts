import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import {
  ABOUT_TECH_ITEMS,
  DEFAULT_EXPERIENCE,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SKILLS,
  TYPING_ROLES,
} from '../src/data/defaultPortfolio.ts';
import type {
  AdminOverviewStats,
  AdminUser,
  ContactMessage,
  PortfolioData,
  PortfolioExperience,
  PortfolioProfile,
  PortfolioProject,
  PortfolioSkill,
} from '../src/types/portfolio.ts';

function resolveDataDir(): string {
  const preferred = process.env.VERCEL
    ? path.join(os.tmpdir(), 'ali-murtaza-portfolio-data')
    : path.resolve(process.cwd(), 'data');
  try {
    fs.mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'ali-murtaza-portfolio-data');
    fs.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

const DATA_DIR = resolveDataDir();
const DB_PATH = path.join(DATA_DIR, 'portfolio.db');
const JSON_STORE_PATH = path.join(DATA_DIR, 'portfolio-store.json');

function loadSqliteCtor(): typeof DatabaseSyncType | null {
  try {
    const req = createRequire(import.meta.url);
    const sqliteMod = req('node:sqlite') as typeof import('node:sqlite');
    if (sqliteMod && typeof sqliteMod.DatabaseSync === 'function') {
      return sqliteMod.DatabaseSync;
    }
    return null;
  } catch {
    return null;
  }
}

interface StoreInterface {
  getAdminCount(): number;
  createInitialAdmin(fullName: string, email: string, passwordHash: string): AdminUser;
  findAdminByEmail(email: string): (AdminUser & { passwordHash: string }) | null;
  createAdminSession(tokenHash: string, adminId: number, expiresAtIso: string): void;
  getAdminSessionByTokenHash(tokenHash: string): { admin: AdminUser } | null;
  deleteAdminSession(tokenHash: string): void;
  getPortfolioData(): PortfolioData;
  updatePortfolioProfile(data: Partial<PortfolioProfile>): PortfolioProfile;
  createProject(proj: Omit<PortfolioProject, 'id'>): PortfolioProject;
  updateProject(id: number, proj: Partial<PortfolioProject>): PortfolioProject | null;
  deleteProject(id: number): boolean;
  createSkill(skill: PortfolioSkill): PortfolioSkill;
  updateSkill(id: string, skill: Partial<PortfolioSkill>): PortfolioSkill | null;
  deleteSkill(id: string): boolean;
  createExperience(exp: PortfolioExperience): PortfolioExperience;
  updateExperience(id: string, exp: Partial<PortfolioExperience>): PortfolioExperience | null;
  deleteExperience(id: string): boolean;
  createContactMessage(msg: Omit<ContactMessage, 'isRead'>): ContactMessage;
  listContactMessages(search?: string, status?: 'all' | 'read' | 'unread'): ContactMessage[];
  setContactMessageReadStatus(id: string, isRead: boolean): ContactMessage | null;
  deleteContactMessage(id: string): boolean;
  getAdminOverviewStats(): AdminOverviewStats;
}

function createSqliteStore(DatabaseSyncCtor: typeof DatabaseSyncType): StoreInterface {
  const db = new DatabaseSyncCtor(DB_PATH);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS portfolio_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      email TEXT NOT NULL,
      location TEXT NOT NULL,
      whatsapp_display TEXT NOT NULL,
      whatsapp_link TEXT NOT NULL,
      github_url TEXT NOT NULL,
      default_avatar_url TEXT NOT NULL,
      hero_bio TEXT NOT NULL,
      about_heading TEXT NOT NULL,
      about_paragraph_1 TEXT NOT NULL,
      about_paragraph_2 TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('game', 'website')),
      repo_owner TEXT NOT NULL,
      repo_name TEXT NOT NULL,
      requested_ref TEXT,
      html_url TEXT NOT NULL,
      homepage_url TEXT NOT NULL,
      description TEXT NOT NULL,
      primary_language TEXT NOT NULL,
      languages_json TEXT NOT NULL,
      stars INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS portfolio_skills (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      default_level INTEGER NOT NULL DEFAULT 80,
      icon_key TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS portfolio_experience (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      focus TEXT NOT NULL,
      points_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
  `);

  function seedInitialPortfolio(): void {
    const now = new Date().toISOString();

    const profileCount = db.prepare('SELECT COUNT(*) as count FROM portfolio_profile').get() as { count: number };
    if (profileCount.count === 0) {
      db.prepare(`
        INSERT INTO portfolio_profile (
          id, name, title, email, location, whatsapp_display, whatsapp_link,
          github_url, default_avatar_url, hero_bio, about_heading,
          about_paragraph_1, about_paragraph_2, updated_at
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        DEFAULT_PROFILE.name,
        DEFAULT_PROFILE.title,
        DEFAULT_PROFILE.email,
        DEFAULT_PROFILE.location,
        DEFAULT_PROFILE.whatsappDisplay,
        DEFAULT_PROFILE.whatsappLink,
        DEFAULT_PROFILE.githubUrl,
        DEFAULT_PROFILE.defaultAvatarUrl,
        DEFAULT_PROFILE.heroBio,
        DEFAULT_PROFILE.aboutHeading,
        DEFAULT_PROFILE.aboutParagraph1,
        DEFAULT_PROFILE.aboutParagraph2,
        now
      );
    }

    const projectCount = db.prepare('SELECT COUNT(*) as count FROM portfolio_projects').get() as { count: number };
    if (projectCount.count === 0) {
      const insertProj = db.prepare(`
        INSERT INTO portfolio_projects (
          slug, title, category, repo_owner, repo_name, requested_ref,
          html_url, homepage_url, description, primary_language,
          languages_json, stars, updated_at, image_url, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      DEFAULT_PROJECTS.forEach((p, idx) => {
        insertProj.run(
          p.slug,
          p.title,
          p.category,
          p.repoOwner,
          p.repoName,
          p.requestedRef ?? null,
          p.htmlUrl,
          p.homepageUrl,
          p.description,
          p.primaryLanguage,
          JSON.stringify(p.languages),
          p.stars,
          p.updatedAt,
          p.imageUrl,
          idx
        );
      });
    }

    const skillCount = db.prepare('SELECT COUNT(*) as count FROM portfolio_skills').get() as { count: number };
    if (skillCount.count === 0) {
      const insertSkill = db.prepare(`
        INSERT INTO portfolio_skills (id, name, category, default_level, icon_key, sort_order)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      DEFAULT_SKILLS.forEach((s, idx) => {
        insertSkill.run(s.id, s.name, s.category, s.defaultLevel, s.iconKey, idx);
      });
    }

    const expCount = db.prepare('SELECT COUNT(*) as count FROM portfolio_experience').get() as { count: number };
    if (expCount.count === 0) {
      const insertExp = db.prepare(`
        INSERT INTO portfolio_experience (id, title, focus, points_json, sort_order)
        VALUES (?, ?, ?, ?, ?)
      `);
      DEFAULT_EXPERIENCE.forEach((e, idx) => {
        insertExp.run(e.id, e.title, e.focus, JSON.stringify(e.points), idx);
      });
    }
  }

  seedInitialPortfolio();

  const store: StoreInterface = {
    getAdminCount(): number {
      const row = db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number };
      return row.count;
    },

    createInitialAdmin(fullName: string, email: string, passwordHash: string): AdminUser {
      const createdAt = new Date().toISOString();
      db.exec('BEGIN IMMEDIATE');
      try {
        const countRow = db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number };
        if (countRow.count > 0) {
          throw new Error('ADMIN_ALREADY_EXISTS');
        }
        const result = db
          .prepare('INSERT INTO admins (full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
          .run(fullName, email.toLowerCase(), passwordHash, createdAt);
        db.exec('COMMIT');
        return {
          id: Number(result.lastInsertRowid),
          fullName,
          email: email.toLowerCase(),
          createdAt,
        };
      } catch (err) {
        try {
          db.exec('ROLLBACK');
        } catch {
          // ignore rollback errors
        }
        throw err;
      }
    },

    findAdminByEmail(email: string): (AdminUser & { passwordHash: string }) | null {
      const row = db
        .prepare('SELECT id, full_name, email, password_hash, created_at FROM admins WHERE email = ?')
        .get(email.toLowerCase()) as
        | { id: number; full_name: string; email: string; password_hash: string; created_at: string }
        | undefined;
      if (!row) return null;
      return {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        passwordHash: row.password_hash,
        createdAt: row.created_at,
      };
    },

    createAdminSession(tokenHash: string, adminId: number, expiresAtIso: string): void {
      const now = new Date().toISOString();
      db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(now);
      db.prepare('INSERT INTO admin_sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
        tokenHash,
        adminId,
        expiresAtIso,
        now
      );
    },

    getAdminSessionByTokenHash(tokenHash: string): { admin: AdminUser } | null {
      const now = new Date().toISOString();
      const row = db
        .prepare(`
          SELECT a.id, a.full_name, a.email, a.created_at, s.expires_at
          FROM admin_sessions s
          JOIN admins a ON a.id = s.admin_id
          WHERE s.token_hash = ? AND s.expires_at > ?
        `)
        .get(tokenHash, now) as
        | { id: number; full_name: string; email: string; created_at: string; expires_at: string }
        | undefined;
      if (!row) return null;
      return {
        admin: {
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          createdAt: row.created_at,
        },
      };
    },

    deleteAdminSession(tokenHash: string): void {
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    },

    getPortfolioData(): PortfolioData {
      const profileRow = db.prepare('SELECT * FROM portfolio_profile WHERE id = 1').get() as Record<string, string>;
      const profile: PortfolioProfile = {
        name: profileRow.name,
        title: profileRow.title,
        email: profileRow.email,
        location: profileRow.location,
        whatsappDisplay: profileRow.whatsapp_display,
        whatsappLink: profileRow.whatsapp_link,
        githubUrl: profileRow.github_url,
        defaultAvatarUrl: profileRow.default_avatar_url,
        heroBio: profileRow.hero_bio,
        aboutHeading: profileRow.about_heading,
        aboutParagraph1: profileRow.about_paragraph_1,
        aboutParagraph2: profileRow.about_paragraph_2,
      };

      const projectRows = db.prepare('SELECT * FROM portfolio_projects ORDER BY sort_order ASC, id ASC').all() as Array<
        Record<string, unknown>
      >;
      const projects: PortfolioProject[] = projectRows.map((row) => ({
        id: Number(row.id),
        slug: String(row.slug),
        title: String(row.title),
        category: row.category === 'game' ? 'game' : 'website',
        repoOwner: String(row.repo_owner),
        repoName: String(row.repo_name),
        requestedRef: row.requested_ref ? String(row.requested_ref) : undefined,
        htmlUrl: String(row.html_url),
        homepageUrl: String(row.homepage_url),
        description: String(row.description),
        primaryLanguage: String(row.primary_language),
        languages: JSON.parse(String(row.languages_json)) as string[],
        stars: Number(row.stars),
        updatedAt: String(row.updated_at),
        imageUrl: String(row.image_url),
      }));

      const skillRows = db.prepare('SELECT * FROM portfolio_skills ORDER BY sort_order ASC, rowid ASC').all() as Array<
        Record<string, unknown>
      >;
      const skills: PortfolioSkill[] = skillRows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        category: String(row.category),
        defaultLevel: Number(row.default_level),
        iconKey: String(row.icon_key),
      }));

      const expRows = db.prepare('SELECT * FROM portfolio_experience ORDER BY sort_order ASC, rowid ASC').all() as Array<
        Record<string, unknown>
      >;
      const experience: PortfolioExperience[] = expRows.map((row) => ({
        id: String(row.id),
        title: String(row.title),
        focus: String(row.focus),
        points: JSON.parse(String(row.points_json)) as string[],
      }));

      return {
        profile,
        typingRoles: TYPING_ROLES,
        aboutTechItems: ABOUT_TECH_ITEMS,
        projects,
        services: DEFAULT_SERVICES,
        skills,
        experience,
      };
    },

    updatePortfolioProfile(data: Partial<PortfolioProfile>): PortfolioProfile {
      const current = store.getPortfolioData().profile;
      const next: PortfolioProfile = {
        name: data.name ?? current.name,
        title: data.title ?? current.title,
        email: data.email ?? current.email,
        location: data.location ?? current.location,
        whatsappDisplay: data.whatsappDisplay ?? current.whatsappDisplay,
        whatsappLink: data.whatsappLink ?? current.whatsappLink,
        githubUrl: data.githubUrl ?? current.githubUrl,
        defaultAvatarUrl: data.defaultAvatarUrl ?? current.defaultAvatarUrl,
        heroBio: data.heroBio ?? current.heroBio,
        aboutHeading: data.aboutHeading ?? current.aboutHeading,
        aboutParagraph1: data.aboutParagraph1 ?? current.aboutParagraph1,
        aboutParagraph2: data.aboutParagraph2 ?? current.aboutParagraph2,
      };

      db.prepare(`
        UPDATE portfolio_profile SET
          name = ?, title = ?, email = ?, location = ?,
          whatsapp_display = ?, whatsapp_link = ?, github_url = ?,
          default_avatar_url = ?, hero_bio = ?, about_heading = ?,
          about_paragraph_1 = ?, about_paragraph_2 = ?, updated_at = ?
        WHERE id = 1
      `).run(
        next.name,
        next.title,
        next.email,
        next.location,
        next.whatsappDisplay,
        next.whatsappLink,
        next.githubUrl,
        next.defaultAvatarUrl,
        next.heroBio,
        next.aboutHeading,
        next.aboutParagraph1,
        next.aboutParagraph2,
        new Date().toISOString()
      );
      return next;
    },

    createProject(proj: Omit<PortfolioProject, 'id'>): PortfolioProject {
      const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM portfolio_projects').get() as {
        max_order: number;
      };
      const result = db
        .prepare(`
          INSERT INTO portfolio_projects (
            slug, title, category, repo_owner, repo_name, requested_ref,
            html_url, homepage_url, description, primary_language,
            languages_json, stars, updated_at, image_url, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          proj.slug,
          proj.title,
          proj.category,
          proj.repoOwner,
          proj.repoName,
          proj.requestedRef ?? null,
          proj.htmlUrl,
          proj.homepageUrl,
          proj.description,
          proj.primaryLanguage,
          JSON.stringify(proj.languages),
          proj.stars,
          proj.updatedAt,
          proj.imageUrl,
          maxOrder.max_order + 1
        );
      return { ...proj, id: Number(result.lastInsertRowid) };
    },

    updateProject(id: number, proj: Partial<PortfolioProject>): PortfolioProject | null {
      const existing = db.prepare('SELECT * FROM portfolio_projects WHERE id = ?').get(id) as
        | Record<string, unknown>
        | undefined;
      if (!existing) return null;

      const next: PortfolioProject = {
        id,
        slug: proj.slug ?? String(existing.slug),
        title: proj.title ?? String(existing.title),
        category: proj.category ?? (existing.category === 'game' ? 'game' : 'website'),
        repoOwner: proj.repoOwner ?? String(existing.repo_owner),
        repoName: proj.repoName ?? String(existing.repo_name),
        requestedRef:
          proj.requestedRef !== undefined
            ? proj.requestedRef
            : existing.requested_ref
              ? String(existing.requested_ref)
              : undefined,
        htmlUrl: proj.htmlUrl ?? String(existing.html_url),
        homepageUrl: proj.homepageUrl ?? String(existing.homepage_url),
        description: proj.description ?? String(existing.description),
        primaryLanguage: proj.primaryLanguage ?? String(existing.primary_language),
        languages: proj.languages ?? (JSON.parse(String(existing.languages_json)) as string[]),
        stars: proj.stars ?? Number(existing.stars),
        updatedAt: new Date().toISOString(),
        imageUrl: proj.imageUrl ?? String(existing.image_url),
      };

      db.prepare(`
        UPDATE portfolio_projects SET
          slug = ?, title = ?, category = ?, repo_owner = ?, repo_name = ?,
          requested_ref = ?, html_url = ?, homepage_url = ?, description = ?,
          primary_language = ?, languages_json = ?, stars = ?, updated_at = ?, image_url = ?
        WHERE id = ?
      `).run(
        next.slug,
        next.title,
        next.category,
        next.repoOwner,
        next.repoName,
        next.requestedRef ?? null,
        next.htmlUrl,
        next.homepageUrl,
        next.description,
        next.primaryLanguage,
        JSON.stringify(next.languages),
        next.stars,
        next.updatedAt,
        next.imageUrl,
        id
      );
      return next;
    },

    deleteProject(id: number): boolean {
      const result = db.prepare('DELETE FROM portfolio_projects WHERE id = ?').run(id);
      return result.changes > 0;
    },

    createSkill(skill: PortfolioSkill): PortfolioSkill {
      const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM portfolio_skills').get() as {
        max_order: number;
      };
      db.prepare(
        'INSERT INTO portfolio_skills (id, name, category, default_level, icon_key, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(skill.id, skill.name, skill.category, skill.defaultLevel, skill.iconKey, maxOrder.max_order + 1);
      return skill;
    },

    updateSkill(id: string, skill: Partial<PortfolioSkill>): PortfolioSkill | null {
      const existing = db.prepare('SELECT * FROM portfolio_skills WHERE id = ?').get(id) as
        | Record<string, unknown>
        | undefined;
      if (!existing) return null;

      const next: PortfolioSkill = {
        id,
        name: skill.name ?? String(existing.name),
        category: skill.category ?? String(existing.category),
        defaultLevel: skill.defaultLevel ?? Number(existing.default_level),
        iconKey: skill.iconKey ?? String(existing.icon_key),
      };

      db.prepare('UPDATE portfolio_skills SET name = ?, category = ?, default_level = ?, icon_key = ? WHERE id = ?').run(
        next.name,
        next.category,
        next.defaultLevel,
        next.iconKey,
        id
      );
      return next;
    },

    deleteSkill(id: string): boolean {
      const result = db.prepare('DELETE FROM portfolio_skills WHERE id = ?').run(id);
      return result.changes > 0;
    },

    createExperience(exp: PortfolioExperience): PortfolioExperience {
      const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM portfolio_experience').get() as {
        max_order: number;
      };
      db.prepare(
        'INSERT INTO portfolio_experience (id, title, focus, points_json, sort_order) VALUES (?, ?, ?, ?, ?)'
      ).run(exp.id, exp.title, exp.focus, JSON.stringify(exp.points), maxOrder.max_order + 1);
      return exp;
    },

    updateExperience(id: string, exp: Partial<PortfolioExperience>): PortfolioExperience | null {
      const existing = db.prepare('SELECT * FROM portfolio_experience WHERE id = ?').get(id) as
        | Record<string, unknown>
        | undefined;
      if (!existing) return null;

      const next: PortfolioExperience = {
        id,
        title: exp.title ?? String(existing.title),
        focus: exp.focus ?? String(existing.focus),
        points: exp.points ?? (JSON.parse(String(existing.points_json)) as string[]),
      };

      db.prepare('UPDATE portfolio_experience SET title = ?, focus = ?, points_json = ? WHERE id = ?').run(
        next.title,
        next.focus,
        JSON.stringify(next.points),
        id
      );
      return next;
    },

    deleteExperience(id: string): boolean {
      const result = db.prepare('DELETE FROM portfolio_experience WHERE id = ?').run(id);
      return result.changes > 0;
    },

    createContactMessage(msg: Omit<ContactMessage, 'isRead'>): ContactMessage {
      db.prepare(
        'INSERT INTO contact_messages (id, name, email, subject, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
      ).run(msg.id, msg.name, msg.email, msg.subject, msg.message, msg.createdAt);
      return { ...msg, isRead: false };
    },

    listContactMessages(search = '', status: 'all' | 'read' | 'unread' = 'all'): ContactMessage[] {
      let query = 'SELECT id, name, email, subject, message, is_read, created_at FROM contact_messages WHERE 1=1';
      const params: Array<string | number> = [];

      if (status === 'read') {
        query += ' AND is_read = 1';
      } else if (status === 'unread') {
        query += ' AND is_read = 0';
      }

      if (search.trim()) {
        const like = `%${search.trim()}%`;
        query += ' AND (name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)';
        params.push(like, like, like, like);
      }

      query += ' ORDER BY created_at DESC';
      const rows = db.prepare(query).all(...params) as Array<Record<string, unknown>>;
      return rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        subject: String(row.subject),
        message: String(row.message),
        isRead: Number(row.is_read) === 1,
        createdAt: String(row.created_at),
      }));
    },

    setContactMessageReadStatus(id: string, isRead: boolean): ContactMessage | null {
      const result = db.prepare('UPDATE contact_messages SET is_read = ? WHERE id = ?').run(isRead ? 1 : 0, id);
      if (result.changes === 0) return null;
      const row = db
        .prepare('SELECT id, name, email, subject, message, is_read, created_at FROM contact_messages WHERE id = ?')
        .get(id) as Record<string, unknown> | undefined;
      if (!row) return null;
      return {
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        subject: String(row.subject),
        message: String(row.message),
        isRead: Number(row.is_read) === 1,
        createdAt: String(row.created_at),
      };
    },

    deleteContactMessage(id: string): boolean {
      const result = db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
      return result.changes > 0;
    },

    getAdminOverviewStats(): AdminOverviewStats {
      const totalMessages = (db.prepare('SELECT COUNT(*) as c FROM contact_messages').get() as { c: number }).c;
      const unreadMessages = (
        db.prepare('SELECT COUNT(*) as c FROM contact_messages WHERE is_read = 0').get() as { c: number }
      ).c;
      const readMessages = totalMessages - unreadMessages;
      const totalProjects = (db.prepare('SELECT COUNT(*) as c FROM portfolio_projects').get() as { c: number }).c;
      const totalSkills = (db.prepare('SELECT COUNT(*) as c FROM portfolio_skills').get() as { c: number }).c;
      const totalExperience = (db.prepare('SELECT COUNT(*) as c FROM portfolio_experience').get() as { c: number }).c;

      const recentRows = db
        .prepare('SELECT id, name, email, subject, message, is_read, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 5')
        .all() as Array<Record<string, unknown>>;

      const recentMessages: ContactMessage[] = recentRows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        subject: String(row.subject),
        message: String(row.message),
        isRead: Number(row.is_read) === 1,
        createdAt: String(row.created_at),
      }));

      return {
        totalMessages,
        unreadMessages,
        readMessages,
        totalProjects,
        totalSkills,
        totalExperience,
        recentMessages,
      };
    },
  };

  return store;
}

interface JsonStoreState {
  nextAdminId: number;
  nextProjectId: number;
  admins: Array<AdminUser & { passwordHash: string }>;
  sessions: Array<{ tokenHash: string; adminId: number; expiresAt: string; createdAt: string }>;
  messages: ContactMessage[];
  profile: PortfolioProfile;
  projects: PortfolioProject[];
  skills: PortfolioSkill[];
  experience: PortfolioExperience[];
}

function createJsonFallbackStore(): StoreInterface {
  const defaultState = (): JsonStoreState => ({
    nextAdminId: 1,
    nextProjectId: DEFAULT_PROJECTS.length + 1,
    admins: [],
    sessions: [],
    messages: [],
    profile: { ...DEFAULT_PROFILE },
    projects: DEFAULT_PROJECTS.map((p, idx) => ({ ...p, id: p.id ?? idx + 1 })),
    skills: DEFAULT_SKILLS.map((s) => ({ ...s })),
    experience: DEFAULT_EXPERIENCE.map((e) => ({ ...e, points: [...e.points] })),
  });

  let state: JsonStoreState = defaultState();
  try {
    if (fs.existsSync(JSON_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(JSON_STORE_PATH, 'utf8')) as Partial<JsonStoreState>;
      if (parsed && typeof parsed === 'object') {
        state = {
          ...defaultState(),
          ...parsed,
          admins: Array.isArray(parsed.admins) ? parsed.admins : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          messages: Array.isArray(parsed.messages) ? parsed.messages : [],
          profile: parsed.profile ? { ...DEFAULT_PROFILE, ...parsed.profile } : { ...DEFAULT_PROFILE },
          projects: Array.isArray(parsed.projects) ? parsed.projects : defaultState().projects,
          skills: Array.isArray(parsed.skills) ? parsed.skills : defaultState().skills,
          experience: Array.isArray(parsed.experience) ? parsed.experience : defaultState().experience,
        };
      }
    }
  } catch {
    state = defaultState();
  }

  const persist = (): void => {
    try {
      fs.writeFileSync(JSON_STORE_PATH, JSON.stringify(state), 'utf8');
    } catch {
      // keep in-memory state if tmp write fails
    }
  };

  const store: StoreInterface = {
    getAdminCount(): number {
      return state.admins.length;
    },

    createInitialAdmin(fullName: string, email: string, passwordHash: string): AdminUser {
      if (state.admins.length > 0) {
        throw new Error('ADMIN_ALREADY_EXISTS');
      }
      const createdAt = new Date().toISOString();
      const admin = {
        id: state.nextAdminId++,
        fullName,
        email: email.toLowerCase(),
        passwordHash,
        createdAt,
      };
      state.admins.push(admin);
      persist();
      return {
        id: admin.id,
        fullName: admin.fullName,
        email: admin.email,
        createdAt: admin.createdAt,
      };
    },

    findAdminByEmail(email: string): (AdminUser & { passwordHash: string }) | null {
      const target = email.toLowerCase();
      return state.admins.find((a) => a.email.toLowerCase() === target) ?? null;
    },

    createAdminSession(tokenHash: string, adminId: number, expiresAtIso: string): void {
      const now = new Date().toISOString();
      state.sessions = state.sessions.filter((s) => s.expiresAt > now);
      state.sessions.push({ tokenHash, adminId, expiresAt: expiresAtIso, createdAt: now });
      persist();
    },

    getAdminSessionByTokenHash(tokenHash: string): { admin: AdminUser } | null {
      const now = new Date().toISOString();
      const session = state.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
      if (!session) return null;
      const admin = state.admins.find((a) => a.id === session.adminId);
      if (!admin) return null;
      return {
        admin: {
          id: admin.id,
          fullName: admin.fullName,
          email: admin.email,
          createdAt: admin.createdAt,
        },
      };
    },

    deleteAdminSession(tokenHash: string): void {
      state.sessions = state.sessions.filter((s) => s.tokenHash !== tokenHash);
      persist();
    },

    getPortfolioData(): PortfolioData {
      return {
        profile: { ...state.profile },
        typingRoles: TYPING_ROLES,
        aboutTechItems: ABOUT_TECH_ITEMS,
        projects: state.projects.map((p) => ({ ...p, languages: [...p.languages] })),
        services: DEFAULT_SERVICES,
        skills: state.skills.map((s) => ({ ...s })),
        experience: state.experience.map((e) => ({ ...e, points: [...e.points] })),
      };
    },

    updatePortfolioProfile(data: Partial<PortfolioProfile>): PortfolioProfile {
      state.profile = {
        ...state.profile,
        ...data,
      };
      persist();
      return { ...state.profile };
    },

    createProject(proj: Omit<PortfolioProject, 'id'>): PortfolioProject {
      const created: PortfolioProject = { ...proj, id: state.nextProjectId++ };
      state.projects.push(created);
      persist();
      return created;
    },

    updateProject(id: number, proj: Partial<PortfolioProject>): PortfolioProject | null {
      const idx = state.projects.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const existing = state.projects[idx];
      const next: PortfolioProject = {
        ...existing,
        ...proj,
        id,
        updatedAt: new Date().toISOString(),
      };
      state.projects[idx] = next;
      persist();
      return next;
    },

    deleteProject(id: number): boolean {
      const before = state.projects.length;
      state.projects = state.projects.filter((p) => p.id !== id);
      if (state.projects.length !== before) {
        persist();
        return true;
      }
      return false;
    },

    createSkill(skill: PortfolioSkill): PortfolioSkill {
      state.skills.push({ ...skill });
      persist();
      return skill;
    },

    updateSkill(id: string, skill: Partial<PortfolioSkill>): PortfolioSkill | null {
      const idx = state.skills.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const next: PortfolioSkill = { ...state.skills[idx], ...skill, id };
      state.skills[idx] = next;
      persist();
      return next;
    },

    deleteSkill(id: string): boolean {
      const before = state.skills.length;
      state.skills = state.skills.filter((s) => s.id !== id);
      if (state.skills.length !== before) {
        persist();
        return true;
      }
      return false;
    },

    createExperience(exp: PortfolioExperience): PortfolioExperience {
      state.experience.push({ ...exp, points: [...exp.points] });
      persist();
      return exp;
    },

    updateExperience(id: string, exp: Partial<PortfolioExperience>): PortfolioExperience | null {
      const idx = state.experience.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      const next: PortfolioExperience = { ...state.experience[idx], ...exp, id };
      state.experience[idx] = next;
      persist();
      return next;
    },

    deleteExperience(id: string): boolean {
      const before = state.experience.length;
      state.experience = state.experience.filter((e) => e.id !== id);
      if (state.experience.length !== before) {
        persist();
        return true;
      }
      return false;
    },

    createContactMessage(msg: Omit<ContactMessage, 'isRead'>): ContactMessage {
      const created: ContactMessage = { ...msg, isRead: false };
      state.messages.unshift(created);
      persist();
      return created;
    },

    listContactMessages(search = '', status: 'all' | 'read' | 'unread' = 'all'): ContactMessage[] {
      const q = search.trim().toLowerCase();
      return state.messages
        .filter((m) => {
          if (status === 'read' && !m.isRead) return false;
          if (status === 'unread' && m.isRead) return false;
          if (q) {
            return (
              m.name.toLowerCase().includes(q) ||
              m.email.toLowerCase().includes(q) ||
              m.subject.toLowerCase().includes(q) ||
              m.message.toLowerCase().includes(q)
            );
          }
          return true;
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },

    setContactMessageReadStatus(id: string, isRead: boolean): ContactMessage | null {
      const msg = state.messages.find((m) => m.id === id);
      if (!msg) return null;
      msg.isRead = isRead;
      persist();
      return { ...msg };
    },

    deleteContactMessage(id: string): boolean {
      const before = state.messages.length;
      state.messages = state.messages.filter((m) => m.id !== id);
      if (state.messages.length !== before) {
        persist();
        return true;
      }
      return false;
    },

    getAdminOverviewStats(): AdminOverviewStats {
      const totalMessages = state.messages.length;
      const unreadMessages = state.messages.filter((m) => !m.isRead).length;
      const readMessages = totalMessages - unreadMessages;
      const recentMessages = [...state.messages]
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, 5);
      return {
        totalMessages,
        unreadMessages,
        readMessages,
        totalProjects: state.projects.length,
        totalSkills: state.skills.length,
        totalExperience: state.experience.length,
        recentMessages,
      };
    },
  };

  return store;
}

const SqliteCtor = loadSqliteCtor();
const store: StoreInterface = SqliteCtor ? createSqliteStore(SqliteCtor) : createJsonFallbackStore();

export const getAdminCount = () => store.getAdminCount();
export const createInitialAdmin = (fullName: string, email: string, passwordHash: string) =>
  store.createInitialAdmin(fullName, email, passwordHash);
export const findAdminByEmail = (email: string) => store.findAdminByEmail(email);
export const createAdminSession = (tokenHash: string, adminId: number, expiresAtIso: string) =>
  store.createAdminSession(tokenHash, adminId, expiresAtIso);
export const getAdminSessionByTokenHash = (tokenHash: string) => store.getAdminSessionByTokenHash(tokenHash);
export const deleteAdminSession = (tokenHash: string) => store.deleteAdminSession(tokenHash);
export const getPortfolioData = () => store.getPortfolioData();
export const updatePortfolioProfile = (data: Partial<PortfolioProfile>) => store.updatePortfolioProfile(data);
export const createProject = (proj: Omit<PortfolioProject, 'id'>) => store.createProject(proj);
export const updateProject = (id: number, proj: Partial<PortfolioProject>) => store.updateProject(id, proj);
export const deleteProject = (id: number) => store.deleteProject(id);
export const createSkill = (skill: PortfolioSkill) => store.createSkill(skill);
export const updateSkill = (id: string, skill: Partial<PortfolioSkill>) => store.updateSkill(id, skill);
export const deleteSkill = (id: string) => store.deleteSkill(id);
export const createExperience = (exp: PortfolioExperience) => store.createExperience(exp);
export const updateExperience = (id: string, exp: Partial<PortfolioExperience>) => store.updateExperience(id, exp);
export const deleteExperience = (id: string) => store.deleteExperience(id);
export const createContactMessage = (msg: Omit<ContactMessage, 'isRead'>) => store.createContactMessage(msg);
export const listContactMessages = (search?: string, status?: 'all' | 'read' | 'unread') =>
  store.listContactMessages(search, status);
export const setContactMessageReadStatus = (id: string, isRead: boolean) =>
  store.setContactMessageReadStatus(id, isRead);
export const deleteContactMessage = (id: string) => store.deleteContactMessage(id);
export const getAdminOverviewStats = () => store.getAdminOverviewStats();
