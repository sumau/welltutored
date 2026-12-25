// What the browser Smokes share: their target and their timeout. The HTTP
// Smokes have their own in shared.py, with the same rules.
const BASE_URL_ENV_KEY = "SMOKE_BASE_URL";
const SMOKE_TIMEOUT_MIN_MS = 100;
const SMOKE_TIMEOUT_MAX_MS = 60_000;
const DEFAULT_TIMEOUT_MS = 15_000;
const SMOKE_TIMEOUT_FORMAT = /^\d+$/;

class SmokeCheckError extends Error {}

function resolveConfiguredBaseUrl(): { value: string; source: string } {
  const explicit = process.env[BASE_URL_ENV_KEY]?.trim();
  if (!explicit) {
    throw new SmokeCheckError(
      `${BASE_URL_ENV_KEY} must name the target of this check. There is no ` +
        `default: the Deployment's origin is committed in fly.toml, and a ` +
        `smoke check that infers its own target is one that can report on a ` +
        `site nobody asked about.`,
    );
  }

  return { value: explicit, source: BASE_URL_ENV_KEY };
}

function parseHttpUrl(value: string, source: string): URL {
  let baseUrl: URL;
  try {
    baseUrl = new URL(value);
  } catch {
    throw new SmokeCheckError(
      `${source} must be an absolute HTTP(S) URL; received "${value}".`,
    );
  }

  if (baseUrl.protocol !== "http:" && baseUrl.protocol !== "https:") {
    throw new SmokeCheckError(
      `${source} must use http or https; received "${baseUrl.protocol}".`,
    );
  }

  baseUrl.pathname = baseUrl.pathname.replace(/\/+$/, "") || "/";
  return baseUrl;
}

export function resolveBaseUrl(): URL {
  const configured = resolveConfiguredBaseUrl();
  return parseHttpUrl(configured.value, configured.source);
}

export function resolveTimeoutMs(): number {
  const rawConfigured = process.env.SMOKE_TIMEOUT_MS;
  const configured =
    rawConfigured === undefined ? DEFAULT_TIMEOUT_MS : Number(rawConfigured);
  if (
    (rawConfigured !== undefined &&
      !SMOKE_TIMEOUT_FORMAT.test(rawConfigured)) ||
    !Number.isSafeInteger(configured) ||
    configured < SMOKE_TIMEOUT_MIN_MS ||
    configured > SMOKE_TIMEOUT_MAX_MS
  ) {
    throw new SmokeCheckError(
      `SMOKE_TIMEOUT_MS must be an integer number of milliseconds between ` +
        `${SMOKE_TIMEOUT_MIN_MS} and ${SMOKE_TIMEOUT_MAX_MS}; received "${rawConfigured}".`,
    );
  }
  return configured;
}
