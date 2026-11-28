# Backend API and security

## Scope and verification status

The Android app and moderator dashboard are configured to call Supabase Edge Functions in project `pimkmtudpdqunflyfrac`. This repository contains the clients but does not contain the Edge Function implementation or database migrations. The request shapes below are read from the current client code; they are not proof that the deployed handlers enforce the documented security controls. Verify the deployed functions, database policies, and Storage configuration before using real reports.

The Supabase project could not be inspected from the connected account during this review. Do not treat historical security statements in this document as a substitute for checking the live configuration.

## Anonymous reporter API

Endpoint:

`POST https://pimkmtudpdqunflyfrac.supabase.co/functions/v1/anonymous-reports`

Requests include the Supabase publishable key in `apikey` and `Authorization` headers. No reporter account is required.

### Load categories

```json
{ "action": "categories" }
```

The client expects category IDs, areas, and labels in the response.

### Submit and track

The client sends `submit` with `area`, `category_id`, `description`, and `urgency`; the response is expected to contain a `reference_code` and a one-time `tracking_code`. `track` sends both values and expects report status and public updates.

```json
{
  "action": "submit",
  "area": "school",
  "category_id": "UUID_FROM_CATEGORIES",
  "description": "At least 20 characters describing what happened.",
  "urgency": "normal"
}
```

```json
{
  "action": "track",
  "reference_code": "PBP-16_HEX_CHARACTERS",
  "tracking_code": "64_LOWERCASE_HEX_CHARACTERS"
}
```

### Evidence and messages

The Android client sends `evidence_prepare` with `reference_code`, `tracking_code`, `file_name`, `content_type`, and `byte_size`. It expects a `signed_url` and `path`, uploads the file with HTTP `PUT`, then sends `evidence_complete` with the same credentials and `path`. Short URL expiry and access restrictions must be verified on the server.

The client also sends `link_add` with `reference_code`, `tracking_code`, an evidence `url`, and `label`; `message_list` with the two report credentials; and `message_send` with those credentials and a `message`.

These actions describe only what the client requests. The deployed function must independently verify the tracking secret, enforce request and file limits, validate MIME and actual object metadata, constrain storage paths, keep evidence private/quarantined, and validate evidence links as absolute HTTPS URLs. The dashboard now refuses to create clickable links unless they use HTTPS, but this client-side check is not a replacement for server-side validation.

## Moderator API

Endpoint:

`POST https://pimkmtudpdqunflyfrac.supabase.co/functions/v1/moderator-api`

The dashboard sends the publishable key in `apikey` and the signed-in staff member's Supabase access token in `Authorization: Bearer …`. Client actions currently include `me`, `list`, `detail`, `update`, `message_send`, `evidence_review`, and `link_review`.

The deployed function must authorize every action against an active moderator record and the required role, validate report IDs and state transitions, keep internal notes private to staff, and audit status, message, evidence, and link actions. The browser must never receive the service-role key.

## Required deployment checks

- Restrict browser CORS to the exact deployed moderator dashboard origins. The Android app is a native client and does not require browser CORS; a wildcard policy is not an appropriate production allowlist.
- Keep report and evidence data private by default. Anonymous reporter access should go through the Edge Functions, not direct table reads.
- Confirm the tracking token is high-entropy, returned once, and stored only as a strong hash; apply server-side rate limits and fail closed if those checks fail.
- Issue short-lived signed Storage URLs only after report-credential or staff-role authorization. Enforce upload size, content type, path, and completion checks on the server.
- Quarantine uploads. Establish controlled malware scanning, image metadata handling, staff access procedures, and retention/deletion rules before real reports are accepted.

Earlier project notes describe rate limits, hashed tracking tokens, RLS, and audit logging, but the relevant server implementation is not versioned here and could not be independently checked in this review. This remains a development integration, not a production safeguarding certification.
