// =========================================================================
// SITE-LEVEL COPY (production portfolio at "/")
// =========================================================================

export interface FunInviteContent {
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  dismiss: string;
  /** Seconds before the invite appears */
  delaySeconds: number;
}

/** Popup on the production portfolio inviting visitors to the interactive /fun site. */
export const FUN_EXPERIENCE_INVITE: FunInviteContent = {
  eyebrow: "Psst, there's more",
  title: "Wanna have a fun experience?",
  body: "Explore my interactive 3D world or the retro ReflexOS portfolio, complete with a working terminal and arcade games.",
  cta: "Take me there",
  dismiss: "Maybe later",
  delaySeconds: 10,
};

export interface PortfolioPlaceholderContent {
  status: string;
  note: string;
}

/** Temporary root page copy until the new production portfolio ships. */
export const PORTFOLIO_PLACEHOLDER: PortfolioPlaceholderContent = {
  status: "New portfolio in progress",
  note: "A new, production-grade portfolio is being built here. In the meantime, the full interactive experience is one click away.",
};
