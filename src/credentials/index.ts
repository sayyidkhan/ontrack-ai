const ENV_KEY = "ANTROPHIC_API_KEY";

export function getAnthropicKey(): string {
  const v = process.env[ENV_KEY];
  if (!v || v.trim() === "") {
    throw new Error(
      `Missing required env var: ${ENV_KEY}. Set it in .env or .env.local.`,
    );
  }
  return v;
}
