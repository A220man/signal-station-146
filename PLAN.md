# Product development plan

Each round completes one feature or repair. Future items are planned, not implemented claims.

## Current round

local-sandboxed-mode

## Roadmap

### local-sandboxed-mode — Local-only sandboxed mode for sensitive sessions

Status: done

Acceptance:
- Session uses disposable browser profile with restricted workspace
- No inheritance of host credentials, agent settings, hooks or unrelated files
- Sandbox and permission checks enabled
- Only approved site origins allowed during capture
- Local model for analysis only, no external uploads or telemetry
- Effective network permissions shown before starting
- Sensitive values (cookies, passwords, tokens, authorization headers, personal data) replaced with placeholders across URLs, payloads, logs, HAR files and generated code
- Caller can supply credentials at runtime
- Raw capture retention disabled by default; temporary files cleaned up even on failure
- Passive capture with no agent-initiated writes, request replay, generated-code execution or automatic dependency installation
- Page content and captured responses treated as untrusted data
- Stop when access is denied
- Preinstalled tools with pinned versions and verified checksums supported
- Useful regression test: synthetic credentials verified absent from model inputs/saved artifacts, no unapproved network requests, no generated code runs

Implementation: `src/sandbox.ts - sandbox profile configuration`, `src/credentials.ts - credential placeholder/replacement logic`, `src/har-filter.ts - HAR redaction filter addressing issue #302`

Tests: `tests/unit/sandbox.test.ts`, `tests/unit/credentials.test.ts`, `tests/integration/har-filter.test.ts`

