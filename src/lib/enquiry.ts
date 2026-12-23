import { supabase, isSupabaseConfigured } from './supabase';

export interface Enquiry {
  fullName: string;
  email: string;
  company?: string;
  service: string;
  message: string;
}

/**
 * Saves an enquiry to the `contact_submissions` table shown in the admin panel.
 * Returns true only when the database confirmed the save, so forms never tell
 * a visitor their message arrived when it didn't.
 */
export async function submitEnquiry(enquiry: Enquiry): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    console.error('Enquiry not saved: Supabase is not configured.');
    return false;
  }
  try {
    const { error } = await supabase.from('contact_submissions').insert([
      {
        full_name: enquiry.fullName,
        email: enquiry.email,
        company: enquiry.company || '',
        service_requested: enquiry.service,
        message: enquiry.message,
      },
    ]);
    if (error) console.error('Enquiry not saved:', error.message);
    return !error;
  } catch (err) {
    console.error('Enquiry not saved:', err);
    return false;
  }
}

/** The enquiry as plain text, for the WhatsApp and email fallbacks. */
function enquiryText(e: Enquiry): string {
  return [
    'Hello Ace,',
    `Name: ${e.fullName}`,
    `Email: ${e.email}`,
    e.company && `Company or website: ${e.company}`,
    `About: ${e.service}`,
    e.message,
  ].filter(Boolean).join('\n');
}

export const enquiryWhatsAppUrl = (e: Enquiry) =>
  `https://wa.me/2348133915634?text=${encodeURIComponent(enquiryText(e))}`;

export const enquiryMailUrl = (e: Enquiry) =>
  `mailto:aceinnovationnexus@gmail.com?subject=${encodeURIComponent(`Enquiry: ${e.service}`)}&body=${encodeURIComponent(enquiryText(e))}`;
