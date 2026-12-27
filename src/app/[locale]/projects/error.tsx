"use client";

import { FolderKanban } from "lucide-react";
import { RouteError } from "@/components/route-error";

export default function ProjectsError({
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
      icon={FolderKanban}
      copy={{
        titleEn: "couldn't load projects",
        titleTh: "ไม่สามารถโหลดผลงานได้",
        messageEn: "something went wrong while loading the projects.",
        messageTh: "เกิดข้อผิดพลาดขณะโหลดผลงาน",
      }}
    />
  );
}
