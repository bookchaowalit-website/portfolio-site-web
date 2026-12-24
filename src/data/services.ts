/**
 * Services with a fixed scope and an approved price. Thai and English pages sell different
 * packages on purpose: prices are not conversions of each other.
 * Change a price here only after the owner has approved it.
 */
export interface Service {
  id: string;
  name: string;
  /** Who it is for, or the problem it solves. */
  summary: string;
  price: string;
  time: string;
  includes: string[];
  excludes: string;
}

export interface ServicesContent {
  title: string;
  description: string;
  intro: string;
  includesLabel: string;
  excludesLabel: string;
  timeLabel: string;
  services: Service[];
  stepsTitle: string;
  steps: { title: string; text: string }[];
  proofTitle: string;
  proof: { text: string; linkLabel: string; href: string }[];
  contactTitle: string;
  contactText: string;
  contactLabel: string;
}

const FASTWORK = "https://fastwork.co/user/bookchaowalit";
const STORE_CHECK = "https://seo-analyzer.bookchaowalit.com/store-check";

const en: ServicesContent = {
  title: "Services",
  description:
    "Fixed-scope work by a Bangkok developer: SEO reviews, EU AI Act documents, AI chatbot security reviews and 20-hour development sprints.",
  intro:
    "Small, fixed-scope projects. You know the price, the result and how to check it before I start.",
  includesLabel: "You get",
  excludesLabel: "Not included",
  timeLabel: "Time",
  services: [
    {
      id: "seo",
      name: "SEO review",
      summary: "For a site with Google Search Console that needs to know what to fix first.",
      price: "From USD 199",
      time: "3–5 working days",
      includes: [
        "One measurable goal and a baseline",
        "Likely causes, with the evidence for each",
        "A fix list in order of importance",
        "Monthly reports from USD 449 if you want to continue",
      ],
      excludes: "site changes, articles, link building and ranking guarantees.",
    },
    {
      id: "ai-act",
      name: "EU AI Act evidence pack",
      summary: "For a small company selling one AI feature to customers in the EU.",
      price: "USD 450",
      time: "5 working days",
      includes: [
        "Risk-classification memo and risk assessment",
        "Draft AI use policy and user notice",
        "Technical-documentation outline",
        "A list of what is still missing",
      ],
      excludes: "legal advice and certification. Your lawyer can review the drafts.",
    },
    {
      id: "ai-security",
      name: "AI chatbot security review",
      summary: "For an AI feature that reads outside text, customer data or uses tools.",
      price: "Quoted after scope",
      time: "3 working days for one flow",
      includes: [
        "Tests for prompt injection and data leaks between users",
        "Steps to reproduce every finding",
        "A ranked fix list",
        "One retest within 14 days",
      ],
      excludes: "production testing without written approval, and a promise that a system is secure.",
    },
    {
      id: "sprint",
      name: "Development sprint",
      summary: "For one clear outcome in Next.js, TypeScript, Python or an API.",
      price: "USD 600",
      time: "Up to 20 hours",
      includes: [
        "Acceptance checks agreed before the start",
        "Code, tests and setup notes",
        "Progress you can open during the work",
      ],
      excludes: "hosting and other provider fees, and work outside the agreed checks.",
    },
  ],
  stepsTitle: "How it works",
  steps: [
    { title: "Tell me the problem", text: "Send what you have now, the result you want and the date you need it." },
    { title: "Agree on the scope", text: "I send the price, what is included and how we will check it." },
    { title: "Work and review", text: "You see progress. After delivery you have seven days to test it." },
  ],
  proofTitle: "See my work first",
  proof: [
    { text: "Client ratings and reviews are public on Fastwork, a Thai freelance marketplace.", linkLabel: "Open Fastwork profile", href: FASTWORK },
    { text: "Try a free check of one online-store page. The report is in Thai.", linkLabel: "Try the store check", href: STORE_CHECK },
  ],
  contactTitle: "Not sure which one fits?",
  contactText: "Describe the problem in a few lines. If I am not the right person, I will say so.",
  contactLabel: "Contact me",
};

const th: ServicesContent = {
  title: "บริการ",
  description:
    "รับทำเว็บหน้าเดียว แชตบอต ตรวจ SEO และสอนสร้างเว็บด้วย AI บอกราคา ขอบเขต และวันส่งก่อนเริ่มงาน",
  intro: "งานขนาดเล็กที่บอกราคา สิ่งที่จะได้ และวิธีตรวจรับให้ชัดก่อนเริ่ม",
  includesLabel: "สิ่งที่ได้",
  excludesLabel: "ไม่รวม",
  timeLabel: "ระยะเวลา",
  services: [
    {
      id: "seo",
      name: "ตรวจ SEO",
      summary: "สำหรับเว็บที่มี Google Search Console แล้ว และอยากรู้ว่าควรแก้อะไรก่อน",
      price: "เริ่ม 6,900 บาท",
      time: "3–5 วันทำการ",
      includes: [
        "เป้าหมายที่วัดได้ 1 เรื่อง พร้อมตัวเลขก่อนเริ่ม",
        "สาเหตุที่น่าจะเป็น พร้อมหลักฐาน",
        "รายการแก้ไขเรียงตามความสำคัญ",
        "ทำรายงานรายเดือนต่อได้ เริ่ม 14,900 บาท",
      ],
      excludes: "การแก้เว็บ เขียนบทความ ทำลิงก์ และการรับประกันอันดับ",
    },
    {
      id: "chatbot",
      name: "แชตบอตตอบคำถาม",
      summary: "สำหรับร้านที่ลูกค้าถามเรื่องเดิมซ้ำทุกวัน",
      price: "10,000 บาท",
      time: "5 วันทำการ",
      includes: [
        "1 ช่องทาง เช่น LINE OA, Facebook หรือหน้าเว็บ",
        "คำถามและคำตอบที่คุณอนุมัติไม่เกิน 30 ข้อ",
        "ส่งต่อให้คนเมื่อบอทไม่รู้คำตอบ",
        "ทดสอบก่อนส่ง และสอนใช้งาน",
      ],
      excludes: "ค่าบริการ AI หรือช่องแชต และการรับประกันว่าบอทตอบถูกทุกครั้ง",
    },
    {
      id: "one-page",
      name: "เว็บหน้าเดียว",
      summary: "สำหรับธุรกิจที่อยากให้ลูกค้าอ่านข้อมูลครบแล้วติดต่อได้ทันที",
      price: "4,850 บาท",
      time: "5 วันทำการ",
      includes: [
        "ไม่เกิน 6 ส่วน ใช้บนมือถือได้",
        "ปุ่มติดต่อหรือฟอร์ม 1 จุด",
        "ข้อมูลพื้นฐานสำหรับ Google",
        "แก้ไข 2 รอบ",
      ],
      excludes: "ร้านค้า ระบบสมาชิก ค่าโดเมน และการเขียนเนื้อหาทั้งหมด",
    },
    {
      id: "course",
      name: "สอนสร้างเว็บด้วย AI",
      summary: "เรียนตัวต่อตัวจากโจทย์ของคุณ เหมาะกับคนที่ยังเขียนโค้ดไม่เป็น",
      price: "7,500 บาท",
      time: "นัดวันเรียนร่วมกัน",
      includes: [
        "สร้างเว็บของตัวเอง 1 หน้าและนำขึ้นออนไลน์",
        "ฝึกสั่ง AI ตรวจงาน และแก้ปัญหา",
        "โค้ดและบัญชีเป็นของคุณ",
      ],
      excludes: "ค่าบริการ AI โดเมน ร้านค้า และระบบสมาชิก",
    },
  ],
  stepsTitle: "เริ่มงานอย่างไร",
  steps: [
    { title: "เล่าปัญหา", text: "บอกสิ่งที่มีตอนนี้ ผลที่อยากได้ และวันที่ต้องใช้" },
    { title: "ตกลงขอบเขต", text: "ผมสรุปราคา สิ่งที่รวม และวิธีตรวจรับให้ก่อน" },
    { title: "ทำงานและตรวจรับ", text: "ดูความคืบหน้าได้ระหว่างทำ และมีเวลาทดสอบ 7 วันหลังส่งงาน" },
  ],
  proofTitle: "ดูผลงานก่อนตัดสินใจ",
  proof: [
    { text: "คะแนนและรีวิวจากลูกค้าเปิดให้อ่านบน Fastwork", linkLabel: "ดูโปรไฟล์ Fastwork", href: FASTWORK },
    { text: "ลองตรวจหน้าร้านออนไลน์ 1 หน้า ใช้ฟรี", linkLabel: "ลองตรวจร้าน", href: STORE_CHECK },
  ],
  contactTitle: "ยังไม่แน่ใจว่าควรเลือกอะไร",
  contactText: "เล่าปัญหามาสั้น ๆ ได้เลย ถ้าผมไม่เหมาะกับงาน ผมจะบอกตรง ๆ",
  contactLabel: "ติดต่อผม",
};

export function getServices(locale: string): ServicesContent {
  return locale === "th" ? th : en;
}
