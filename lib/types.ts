export type ProjectType = "testing" | "automation" | "game-dev";

export type StatusType = "released" | "beta" | "wip" | "prototype";

export interface Experience {
  id: string;
  company: string;
  role: string;
  duration: string;
  location: string;
  bullets: string[];
  tags: string[];
  themeColor: "green" | "purple" | "cyan" | "red";
  metrics?: {
    label: string;
    value: number;
    prefix?: string;
    suffix?: string;
  }[];
  projects?: {
    id: string;
    name: string;
    subtitle: string;
    duration: string;
    bullets: string[];
  }[];
  awards?: {
    title: string;
    org: string;
    description: string;
  }[];
}

export interface Interest {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  skills: string[];
  ringLevel: number; // Used for the 3D orbital visualization
}

export interface Project {
  id: string;
  name: string;
  subtitle: string;
  duration: string;
  description: string[];
  tags: string[];
  colSpan: 1 | 2 | 3; // Defines grid sizing (1=default, 2=wide, 3=full)
  projectType: ProjectType;
  metrics?: {
    label: string;
    value: number;
    suffix?: string;
  }[];
  confidential?: boolean;
}

export interface Product {
  id: string;
  name: string;
  type: string;
  description: string;
  tags: string[];
  status: string;
  statusType: StatusType;
  iconType: "terminal" | "network" | "shield" | "database" | "checklist";
  colSpan: 1 | 2 | 3; // For Bento grid scalable sizing
  projectType: ProjectType;
  url?: string;
}

export interface PersonalInfo {
  name: string;
  title: string;
  subtitle: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
}
