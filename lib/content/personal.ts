import { Education, Award, PersonalInfo, SocialLink } from "../types";

// =========================================================================
// INTERNAL TOOLS - UNEXPORTED / DO NOT PUBLISH ON PUBLIC PAGES
// Kept in this unexported field as explicitly requested.
// =========================================================================
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _INTERNAL_UNEXPORTED_TOOLS = ["GORT", "Penguin"];

// =========================================================================
// CANONICAL EDUCATION
// =========================================================================
export const EDUCATION: Education = {
  degree: "B.E. Computer Science and Engineering",
  institution: "T. John Institute of Technology",
  location: "Bangalore",
  duration: "Aug 2018 – Jul 2022",
  grade: "7.0 CGPA",
};

// =========================================================================
// CANONICAL AWARD
// =========================================================================
export const AWARD: Award = {
  title: "Guardian of Honor",
  org: "Side (formerly Pole to Win)",
  description:
    "Awarded for exceptional client management, end-to-end studio communications and triage standups.",
};

// =========================================================================
// CANONICAL LANGUAGES
// =========================================================================
export const LANGUAGES: string[] = ["English", "Kannada", "Hindi"];

// =========================================================================
// CANONICAL SOCIAL LINKS
// =========================================================================
export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: "linkedin",
    name: "LinkedIn",
    url: "https://www.linkedin.com/in/surya-c-n/",
    handle: "in/surya-c-n",
    icon: "Linkedin",
  },
  {
    id: "github",
    name: "GitHub",
    url: "https://github.com/surya-cn",
    handle: "surya-cn",
    icon: "Github",
  },
];

// =========================================================================
// CANONICAL PERSONAL INFO
// Phone number intentionally excluded from publication.
// =========================================================================
export const PERSONAL_INFO: PersonalInfo = {
  name: "Surya CN",
  title: "Senior QA Engineer | Anti-Cheat & AdTech Validation Specialist",
  subtitle: "Driving AAA Game Quality & Compliance",
  headline:
    "Senior QA Engineer | Anti-Cheat & AdTech Validation Specialist | Driving AAA Game Quality & Compliance",
  summary:
    "Highly analytical Senior QA Engineer with specialized experience driving functionality, core platform compliance and anti-cheat validation across PC, console and mobile (iOS/Android). Proven record managing major AAA platform releases, validating kernel-level anti-cheat stability, compatibility and false detections, and using network proxies to validate AdTech pipelines and global data privacy compliance (GDPR, CCPA, COPPA).",
  email: "suryankapali9@gmail.com",
  location: "Hyderabad, India",
  status: "Currently employed | Open to Lead QA opportunities",
  linkedin: "https://www.linkedin.com/in/surya-c-n/",
  github: "https://github.com/surya-cn",
  resumeUrl: "https://drive.google.com/file/d/1yUM0PiSKkQItlOwNVWlkkkqvaM5r2d7n/view?usp=sharing",
  education: EDUCATION,
  award: AWARD,
  languages: LANGUAGES,
  socials: SOCIAL_LINKS,
};
