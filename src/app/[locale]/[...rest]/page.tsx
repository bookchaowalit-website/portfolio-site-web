import { notFound } from 'next/navigation';

// Unknown addresses inside a language get src/app/[locale]/not-found.tsx (menu, language and a way back)
// instead of the default page of Next.
export default function UnknownPage() {
  notFound();
}
