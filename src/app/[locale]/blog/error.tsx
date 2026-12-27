"use client";

import { BookOpen } from "lucide-react";
import { RouteError } from "@/components/route-error";

export default function BlogError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      icon={BookOpen}
      copy={{
        titleEn: "couldn't load blog",
        titleTh: "ไม่สามารถโหลดบล็อกได้",
        messageEn: "something went wrong while loading the blog posts.",
        messageTh: "เกิดข้อผิดพลาดขณะโหลดบทความ",
      }}
    />
  );
}
