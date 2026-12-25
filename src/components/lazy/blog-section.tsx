"use client";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";
import { useLocale, useTranslations } from 'next-intl';
import { StickyNote } from '@/components/ui/notebook-elements';
import { SectionHeading, textLink } from '@/components/lazy/section-heading';

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readTime: string;
}

export function BlogSection({ blogPosts = [] }: { blogPosts?: BlogPost[] }) {
  const t = useTranslations('home');
  const locale = useLocale();

  return (
    <section className="space-y-8">
      <SectionHeading action={<Link href="/blog" className={textLink}>{t('readAllPosts')}</Link>}>
        {t('latestBlogTitle')}
      </SectionHeading>
      {t.has('blogLanguageNote') && <p className="text-base text-muted-foreground">{t('blogLanguageNote')}</p>}
      <div>
        {blogPosts.length === 0 ? (
          <div className="border border-dashed border-border px-6 py-12 text-center space-y-4">
            <p className="text-sm text-muted-foreground">{t('blogEmpty')}</p>
            <Button asChild>
              <Link href="/blog">{t('blogEmptyCta')}</Link>
            </Button>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:[&>*:last-child:nth-child(odd)]:col-span-2 lg:[&>*:last-child:nth-child(odd)]:col-span-1">
          {blogPosts.map((post, index) => {
            const colors: Array<"yellow" | "pink" | "green" | "blue"> = ["yellow", "pink", "green"];
            return (
            // The sticky note is rotated and clip-pathed, which cuts off a ring
            // drawn on it; the focus outline goes on this unclipped link.
            <Link
              key={post.slug || index}
              href={{pathname: '/blog/[slug]', params: {slug: post.slug}}}
              className="block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <StickyNote color={colors[index % 3]} rotation={0} className="cursor-pointer h-full p-5">
                <div className="space-y-3">
                  <h3 className="text-lg font-bold line-clamp-2 text-[#161616] dark:text-[#ededed]">{post.title}</h3>
                  <p className="text-base line-clamp-2 text-[#595959] dark:text-[#b4b4b4]">{post.excerpt}</p>
                  <div className="flex items-center justify-between text-sm text-[#595959] dark:text-[#b4b4b4]">
                    <span>{new Date(post.publishedAt).toLocaleDateString(locale === 'th' ? 'th-TH' : 'en-US', { timeZone: 'UTC' })}</span>
                    <span>{post.readTime}</span>
                  </div>
                </div>
              </StickyNote>
            </Link>
            );
          })}
        </div>
        )}
      </div>
    </section>
  );
}
