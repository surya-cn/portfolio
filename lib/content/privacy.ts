// =========================================================================
// PRIVACY POLICY CONTENT MODULE (SINGLE SOURCE OF TRUTH)
// =========================================================================

export interface PrivacyProjectEntry {
  id: string;
  name: string;
  kind: string;
  summary: string;
  dataCollected: string[];
  purposes: string[];
  whereStored: string;
  retention: string;
  thirdParties: string[];
  yourChoices: string[];
}

export interface PrivacySection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  subsections?: {
    id: string;
    title: string;
    paragraphs?: string[];
    bullets?: string[];
  }[];
}

export interface PrivacyPolicyData {
  lastUpdated: string;
  contactEmail: string;
  siteName: string;
  ownerName: string;
  ownerLocation: string;
  intro: string;
  projects: PrivacyProjectEntry[];
  sections: PrivacySection[];
}

export const PRIVACY_CONTENT: PrivacyPolicyData = {
  lastUpdated: "17 November 2026",
  contactEmail: "contact@thelazygeniusxd.com",
  siteName: "Surya CN | The Lazy Genius XD",
  ownerName: "Surya CN",
  ownerLocation: "Individual developer based in India",
  intro:
    "This Privacy Policy explains how personal information is handled across my personal portfolio website (thelazygeniusxd.com), my automated stream clipping utility (Stream Clippy), and my local desktop utility (PerfAudit). I believe in minimal data collection: I collect only what is strictly necessary to communicate with you, deliver web functionality, or operate my personal development tools. I do not sell, rent, or monetize your personal data.",

  projects: [
    {
      id: "website",
      name: "Portfolio Website (thelazygeniusxd.com)",
      kind: "Personal Portfolio & Interactive Web Experience",
      summary:
        "A personal portfolio showcasing QA engineering experience, software projects, retro canvas arcade games, and an interactive 3D web environment.",
      dataCollected: [
        "Contact Form Inquiries: Your name, email address, message subject, and message text when you choose to submit the contact form.",
        "Administrative Login Credentials: Email and password used exclusively by the site owner to manage personal game backlogs; no public visitor accounts or registrations exist.",
        "Local Browser Storage: Visual theme preferences, preferred interface mode (classic vs. 3D world), and mini-game high scores stored locally in your browser.",
        "Standard Web Server Logs: Ephemeral HTTP request metadata (IP address, user-agent string, requested path, and timestamp) processed automatically by Vercel for routing and security."
      ],
      purposes: [
        "Responding directly to your communications and inquiries submitted via the contact form.",
        "Authenticating the site owner for personal game catalog maintenance.",
        "Maintaining your local UI preferences (theme, preferred mode) and arcade high scores across visits without sending them to any server.",
        "Ensuring website availability, preventing denial-of-service abuse, and securing edge routing."
      ],
      whereStored:
        "Contact form submissions are delivered via the Resend API directly to my personal email inbox and are not stored in a web database. Admin session tokens are kept in secure, HttpOnly browser cookies. UI preferences and arcade scores reside strictly in your browser's local storage.",
      retention:
        "Inquiries sent via the contact form are retained in my email inbox for as long as necessary to address your communication, or until deletion is requested. Local browser storage entries remain on your device until cleared by you. Server logs on Vercel are ephemeral and rotate per platform defaults.",
      thirdParties: [
        "Vercel (Website hosting, serverless functions, and edge delivery)",
        "Resend (Transactional email transmission for contact form messages)",
        "Supabase (Content storage CDN for personal game cover images; stores no visitor information)",
        "unpkg CDN (Fetches device benchmark data for detect-gpu client performance adaptation)",
        "Google Draco CDN (gstatic.com) (Fetches Draco geometry decoders on demand for 3D character meshes)"
      ],
      yourChoices: [
        "You can choose whether or not to contact me using the contact form.",
        "You can clear or disable cookies, localStorage, and sessionStorage in your browser settings at any time.",
        "You can request deletion of any contact email you have sent by emailing contact@thelazygeniusxd.com."
      ]
    },
    {
      id: "stream-clippy",
      name: "Stream Clippy",
      kind: "Personal Video Clipping & Publishing Bot",
      summary:
        "A private, single-user automation tool operated solely by the developer to create and publish highlight clips from personal live gameplay streams.",
      dataCollected: [
        "Owner OAuth tokens for authorized platform connections (stored exclusively on the owner's private cloud server).",
        "Stream recording video and audio segments from the owner's own broadcasts.",
        "Video metadata (titles, tags, and timestamps) created for published clips.",
        "Stream Clippy does not read, collect, or store personal information, chat records, or profiles of viewers or third-party users."
      ],
      purposes: [
        "Capturing highlight moments from the owner's live streams.",
        "Rendering short-form vertical video clips.",
        "Publishing finished clips directly to the owner's official YouTube Shorts and Instagram Reels channels."
      ],
      whereStored:
        "OAuth credentials, processing scripts, and temporary video working files are stored exclusively on a private, password-protected Oracle Cloud server instance owned by the developer.",
      retention:
        "OAuth tokens are retained on the private server until revoked or refreshed. Temporary video files are automatically deleted after publication or during routine maintenance sweeps.",
      thirdParties: [
        "Oracle Cloud Infrastructure (Private cloud compute and storage hosting)",
        "YouTube API Services (Google LLC) (Used to upload finished clips to the owner's YouTube channel)",
        "Twitch API (Twitch Interactive, Inc.) (Used to access the owner's live stream video feeds)",
        "Meta Graph API (Instagram / Facebook) (Used to publish clips to the owner's Instagram Reels)",
        "Telegram Bot API (Used solely to send private execution alerts to the owner)"
      ],
      yourChoices: [
        "Stream Clippy is a private, unlisted automation tool operated solely by Surya CN and is not open to public use or registration.",
        "For YouTube API Services: Access can be revoked at any time via the Google Security Settings page at https://security.google.com/settings/security/permissions.",
        "If you appear in a live stream recording or published clip and wish to request its removal, you may contact contact@thelazygeniusxd.com."
      ]
    },
    {
      id: "perfaudit",
      name: "PerfAudit",
      kind: "Windows Desktop Process Monitor",
      summary:
        "A lightweight open-source Windows Forms utility designed to monitor active system processes and export resource utilization logs.",
      dataCollected: [
        "Local system performance metrics (CPU usage percentage, memory footprint) of targeted processes on your computer.",
        "PerfAudit collects zero personal information, user telemetry, network logs, or tracking data."
      ],
      purposes: [
        "Assisting developers and QA engineers in diagnosing local application performance and memory usage."
      ],
      whereStored:
        "All monitored data and exported reports (CSV or text files) reside solely on your local storage drive in the location you select.",
      retention:
        "Maintained entirely on your local machine under your direct control until you delete the exported files.",
      thirdParties: [
        "None. PerfAudit functions completely offline and makes zero external network requests."
      ],
      yourChoices: [
        "You control when the application runs, which processes are monitored, and when local log files are created or deleted."
      ]
    }
  ],

  sections: [
    {
      id: "who-i-am",
      title: "1. Who I Am",
      paragraphs: [
        "I am Surya CN, an individual software developer and QA engineer based in India. This portfolio website and my software projects are maintained independently as personal creative and technical works.",
        "Because I operate as an individual rather than a commercial corporation, I do not publish a public telephone number or physical street address. You can contact me directly at contact@thelazygeniusxd.com with any privacy or data inquiries."
      ]
    },
    {
      id: "scope",
      title: "2. Scope of This Policy",
      paragraphs: [
        "This Privacy Policy applies to the personal website thelazygeniusxd.com, the private Stream Clippy clipping utility, and the PerfAudit Windows application.",
        "This policy does not apply to third-party websites, external repositories (such as GitHub), social networks (such as LinkedIn, Steam, or Instagram), or external services linked from this site. Those platforms operate under their own independent privacy notices."
      ],
      bullets: [
        "Other showcased projects on this website (including ReflexNet, PPM, Autofi, Golmal, OpenFck, KeyClean, and PassLookUp) are static portfolio showcases that collect no visitor information on this website."
      ]
    },
    {
      id: "information-by-project",
      title: "3. Information by Project",
      paragraphs: [
        "A detailed breakdown of data practices, storage locations, third parties, and user controls across my active projects is provided below:"
      ]
    },
    {
      id: "how-i-use-information",
      title: "4. How I Use Information",
      paragraphs: [
        "Any information processed across my projects is used strictly for its immediate technical purpose: responding to your contact inquiries, delivering web pages, preserving local browser settings, publishing personal stream highlights, or generating local performance logs.",
        "I do not sell, rent, trade, or monetize personal information. I do not share personal data with advertisers or data brokers, and I do not perform automated profiling or tracking."
      ]
    },
    {
      id: "service-providers",
      title: "5. Service Providers and Third-Party Services",
      paragraphs: [
        "I rely on trusted cloud infrastructure and platform APIs to host and deliver my projects. Each provider processes technical request data in accordance with their respective privacy policies:"
      ],
      bullets: [
        "Vercel Inc.: Provides web hosting, edge CDN routing, and serverless compute. Vercel processes standard HTTP request metadata (IP address, user agent, request headers) for operational stability, security, and DDoS protection.",
        "Oracle Cloud Infrastructure (Oracle Corporation): Hosts the private cloud virtual machine running the Stream Clippy automation pipeline.",
        "Resend Inc.: Provides transactional email delivery. When you submit the contact form, your name, email, and message are transmitted via Resend's API directly to my inbox.",
        "Supabase Inc.: Provides content delivery storage for personal video game cover graphics displayed in the games catalog. Supabase stores no visitor data or personal telemetry.",
        "unpkg CDN: Delivers static GPU benchmark datasets (detect-gpu) directly to your browser to calibrate 3D graphics fidelity.",
        "Google Draco CDN (gstatic.com): Serves Draco WebAssembly decompression decoders on demand for 3D character models.",
        "YouTube API Services (Google LLC): Utilized by Stream Clippy. In accordance with the YouTube API Services Developer Policies, users are informed that Stream Clippy interacts with YouTube API Services. Use of these features is subject to the YouTube Terms of Service (https://www.youtube.com/t/terms) and the Google Privacy Policy (https://policies.google.com/privacy). Users can view and revoke Stream Clippy's access at any time via the Google Security Settings page (https://security.google.com/settings/security/permissions). Stream Clippy requests only the youtube.upload permission to upload clips to the owner's own channel and does not collect or store data about other YouTube users.",
        "Twitch Interactive, Inc.: Utilized by Stream Clippy to access the owner's broadcast streams under the Twitch Privacy Notice (https://www.twitch.tv/p/legal/privacy-notice/).",
        "Meta Platforms, Inc. (Instagram / Facebook): Utilized by Stream Clippy to publish video clips to the owner's Instagram Reels account.",
        "Telegram FZ-LLC: Utilized by Stream Clippy strictly to send private operational status notifications to the developer."
      ]
    },
    {
      id: "cookies-and-storage",
      title: "6. Cookies and Local Storage",
      paragraphs: [
        "I do not use third-party analytics cookies, advertising tracking pixels, or cross-site tracking technologies on this website. The site utilizes standard browser storage mechanisms for essential functionality:"
      ],
      subsections: [
        {
          id: "cookies-detail",
          title: "Browser Cookies",
          bullets: [
            "next-auth.session-token / __Secure-next-auth.session-token: Encrypted JWT session token (30-day expiration, HttpOnly, secure). Set ONLY when the site owner logs into the private admin dashboard (/sys-override/login). General website visitors never receive this cookie.",
            "next-auth.csrf-token / __Host-next-auth.csrf-token: Anti-CSRF verification token set during admin authentication.",
            "next-auth.callback-url / __Secure-next-auth.callback-url: Internal redirect tracking for admin login."
          ]
        },
        {
          id: "localstorage-detail",
          title: "Browser LocalStorage & SessionStorage",
          bullets: [
            "classic_theme / theme: Stores your chosen visual theme (dark, light, retro, synthwave) locally on your device.",
            "portfolio_last_mode: Stores your preferred landing mode (classic portfolio or 3D world).",
            "portfolio_mario_highscore: Stores your highest score in the Mario Runner mini-game locally.",
            "portfolio_invaders_highscore: Stores your highest score in the Space Invaders DX mini-game locally.",
            "portfolio_block_matrix_highscore: Stores your highest score in the Block Matrix mini-game locally.",
            "green_valley_stone_best: Stores your personal best score in the Green Valley stone-skipping activity locally.",
            "portfolio_gpu_warning_dismissed (sessionStorage): Remembers if you dismissed the low-performance GPU notice during the current session."
          ]
        }
      ]
    },
    {
      id: "retention-and-deletion",
      title: "7. Data Retention and Deletion Requests",
      paragraphs: [
        "I retain personal information only for as long as necessary to fulfill the purposes outlined in this policy:",
        "Contact form inquiries are retained in my email inbox to correspond with you. If you would like me to permanently delete any message or email communication you sent, please send a deletion request to contact@thelazygeniusxd.com from the same email address, and I will purge the messages promptly.",
        "Local browser data (themes, high scores, mode preferences) is stored entirely on your computer. You can delete this data at any time by clearing your browser cache and site data.",
        "OAuth tokens used by Stream Clippy are maintained on the private Oracle Cloud instance until manually revoked by the owner or revoked via platform account permissions."
      ]
    },
    {
      id: "security",
      title: "8. Security",
      paragraphs: [
        "I take reasonable and appropriate administrative and technical measures to protect information:",
        "All web communications to thelazygeniusxd.com are encrypted in transit using modern Transport Layer Security (TLS/HTTPS). Administrative routes are guarded by cryptographic password hashing (bcrypt) and secure session tokens. Secret API keys and OAuth tokens are stored exclusively in protected server environment variables and are never checked into source control or exposed to client browsers.",
        "However, please note that no method of transmission over the internet or electronic storage is completely infallible, and absolute security cannot be guaranteed."
      ]
    },
    {
      id: "children",
      title: "9. Children's Privacy",
      paragraphs: [
        "My website, software applications, and tools are not directed to children under 13 years of age. In compliance with platform standards (including Twitch and YouTube Terms of Service) and applicable laws, I do not knowingly collect or solicit personal information from children under 13.",
        "If you believe that a child under 13 has provided personal information to me through the contact form, please notify me at contact@thelazygeniusxd.com, and I will immediately delete such information."
      ]
    },
    {
      id: "international-transfers",
      title: "10. International Transfers",
      paragraphs: [
        "I am based in India. However, the third-party infrastructure providers that host my website (Vercel), store my private bot files (Oracle Cloud), and transmit contact emails (Resend) operate servers and facilities located in the United States and globally.",
        "By accessing the website or transmitting messages through the contact form, you acknowledge that your information will be transferred to and processed by these service providers in accordance with their respective privacy and security safeguards."
      ]
    },
    {
      id: "your-rights",
      title: "11. Your Rights and How to Contact Me",
      paragraphs: [
        "Depending on your jurisdiction, you may have rights under applicable data protection laws regarding your personal data, including the right to request access to the information you provided, request correction of inaccurate data, or request deletion of your records.",
        "To exercise any of these rights, or if you have questions or concerns regarding this Privacy Policy, please contact me directly at:"
      ],
      bullets: [
        "Email: contact@thelazygeniusxd.com",
        "Developer: Surya CN (The Lazy Genius XD)"
      ]
    },
    {
      id: "changes",
      title: "12. Changes to This Policy",
      paragraphs: [
        "I may update this Privacy Policy from time to time to reflect modifications in my software tools, legal obligations, or service provider integrations. When changes occur, the updated date at the top of this page will be revised.",
        "I encourage you to periodically review this page to stay informed about how your information is protected."
      ]
    }
  ]
};
