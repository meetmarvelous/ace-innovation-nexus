import React from 'react';
import { Enquiry, enquiryMailUrl, enquiryWhatsAppUrl } from '../lib/enquiry';

/** Shown when an enquiry could not be saved. Offers the same message by WhatsApp or email. */
export default function EnquiryError({ enquiry }: { enquiry: Enquiry }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-slate-800 space-y-3">
      <p>
        <strong>Your message was not sent.</strong> Please try again, or send it to us directly. We've already filled it in for you.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={enquiryWhatsAppUrl(enquiry)} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#004aad] px-4 py-2 text-xs font-bold text-white">
          Send on WhatsApp
        </a>
        <a href={enquiryMailUrl(enquiry)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700">
          Send by email
        </a>
      </div>
    </div>
  );
}
