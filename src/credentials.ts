export const PLACEHOLDERS: Record<string, string> = {
  credential: '<redacted>',
  password: '••••••••',
  cookie: '<cookie-removed>',
  authorization: '<authorization-removed>',
};

export type CredentialField =
  | 'access_token'
  | 'api_key'
  | 'api_secret'
  | 'auth_token'
  | 'refresh_token'
  | 'password'
  | 'authorization'
  | 'cookie';

export interface CredentialRedactionConfig {
  fields?: CredentialField[];
  redactCookies: boolean;
  redactAuthorization: boolean;
  redactUrlParams: boolean;
  customPlaceholders?: Record<string, string>;
}

export function redactCredentialValues(
  input: string,
  config: CredentialRedactionConfig = {}
): string {
  const { fields, redactCookies = true, redactAuthorization = true, redactUrlParams = true, customPlaceholders } = config;

  let result = input;
  const fieldsToRedact: CredentialField[] = fields ? fields : Object.keys(PLACEHOLDERS) as CredentialField[];

  // Build placeholders ensuring all needed keys exist
  const ph: Record<string, string> = {};
  for (const key of Object.keys(PLACEHOLDERS)) { ph[key] = PLACEHOLDERS[key as keyof typeof PLACEHOLDERS]; }
  if (customPlaceholders) { Object.assign(ph, customPlaceholders); }

  // 1. Redact URL query parameters
  if (redactUrlParams && fieldsToRedact.length > 0) {
    result = redactUrlParameters(result, fieldsToRedact, ph);
  }

  // 2. Redact authorization headers
  if (redactAuthorization) {
    result = result.replace(/Authorization:\s*[^\r\n]*/gi, 'Authorization: ' + ph.authorization);
  }

  // 3. Redact cookie headers and values
  if (redactCookies) {
    result = result.replace(/Cookie:\s*[^\r\n]*/gi, 'Cookie: ' + ph.cookie);
    result = result.replace(/(?:^|\?)cookie=[^&]*/gi, (m: string) => m.replace(/cookie=[^&]*/, 'cookie=' + ph.cookie));
    result = result.replace(/;?\s*cookie=[^;]*/gi, (m: string) => m.replace(/cookie=[^;]*/, ';cookie=' + ph.cookie));
  }

  // 4. Password redaction
  if (fieldsToRedact.includes('password')) {
    result = result.replace(/["'`]\s*password\s*[:=]\s*["'`][^"'`]+/gi, () => '"' + ph.password + '"');
  }

  return result;
}

function redactUrlParameters(url: string, fields: CredentialField[], placeholders: Record<string, string>): string {
  try {
    const u = new URL(url);
    for (const field of fields) {
      const v = u.searchParams.get(field);
      if (v !== null) { u.searchParams.set(field, placeholders[field]); }
    }
    return u.toString();
  } catch { return url; }
}

export function redactHarEntry(entry: any, config: CredentialRedactionConfig = {}): void {
  const { fields, redactUrlParams = true } = config;
  const fieldsToRedact = fields || Object.keys(PLACEHOLDERS).filter(k => k !== 'personalData') as CredentialField[];

  if (redactUrlParams && fieldsToRedact.length > 0) {
    if (entry.request && entry.request.url) {
      entry.request.url = redactUrlParameters(entry.request.url, fieldsToRedact, { ...PLACEHOLDERS, ...(config.customPlaceholders || {}) });
    }
    if (entry.request && entry.request.queryString && Array.isArray(entry.request.queryString)) {
      entry.request.queryString = entry.request.queryString.map((qs: any) => {
        if (qs.name && fieldsToRedact.includes(qs.name as CredentialField)) { qs.value = PLACEHOLDERS.credential; }
        return qs;
      });
    }
    if (entry.redirectURL) {
      entry.redirectURL = redactUrlParameters(entry.redirectURL, fieldsToRedact, { ...PLACEHOLDERS, ...(config.customPlaceholders || {}) });
    }
  }
}

export function scrubHarFile(harContent: string, config: CredentialRedactionConfig = {}): string {
  try {
    const har = JSON.parse(harContent);
    if (har.log && har.log.entries) {
      har.log.entries.forEach((entry: any) => { redactHarEntry(entry, config); });
    }
    return JSON.stringify(har, null, 2);
  } catch { return harContent; }
}
