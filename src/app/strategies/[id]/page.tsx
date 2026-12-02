import { STRATEGIES } from "@/lib/content";
import { StrategyClient } from "@/components/pages/StrategyClient";

export const dynamicParams = false;
export function generateStaticParams() {
  return STRATEGIES.map((s) => ({ id: s.id }));
}

export default function Page() {
  return <StrategyClient />;
}
