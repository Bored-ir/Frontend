export const landingSectionIds = {
  hero: 'hero',
  product: 'product',
  workspace: 'workspace',
  tasks: 'tasks',
  sprints: 'sprints',
  burndown: 'burndown',
  collaboration: 'collaboration',
  retrospective: 'retrospective',
  faq: 'faq',
  cta: 'cta',
} as const;

export type LandingSectionId = (typeof landingSectionIds)[keyof typeof landingSectionIds];

export const landingNavItems = [
  { href: `#${landingSectionIds.product}`, key: 'product' },
  { href: `#${landingSectionIds.tasks}`, key: 'features' },
  { href: `#${landingSectionIds.workspace}`, key: 'solutions' },
] as const;

export const landingFooterProductLinks = [
  { href: `#${landingSectionIds.workspace}`, labelKey: 'workspaceEyebrow' },
  { href: `#${landingSectionIds.tasks}`, labelKey: 'tasksEyebrow' },
  { href: `#${landingSectionIds.sprints}`, labelKey: 'sprintsEyebrow' },
  { href: `#${landingSectionIds.burndown}`, labelKey: 'burndownEyebrow' },
  { href: `#${landingSectionIds.collaboration}`, labelKey: 'collaborationEyebrow' },
  { href: `#${landingSectionIds.retrospective}`, labelKey: 'retrospectiveEyebrow' },
  { href: `#${landingSectionIds.faq}`, labelKey: 'faqEyebrow' },
] as const;
