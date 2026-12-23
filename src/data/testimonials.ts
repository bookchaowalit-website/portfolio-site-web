export interface Testimonial {
  /** True only after the owner confirmed the person is real and agreed to be quoted. */
  confirmed?: boolean;
  id: string;
  name: string;
  nameTh?: string;
  role: string;
  roleTh?: string;
  company?: string;
  companyTh?: string;
  quote: string;
  quoteTh?: string;
  category: 'client' | 'colleague' | 'partner' | 'mentor';
  featured?: boolean;
  avatarInitials: string;
}

/** Add an entry only for a real person who agreed to be quoted, with `confirmed: true`. */
export const testimonials: Testimonial[] = [];

export function getTestimonialsByCategory(category: Testimonial['category']): Testimonial[] {
  return publishedTestimonials.filter(t => t.category === category);
}

export function getFeaturedTestimonials(limit = 3): Testimonial[] {
  return publishedTestimonials.filter(t => t.featured).slice(0, limit);
}

export function getTestimonialCategories(): Testimonial['category'][] {
  return ['client', 'colleague', 'partner', 'mentor'];
}

/** What the site may show. With no confirmed entry the page shows its empty state. */
export const publishedTestimonials = testimonials.filter((testimonial) => testimonial.confirmed === true);
