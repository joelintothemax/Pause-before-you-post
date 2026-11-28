# Architecture notes

## Trust boundaries
- Android client is untrusted.
- Public Edge Functions validate every input, enforce quotas and write reports.
- The client never receives a service-role/secret key.
- Moderator dashboard uses authenticated staff identities and server-side authorization.
- Report data and evidence are private by default.

## Anonymous report credentials
At report creation, the server generates:
- a high-entropy public reference (for locating the record)
- a separate high-entropy secret tracking token (for proving access)

Store only a strong hash of the tracking token. Never store the raw token.
Return the raw token once to the reporter. Do not expose report rows through direct
anonymous table reads. Rate-limit creation and tracking attempts.

## Evidence
- Private bucket only.
- Allow-list MIME types and enforce byte limits server-side.
- Generate opaque object paths; do not trust client filenames.
- Use short-lived signed URLs after authorization.
- Consider malware scanning and image/video metadata stripping before pilot launch.
- Do not accept executable files.

## Moderation
- Staff login required.
- Roles: reviewer, safeguarding lead, administrator.
- Every status change and evidence access is audited.
- Internal notes are never visible to reporters.
- Reporters can receive limited public updates through their tracking credential.

## Safeguarding
Define triage procedures before accepting real reports, including imminent danger,
child protection, sexual exploitation, threats, blackmail, and non-consensual imagery.
The app must state that it is not an emergency response service.
