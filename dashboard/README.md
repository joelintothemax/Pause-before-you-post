# Moderator dashboard

The dashboard is a Vite static site in this directory. It uses Supabase Auth for staff sign-in and calls the `moderator-api` Edge Function. It never receives the service-role key.

## Deploy on Vercel

Create a Vercel project from this GitHub repository:
- Root Directory: `dashboard`
- Framework: Vite
- Install Command: `npm ci`
- Build Command: `npm run build`
- Output Directory: `dist`

The Supabase SDK is installed from npm and bundled by Vite; the app does not rely on a third-party CDN script loading at runtime. The project URL and publishable key are in `src/main.js`. These are public client values, not secrets. Never add a service-role key to this directory.

## Create the first moderator

1. In Supabase Dashboard → Authentication → Users, invite the moderator's work email. Require a strong password and MFA for staff accounts where available.
2. Copy that user's Auth UID.
3. In Supabase SQL Editor, run the following after replacing the placeholders. Give the first administrator role only to a trusted safeguarding owner.

```sql
insert into public.moderators (user_id, display_name, role, active)
values ('AUTH_USER_UUID', 'DISPLAY NAME', 'administrator', true);
```

Allowed roles: `reviewer`, `safeguarding_lead`, `administrator`. Deactivate staff by setting `active=false`; do not delete audit history.

## Evidence review

New uploads are quarantined. They do not receive a download URL in the dashboard until a safeguarding lead or administrator approves them. The current build provides manual approve/reject controls; it does **not** include automated malware scanning, image metadata stripping, or illegal-content detection. Do not open or download unknown files on a personal device. Set up a controlled malware-scanning and safeguarding process before real reports are accepted.

## Important launch blockers

- Configure MFA, staff onboarding/offboarding and incident response.
- Complete privacy notice, retention/deletion rules, child safeguarding policy, DPIA and Nigeria Data Protection Act review.
- Add malware scanning and file sanitisation before evidence is made available to staff.
- Restrict CORS and add monitoring/alerts, backup and restore drills.
- Run integration tests with synthetic reports only.
