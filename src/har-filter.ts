import * as fs from 'fs';
import * as path from 'path';
import { PLACEHOLDERS, redactHarEntry } from './credentials';

const DEFAULT_REDACT_FIELDS = ['access_token', 'api_key', 'api_secret', 'auth_token', 'refresh_token'];

export function generateHarConfig(redactUrlParams: boolean = false, harPath: string = './har_out/{run-id}'): { path: string; mode: string } {
  if (redactUrlParams) { return { path: harPath, mode: 'full' }; }
  return { path: harPath, mode: 'inline' };
}

export function postProcessHarFile(harPath: string, credentialFields: string[] = []): boolean {
  if (!fs.existsSync(harPath)) { console.warn(`HAR file not found: ${harPath}`); return false; }
  const harContent = fs.readFileSync(harPath, 'utf-8');
  const har = JSON.parse(harContent);
  let modified = false;
  if (har.log && har.log.entries) {
    for (const entry of har.log.entries) {
      for (const field of credentialFields) {
        if (entry.request && entry.request.url) {
          try { const u = new URL(entry.request.url); const v = u.searchParams.get(field); if (v) { u.searchParams.set(field, PLACEHOLDERS.credential); entry.request.url = u.toString(); modified = true; } } catch {}
        }
        if (entry.request && entry.request.queryString && Array.isArray(entry.request.queryString)) {
          entry.request.queryString = entry.request.queryString.map((qs: any) => { if (qs.name === field) { qs.value = PLACEHOLDERS.credential; modified = true; } return qs; });
        }
        if (entry.redirectURL) {
          try { const u = new URL(entry.redirectURL); const v = u.searchParams.get(field); if (v) { u.searchParams.set(field, PLACEHOLDERS.credential); entry.redirectURL = u.toString(); modified = true; } } catch {}
        }
      }
    }
  }
  if (modified) { fs.writeFileSync(harPath, JSON.stringify(har, null, 2)); }
  return modified;
}

export function validateHarRedaction(harPath: string, credentialFields: string[]): { valid: boolean; unredacted: string[] } {
  if (!fs.existsSync(harPath)) { return { valid: false, unredacted: ['file-not-found'] }; }
  const harContent = fs.readFileSync(harPath, 'utf-8');
  const har = JSON.parse(harContent);
  const unredacted: string[] = [];
  if (har.log && har.log.entries) {
    for (const entry of har.log.entries) {
      if (entry.request && entry.request.url) {
        for (const field of credentialFields) {
          try { const u = new URL(entry.request.url); const v = u.searchParams.get(field); if (v && v !== PLACEHOLDERS.credential) { unredacted.push(`${field} in url`); } } catch {}
        }
      }
      if (entry.request && entry.request.queryString && Array.isArray(entry.request.queryString)) {
        for (const qs of entry.request.queryString) { if (credentialFields.includes(qs.name)) { if (qs.value && qs.value !== PLACEHOLDERS.credential) { unredacted.push(`${qs.name} in queryString`); } } }
      }
      if (entry.redirectURL) {
        for (const field of credentialFields) {
          try { const u = new URL(entry.redirectURL); const v = u.searchParams.get(field); if (v && v !== PLACEHOLDERS.credential) { unredacted.push(`${field} in redirectURL`); } } catch {}
        }
      }
    }
  }
  return { valid: unredacted.length === 0, unredacted: [...new Set(unredacted)] };
}

export { PLACEHOLDERS, DEFAULT_REDACT_FIELDS };
export type { CredentialRedactionConfig };
