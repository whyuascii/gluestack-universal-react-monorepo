/**
 * Cloudflare Turnstile server-side verification (env-gated CAPTCHA).
 *
 * ENV-GATED: verification only runs when TURNSTILE_SECRET_KEY is set. When it is
 * absent (local dev, CI, or any deploy before the secret is wired) verifyTurnstile
 * returns `true` immediately so nothing is blocked. Once the secret IS set the
 * check is enforced and FAILS CLOSED on any upstream error.
 *
 * The secret is read from process.env only and is NEVER logged.
 *
 * @see https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 */

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface SiteVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

/**
 * Verify a Turnstile token against Cloudflare's siteverify endpoint.
 *
 * @param token The `cf-turnstile-response` token from the client widget.
 * @param ip    Optional client IP for Cloudflare's optional remoteip check.
 * @returns `true` if verification passed OR if Turnstile is disabled (no secret).
 *          `false` when the secret is set and the token is missing/invalid, or on
 *          any upstream/network error (fail closed).
 */
export async function verifyTurnstile(
  token: string | undefined | null,
  ip?: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // ENV GATE: no secret -> Turnstile is inert -> allow the request.
  if (!secret) return true;

  // Secret is set: a token is now required.
  if (!token || token.trim().length === 0) return false;

  try {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    if (ip) body.set("remoteip", ip);

    const res = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    // FAIL CLOSED: a configured secret means we want the check, so treat an
    // unavailable siteverify endpoint as a failed verification.
    if (!res.ok) {
      console.error("[turnstile] siteverify returned non-OK status:", res.status);
      return false;
    }

    const data = (await res.json()) as SiteVerifyResponse;
    if (!data.success) {
      // Log only the coded reason — never the token or secret.
      console.warn("[turnstile] verification failed:", data["error-codes"] ?? []);
    }
    return data.success === true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[turnstile] verification request errored:", message);
    return false; // fail closed
  }
}
