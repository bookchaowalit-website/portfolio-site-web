# ADR-0007 — Build เว็บจริงบน GitHub Actions แล้วส่งไฟล์สำเร็จขึ้น Vercel

- Status: **accepted** — 2027-01-02 (แทน [ADR-0002](ADR-0002-vercel-git-deploy-ci-not-gating.md))

## Context
Vercel Pro คิดเงินค่า build ตาม CPU minutes และเป็นส่วนใหญ่ของค่าใช้จ่าย เจ้าของไม่ต้องการจ่ายค่า build
repo นี้ public จึงใช้ GitHub-hosted runner ได้ฟรี

## Decision
`deploy-production.yml` build `main` ด้วย `vercel build` แล้วส่งด้วย `vercel deploy --prebuilt --skip-domain`
จากนั้น `vercel promote`, รัน `scripts/deploy-smoke.sh` และ `vercel rollback` ไปตัวก่อนหน้าเมื่อตรวจไม่ผ่าน
`vercel.json` ปิดการ build `main` ผ่าน Git; branch `preview/**` ยัง build บน Vercel

## Evidence
`vercel inspect` วันที่ 2027-01-02: build บน Vercel 8 CPU minutes ต่อครั้ง, แบบ prebuilt 2 CPU minutes

## Consequences
- + ค่า build ต่อครั้งลด 75% และ push ที่แก้แค่เอกสารไม่ใช้เวลาของ Vercel เลย
- + rollback อัตโนมัติเมื่อ smoke check ไม่ผ่าน
- − ไม่เป็นศูนย์: Vercel ยังใช้เครื่องแตกไฟล์ คิดขั้นต่ำ 1 นาที x 2 vCPU
- − มี deploy token ใน GitHub (เฉพาะโปรเจกต์นี้, environment `vercel-production`, เฉพาะ `main`, หมดอายุ 2028-01-02)
- − CI สีแดงยังไม่หยุด deploy เหมือนเดิม
