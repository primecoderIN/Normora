import { BRAND_NAV_FOOTER_CONTENT, LANDING_PAGE_CONTENT } from './landing-content';
import { FEATURES_PAGE_CONTENT, HOW_IT_WORKS_PAGE_CONTENT } from './product-pages-content';
import {
  CONTACT_PAGE_CONTENT,
  FAQ_PAGE_CONTENT,
  PRIVACY_PAGE_CONTENT,
  TERMS_PAGE_CONTENT,
} from './support-legal-content';

export * from './public-content.types';

export const PUBLIC_CONTENT = {
  ...BRAND_NAV_FOOTER_CONTENT,
  landing: LANDING_PAGE_CONTENT,
  howItWorksPage: HOW_IT_WORKS_PAGE_CONTENT,
  featuresPage: FEATURES_PAGE_CONTENT,
  faqPage: FAQ_PAGE_CONTENT,
  contactPage: CONTACT_PAGE_CONTENT,
  privacyPage: PRIVACY_PAGE_CONTENT,
  termsPage: TERMS_PAGE_CONTENT,
} as const;
