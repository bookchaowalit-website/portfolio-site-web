// The privacy text for the contact form when lead capture is on. Shown only when LEADS_CAPTURE_ENABLED is true.
// A change of this wording needs a new version in LEAD_NOTICE_VERSIONS (lead-capture.ts) and in the CRM.
// Draft: needs the owner's (and a lawyer's) review before the switch is turned on. The retention period is
// stated on the privacy page; this text says where to find it and does not invent a number.
export const LEAD_NOTICE = {
  th: {
    purpose: 'ใช้ชื่อ อีเมล และข้อความนี้เพื่อตอบเรื่องที่คุณถาม และบันทึกว่าคุณมาจากลิงก์ใด',
    consent: 'ฉันรับทราบประกาศนี้และยินยอมให้ติดต่อกลับเกี่ยวกับเรื่องที่ถาม',
    marketing: 'ส่งข่าวและข้อเสนอให้ฉันได้ ฉันยกเลิกได้ทุกเมื่อ (ไม่ติ๊กไว้ก่อน)',
    details: 'ระยะเวลาเก็บ สิทธิ์ และวิธีขอลบข้อมูล อ่านได้ที่หน้านโยบายความเป็นส่วนตัว',
    link: 'นโยบายความเป็นส่วนตัว',
  },
  en: {
    purpose: 'We use your name, e-mail and this message to answer your question and to record which link you came from.',
    consent: 'I have read this notice and agree to be contacted about my question.',
    marketing: 'You may send me news and offers. I can withdraw at any time (not ticked by default).',
    details: 'How long we keep data, your rights and how to ask for deletion are on the privacy page.',
    link: 'Privacy policy',
  },
} as const;
