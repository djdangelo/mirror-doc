import { NAVIGABLE_SCHEME } from '@domain/constants/links';

export const isNavigableHref = (href: string): boolean =>
  NAVIGABLE_SCHEME.test(href.trim());
