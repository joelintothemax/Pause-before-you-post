# Pause Before You Post

Android-first anonymous incident reporting platform for Nigeria.

## Implemented
- Kotlin + Jetpack Compose Android application.
- Anonymous report submission and report tracking using a one-time secret.
- Private Supabase Storage evidence uploads for photos, screenshots, videos and PDFs using short-lived signed upload URLs.
- HTTPS evidence-link submissions with moderator approval/rejection.
- Evidence upload completion verification against stored object size and MIME metadata.
- Uploaded evidence is quarantined by default; only safeguarding leads and administrators can approve/reject it.
- Anonymous two-way reporter/moderator messaging.
- Staff-only moderator API using Supabase Auth sessions and an explicit active moderator allowlist.
- Moderator dashboard source in `dashboard/` for deployment as a Vercel Vite site.
- Status updates, public reporter updates, internal notes and audit events.
- Server-side rate limiting and private report tables with RLS.

## Backend
- Supabase project: `pimkmtudpdqunflyfrac`
- Reporter function: `anonymous-reports`
- Moderator function: `moderator-api`
- Storage bucket: `report-evidence` (private)
- Service-role key remains server-side and must never be placed in Android or dashboard code.

## Build Android
Open the repository in Android Studio with JDK 17 and Android SDK 36. The CI workflow runs `gradle --no-daemon assembleDebug`. A Gradle wrapper is not yet committed.

## Deploy moderator dashboard
Follow [dashboard/README.md](dashboard/README.md). Vercel project root must be `dashboard`, build command `npm run build`, output `dist`. Create the Vercel project and configure GitHub integration from an account with permission to the Vercel team.

## Moderator provisioning
Create staff accounts in Supabase Auth, then add their Auth UID to `public.moderators`. The first trusted safeguarding owner should be the only initial administrator. See dashboard README for SQL.

## Known limitations — do not launch with real sensitive reports yet
- Physical-device testing and full end-to-end tests have not been completed.
- No automated malware scanning, file sanitisation, or illegal-content detection. Evidence is quarantined pending manual review.
- No automated expiry/deletion job for abandoned pending uploads or retention policy enforcement yet.
- No formal safeguarding escalation rota, emergency response operation, privacy notice, DPIA or legal sign-off yet.
- Dashboard deployment and initial moderator account provisioning are pending.
- Supabase security advisor reports the deliberate default-deny RLS setup as tables with no policies. This is intentional because all reporter access is mediated by Edge Functions; review this architecture before changing any policy.
- The app is not an emergency response service. Do not use it as the sole response to immediate danger.

Anonymity is not absolute: network infrastructure may process technical metadata. Avoid collecting names or contact details unless essential to the incident response.
