export interface PortfolioProfile {
  name: string;
  title: string;
  email: string;
  location: string;
  whatsappDisplay: string;
  whatsappLink: string;
  githubUrl: string;
  defaultAvatarUrl: string;
  heroBio: string;
  aboutHeading: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
}

export interface AboutTechItem {
  name: string;
  category: string;
  iconKey: string;
}

export interface PortfolioProject {
  id?: number;
  slug: string;
  title: string;
  category: 'game' | 'website';
  repoOwner: string;
  repoName: string;
  requestedRef?: string;
  htmlUrl: string;
  homepageUrl: string;
  description: string;
  primaryLanguage: string;
  languages: string[];
  stars: number;
  updatedAt: string;
  imageUrl: string;
}

export interface PortfolioService {
  id: string;
  title: string;
  description: string;
  iconName: 'laptop' | 'smartphone' | 'brain';
}

export interface PortfolioSkill {
  id: string;
  name: string;
  category: string;
  defaultLevel: number;
  iconKey: string;
}

export interface PortfolioExperience {
  id: string;
  title: string;
  focus: string;
  points: string[];
}

export interface PortfolioData {
  profile: PortfolioProfile;
  typingRoles: string[];
  aboutTechItems: AboutTechItem[];
  projects: PortfolioProject[];
  services: PortfolioService[];
  skills: PortfolioSkill[];
  experience: PortfolioExperience[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface AdminOverviewStats {
  totalMessages: number;
  unreadMessages: number;
  readMessages: number;
  totalProjects: number;
  totalSkills: number;
  totalExperience: number;
  recentMessages: ContactMessage[];
}
