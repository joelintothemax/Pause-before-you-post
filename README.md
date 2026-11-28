# Pause Before You Post — Android

Android-first anonymous incident reporting app for Nigeria.

## Product decisions
- Audience: students and social media users
- No reporter accounts or registration
- One central moderation team
- English for v1
- Evidence: photos, screenshots, videos and links
- Android first; iOS later

## Current status
This is the initial Android Studio project scaffold. It contains the app shell and UI navigation only.
It does **not** yet submit reports, upload evidence, or connect to Supabase. Those integrations require
the dedicated backend project and security policies to be configured first.

## Open in Android Studio
1. Install Android Studio with Android SDK 35.
2. Open this folder as an existing Gradle project.
3. Allow Gradle sync.
4. Run the `app` configuration on an emulator or Android device.

If Android Studio asks for a Gradle wrapper, use **File → Sync Project with Gradle Files** or create
a wrapper using the Gradle version supported by your installed Android Gradle Plugin.

## Package
`com.pausebeforeyoupost.app`

## Next implementation milestones
1. Supabase project + migration + private evidence bucket
2. Submission Edge Function (anonymous, rate-limited, validated)
3. Report tracking with separate reference and secret retrieval code
4. Secure moderator dashboard and authentication
5. Real evidence picker/upload, safeguarding flows, testing and release

## Security rules
- Never put a Supabase service-role/secret key in the Android app.
- The app must not read report tables directly.
- Report creation and tracking must go through narrowly scoped backend functions.
- Do not claim anonymity is absolute; explain metadata limits and minimize collection.
