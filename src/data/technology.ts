import { allProjects } from "./app-projects.ts";
import { th } from "./technology-th.ts";

/** One work of the technology portfolio, as the registry publishes it (technology-portfolio.json). */
export type Work = {
  id: string;
  name: string;
  level: number;
  fields: string[];
  solution: string;
  limits: string[];
  stack: string[];
  demo: string | null;
  case_study: string | null;
  source: string | null;
};

type Subdomain = { id: string; name: string; level: number; works: string[] };
type Field = { id: string; name: string; name_th: string; level: number; proven: number; subdomains: Subdomain[] };
export type Portfolio = { measured_at: string; fields: Field[]; works: Work[] };

/** A work without a case study link in the data uses the project of the same name, if there is one. */
const slugs = new Set(allProjects.map((p) => p.slug));

/** From this level a work is usable and has tests. */
export const PROVEN = 3;

const copy = {
  en: {
    title: "Work by technology",
    description: "What I have built in each field of technology, how far each piece got, and where to try it or read the code.",
    intro:
      "Every piece here has a level worked out from what can be checked: tests, documents and a running system. No level is raised by hand.",
    fields: "fields with working proof",
    areas: "areas inside them",
    demos: "pieces to try now",
    checked: "Last checked",
    fieldsTitle: "Fields",
    notYet: "Nothing public to show yet",
    worksTitle: "The work",
    limit: "Limit",
    demo: "Try it",
    caseStudy: "Case study",
    source: "Code",
    piece: "piece",
    pieces: "pieces",
    of: "of",
    areasShort: "areas",
    ai: "How it was made: I decide the problem, the scope and what is accepted, and I run the systems. AI coding agents write most of the code.",
    levels: {
      6: ["Paid for", "Clients have paid for this kind of work."],
      5: ["Running", "In real use on a live system."],
      4: ["Tested and documented", "Ten or more automated tests, checked on every change, with a written guide."],
      3: ["Working", "It works and has tests, but the last check is older than the code, or the guide is thin."],
      2: ["Prototype", "Made to show an idea."],
    } as Record<number, [string, string]>,
  },
  th: {
    title: "ผลงานตามเทคโนโลยี",
    description: "ผลงานในแต่ละสาขาเทคโนโลยี แต่ละชิ้นไปถึงขั้นไหน และลองใช้หรืออ่านโค้ดได้ที่ไหน",
    intro:
      "ทุกชิ้นมีระดับที่คิดจากสิ่งที่ตรวจได้จริง คือการทดสอบ เอกสาร และระบบที่เปิดใช้อยู่ ไม่มีชิ้นไหนที่ปรับระดับขึ้นเอง",
    fields: "สาขาที่มีผลงานใช้ได้จริง",
    areas: "ด้านย่อยในสาขาเหล่านั้น",
    demos: "ชิ้นที่ลองได้ตอนนี้",
    checked: "ตรวจล่าสุด",
    fieldsTitle: "สาขา",
    notYet: "ยังไม่มีผลงานที่เปิดให้ดูได้",
    worksTitle: "ผลงาน",
    limit: "ข้อจำกัด",
    demo: "ลองใช้",
    caseStudy: "เรื่องราวของงาน",
    source: "โค้ด",
    piece: "ชิ้น",
    pieces: "ชิ้น",
    of: "จาก",
    areasShort: "ด้าน",
    ai: "วิธีทำงาน: ผมกำหนดโจทย์ ขอบเขต และเกณฑ์ที่ยอมรับ และเป็นคนดูแลระบบ ส่วนโค้ดส่วนใหญ่เขียนโดย AI",
    levels: {
      6: ["มีลูกค้าจ่ายเงิน", "มีลูกค้าจ้างงานแบบนี้แล้ว"],
      5: ["เปิดใช้จริง", "ใช้งานจริงอยู่บนระบบที่เปิดอยู่"],
      4: ["ทดสอบแล้วมีเอกสาร", "มีการทดสอบอัตโนมัติตั้งแต่สิบข้อ ตรวจทุกครั้งที่แก้ และมีคู่มือ"],
      3: ["ใช้งานได้", "ใช้ได้และมีการทดสอบ แต่ผลตรวจล่าสุดเก่ากว่าโค้ด หรือคู่มือยังสั้น"],
      2: ["ต้นแบบ", "ทำขึ้นเพื่อแสดงแนวคิด"],
    } as Record<number, [string, string]>,
  },
};

/** Text and data of the page. The site's own addresses become paths, so that a Thai reader stays on the Thai pages. */
export function getTechnology(locale: string, data: Portfolio) {
  const thai = locale === "th";
  const c = thai ? copy.th : copy.en;
  const works = data.works
    .filter((w) => w.level >= 2)
    .sort((a, b) => b.level - a.level || Number(Boolean(b.demo)) - Number(Boolean(a.demo)) || a.name.localeCompare(b.name))
    .map((w) => ({
      id: w.id,
      name: w.name,
      level: w.level,
      stack: w.stack,
      solution: thai ? (th[w.id]?.[0] ?? w.solution) : w.solution,
      limit: thai ? (th[w.id]?.[1] ?? w.limits[0]) : w.limits[0],
      demo: w.demo,
      caseStudy: w.case_study?.split("/en/projects/")[1] ?? (slugs.has(w.id) ? w.id : null),
      source: w.source,
    }));
  const names = new Map(works.map((w) => [w.id, w.name]));
  const fields = data.fields.map((f) => ({
    id: f.id,
    name: thai ? f.name_th : f.name,
    otherName: thai ? f.name : null,
    level: f.level,
    proven: f.subdomains.filter((s) => s.level >= PROVEN).length,
    total: f.subdomains.length,
    areas: f.subdomains
      .map((s) => ({ name: s.name, works: s.works.filter((id) => names.has(id)).map((id) => ({ id, name: names.get(id) as string })) }))
      .filter((s) => s.works.length > 0),
  }));
  return {
    ...c,
    checkedOn: new Intl.DateTimeFormat(thai ? "th-TH" : "en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(data.measured_at)),
    totals: {
      fields: [fields.filter((f) => f.level >= PROVEN).length, fields.length],
      areas: [fields.reduce((n, f) => n + f.proven, 0), fields.reduce((n, f) => n + f.total, 0)],
      demos: works.filter((w) => w.demo).length,
    },
    shown: fields.filter((f) => f.level >= PROVEN && f.areas.length > 0),
    missing: fields.filter((f) => !(f.level >= PROVEN && f.areas.length > 0)).map((f) => f.name),
    groups: Object.keys(c.levels)
      .map(Number)
      .sort((a, b) => b - a)
      .map((level) => ({ level, name: c.levels[level][0], meaning: c.levels[level][1], works: works.filter((w) => w.level === level) }))
      .filter((g) => g.works.length > 0),
  };
}
