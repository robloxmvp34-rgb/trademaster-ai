import "server-only";

/** Server-side view of which integrations are configured. Never returns secret values. */
export function integrationStatus() {
  const has = (k: string) => typeof process.env[k] === "string" && process.env[k]!.trim().length > 0;
  return {
    supabase: has("NEXT_PUBLIC_SUPABASE_URL") && has("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    ai: has("ANTHROPIC_API_KEY"),
    youtube: has("YOUTUBE_API_KEY"),
    marketData: process.env.ENABLE_PUBLIC_MARKET_DATA !== "false",
    calendar: has("FINNHUB_API_KEY"),
  };
}
export type IntegrationStatus = ReturnType<typeof integrationStatus>;
