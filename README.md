# Pause Before You Post

Android-first anonymous incident reporting platform for Nigeria.

## Client and dashboard
- Kotlin + Jetpack Compose Android application.
- Android client flows for anonymous report submission and tracking, evidence and evidence-link requests, and reporter messaging.
- Moderator dashboard source in `dashboard/`, using Supabase Auth and requesting report review, status, evidence, link and messaging actions from its configured Edge Function.
- Dashboard responses are rendered with DOM text APIs; clickable evidence links are restricted to HTTPS URLs.
- These bullets describe behavior visible in this repository. They do not confirm that the remote Supabase functions, database, policies, or Storage controls are deployed or secure.

## Backend
- The Android and dashboard clients are configured for Supabase project `pimkmtudpdqunflyfrac` and request the `anonymous-reports` and `moderator-api` Edge Functions.
- The configured project and function names are client settings, not confirmation of current deployment state.
- Never place a Supabase service-role key in Android or dashboard code; if used, it must be restricted to trusted server-side code.

**Backend verification limitation:** Supabase Edge Function source and database migrations are not included in this repository. The Android and dashboard sources document the client request flows, but cannot prove that the deployed handlers, RLS policies, Storage rules, or moderation checks enforce the intended controls. Verify the live backend before using real reports; see [backend API and security](docs/backend-api.md).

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
- Live Supabase configuration was not accessible for verification during this review; historical notes about RLS, rate limits, audit logging, or Storage controls must not be treated as current facts.
- The app is not an emergency response service. Do not use it as the sole response to immediate danger.

Anonymity is not absolute: network infrastructure may process technical metadata. Avoid collecting names or contact details unless essential to the incident response.
