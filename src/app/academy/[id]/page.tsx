import { CONCEPTS } from "@/lib/content";
import { LessonClient } from "@/components/pages/LessonClient";

// Pre-render every lesson so the site also works as a static export (GitHub Pages).
export const dynamicParams = false;
export function generateStaticParams() {
  return CONCEPTS.map((c) => ({ id: c.id }));
}

export default function Page() {
  return <LessonClient />;
}
