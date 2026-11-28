# Backend API and security

## Anonymous Edge Function

Endpoint:
`POST https://pimkmtudpdqunflyfrac.supabase.co/functions/v1/anonymous-reports`

Requests include the Supabase publishable key in `apikey` and `Authorization` headers. No reporter account is required.

### Load categories
```json
{ "action": "categories" }
```

Returns active category IDs, areas and labels.

### Submit
```json
{
  "action": "submit",
  "area": "school",
  "category_id": "UUID_FROM_CATEGORIES",
  "description": "At least 20 characters describing what happened.",
  "urgency": "normal"
}
```

Returns a reference code and a high-entropy tracking code. The tracking code is returned once only. The database stores its SHA-256 hash, not the raw code. Save both values securely.

### Track
```json
{
  "action": "track",
  "reference_code": "PBP-16_HEX_CHARACTERS",
  "tracking_code": "64_LOWERCASE_HEX_CHARACTERS"
}
```

Returns report status and public updates only. Internal moderator notes are never returned.

## Rate limiting
The database has a server-only rate-limit table and an atomic Postgres function. Requests are keyed using an HMAC of the gateway-provided client address; the raw address is not stored. Current limits are 5 submissions and 20 tracking attempts per 15-minute window per fingerprint. The function fails closed if the rate-limit check fails.

## Security boundaries
- Edge Function uses the Supabase server credential; never place it in Android.
- Edge Function JWT gateway verification is disabled because the reporter is anonymous. The function validates every action and rate-limits submission and tracking.
- Public RLS policies are not granted on report data tables.
- Evidence bucket is private; upload authorization is not yet implemented.
- CORS currently permits all origins because the Android app is a native client. Restrict origins when a web client is introduced.
- This implementation is a development integration, not a production safeguarding certification.
