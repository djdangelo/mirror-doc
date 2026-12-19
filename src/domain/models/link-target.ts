const NAVIGABLE_SCHEME = /^(https?:|mailto:)/i;

export const isNavigableHref = (href: string): boolean =>
  NAVIGABLE_SCHEME.test(href.trim());
