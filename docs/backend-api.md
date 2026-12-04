# Backend API and security

## Scope and live verification

The Android app and moderator dashboard call Supabase project `pimkmtudpdqunflyfrac`. On 2026-12-04, the live project was inspected read-only. It was active and healthy in `eu-west-1`; the deployed `anonymous-reports` and `moderator-api` functions were both active at version 7, with gateway `verify_jwt=false`. The moderator function still validates the Bearer token with `auth.getUser` and requires an active moderator record. The public reporter function is intentionally anonymous-facing.

The live public schema has nine tables, all with RLS enabled and no direct RLS policies. Anonymous and moderator access therefore depends on the Edge Functions' service-role operations; do not add public table policies casually. Six migrations were present in the project, through `20261128180256 add_report_evidence_links`. The private `report-evidence` bucket has a 104,857,600-byte (100 MiB) limit and permits JPEG, PNG, WebP, MP4, QuickTime, and PDF.

Supabase's security check reported leaked-password protection disabled. Its remediation guidance is at [Supabase Auth password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). No production database, Auth, Storage, or function settings were changed during the review.

## Anonymous reporter API

Endpoint:

`POST https://pimkmtudpdqunflyfrac.supabase.co/functions/v1/anonymous-reports`

Requests include the Supabase publishable key in `apikey` and `Authorization` headers. No reporter account is required.

### Load categories

```json
{ "action": "categories" }
```

### Submit and track

The client sends `submit` with `area`, `category_id`, `description`, and `urgency`; the response returns a one-time `tracking_code` with a `reference_code`. `track` sends both values to retrieve status and public updates.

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

The Android client sends `evidence_prepare` with report credentials, filename, content type, and byte size. It expects a signed upload URL and path, uploads the file, then calls `evidence_complete`. Other actions add evidence links and exchange messages.

The deployed v7 flow verifies the tracking secret and declared metadata, limits the bucket to 100 MiB, creates opaque upload paths, and marks completed objects `quarantined`. However, comparing Storage metadata with client-declared MIME/size is not content-signature validation. No malware scanner, sanitization, or image metadata stripping was found in the live function. Quarantined content is only exposed to authorized safeguarding leads/administrators for review; establish controlled scanning and staff procedures before accepting real reports.

## Moderator API

Endpoint:

`POST https://pimkmtudpdqunflyfrac.supabase.co/functions/v1/moderator-api`

The dashboard sends the publishable key in `apikey` and the signed-in staff member's Supabase access token in `Authorization: Bearer …`. Actions include `me`, `list`, `detail`, `update`, `message_send`, `evidence_review`, and `link_review`. The deployed function checks the user session and active moderator role server-side; the browser must never receive the service-role key.

The deployed v7 `detail` action selected and returned `tracking_secret_hash` to moderators. The staged source in this branch removes that field from the select/response. The hash is not the plaintext tracking code, but it is unnecessary sensitive data.

## Findings and staged changes

The live v7 sources used `Access-Control-Allow-Origin: *` on both functions. This branch stages exact-origin CORS behavior using the `PBP_ALLOWED_ORIGINS` environment variable. **Before deploying either staged function, set that variable to a comma-separated list of exact origins** (scheme and host, no path), including the real moderator-dashboard production origin and any approved preview origins. No production origin was guessed. The Android native client does not require browser CORS. CORS is not an authorization mechanism.

The live `evidence_prepare` action had no rate limit. This branch stages a limit of five valid evidence-preparation attempts per fingerprint per 15-minute window. Applying it requires the included migration to add `evidence_prepare` to the existing counter constraint and RPC. The check fails closed if the RPC errors.

Audit-log inserts are unchecked in the deployed functions. Several moderator mutations and their audit insert are separate requests; `moderator-api` can update report status before a report-update or audit insert fails. This is a transactional integrity gap and is **not fixed** in this staged change. It needs transaction-safe database RPCs for the affected mutations, not only an error check after the fact.

The live Auth leaked-password protection warning is **not changed** by this branch. Enable it in Supabase Auth settings and validate the effect on signup/password changes before treating the warning as resolved.

## Deployment and safeguarding cautions

This repository previously contained no Edge Function source or migration history, while the live project already has six migrations. The staged function files are a versioned copy of the inspected v7 behavior with limited changes; the new migration is not yet applied. Recover/reconcile the six historical migrations before relying on `supabase db push`; do not assume this partial migration directory is a complete deployable history.

The live evidence bucket is private and capped at 100 MiB. The six live migrations and zero direct public RLS policies were verified separately from this branch. Keep report data private and continue routing access through authenticated/credential-checked functions. No function deployment, migration, Auth setting, Storage setting, merge, or production rollout is performed by this change alone.
