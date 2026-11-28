# Pause Before You Post

Android-first anonymous incident reporting platform for Nigeria.

## Current implementation
- Native Android app built with Kotlin and Jetpack Compose.
- Anonymous report submission through a Supabase Edge Function.
- Categories are loaded from the Supabase database.
- A report reference and a separate one-time tracking secret are issued on submission.
- Report status and public updates can be checked using both credentials.
- The tracking secret is stored only as a SHA-256 hash in the database.
- Submission and tracking requests have server-side rate limits.
- Report tables remain protected by RLS; the Android app does not query them directly.

## Backend
- Supabase project: `pimkmtudpdqunflyfrac`
- Edge Function: `anonymous-reports`
- Function URL: `https://pimkmtudpdqunflyfrac.supabase.co/functions/v1/anonymous-reports`
- Storage bucket: `report-evidence` (private; upload flow is not connected yet)

The Android app contains only the Supabase URL and publishable key. The service-role/secret key stays on the server and must never be added to the Android project.

## Build
1. Open this repository in Android Studio.
2. Install Android SDK 35 and use JDK 17.
3. Allow Gradle sync.
4. Run the app on an emulator or Android device with internet access.

The repository currently does not include a Gradle wrapper. Android Studio may prompt you to generate/use one.

## Not yet implemented
- Evidence uploads and secure signed download access.
- Anonymous two-way messaging.
- Moderator web dashboard and staff authentication.
- Safeguarding triage workflow and operational escalation.
- Automated tests, device testing and production release hardening.

## Safety and privacy
This is not an emergency response service. Do not use it as the sole response to immediate danger.
Anonymity is not absolute: network infrastructure may process technical metadata. The app avoids asking
for reporter identity, but users should avoid including identifying details in their report unless needed.

Do not use the current preview for real-world launch until the safeguarding process, privacy notice,
retention policy, moderator access controls, evidence scanning and legal review are complete.
