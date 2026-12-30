//@ts-nocheck
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

export interface SandboxConfig {
  profileDir: string;
  ignoreHostCredentials: boolean;
  enablePlaywrightSandbox: boolean;
  approvedOrigins: string[];
  showNetworkPermissions: boolean;
  disableRawCapture: boolean;
  cleanupOnFailure: boolean;
}

export function createDisposableProfile(config: SandboxConfig): string {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rae-sandbox-'));

  const profilePrefs = {
    profile: {
      password_manager_enabled: false,
      profile_password_manager_enabled: false,
      auto_select_window: false,
    },
    credentials: { stored_password_enabled: false },
    permissions: { geolocation: false, notifications: false },
  };

  fs.writeFileSync(path.join(profileDir, 'prefs.json'), JSON.stringify(profilePrefs, null, 2));
  fs.writeFileSync(path.join(profileDir, 'sandbox-config.json'), JSON.stringify(config, null, 2));

  return profileDir;
}

export function isOriginApproved(origin: string, approvedOrigins: string[]): boolean {
  if (approvedOrigins.length === 0) return true;
  return approvedOrigins.some(approved => {
    const a = approved.replace(/\/$/, '');
    const o = origin.replace(/\/$/, '');
    return a === o || o.endsWith('.' + a) || o.startsWith(a + '.');
  });
}

export function verifyNetworkPermissions(config: SandboxConfig): string | null {
  const issues: string[] = [];
  if (config.disableRawCapture) issues.push('raw capture is disabled');
  if (config.cleanupOnFailure) issues.push('temp files cleaned on failure');
  if (config.ignoreHostCredentials) issues.push('host credentials ignored');
  return issues.length === 0 ? null : `Network permission notes: ${issues.join(', ')}`;
}

export function createSandboxedContext(config: SandboxConfig) {
  const profileDir = createDisposableProfile(config);
  const permissions: string[] = [];
  if (config.showNetworkPermissions) permissions.push('geolocation');
  return { profileDir, contextOptions: { userDataDir: profileDir, permissions } };
}
