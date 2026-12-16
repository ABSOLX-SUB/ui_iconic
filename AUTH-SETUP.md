# ICORENIC account setup

The Creative, Agent and API account screens share a Supabase identity. Routes are `#sign-up/creative`, `#sign-in/creative`, `#sign-up/agent`, `#sign-in/agent`, `#sign-up/api` and `#sign-in/api`.

## Connect the project

1. In `Main Web/config.js`, fill `supabaseUrl` and `supabasePublishableKey` using the project URL and **public publishable key** (legacy `anon` keys also work). Never include a service-role key, `sb_secret_` key or Google client secret in frontend code.
2. In Supabase Authentication → URL Configuration, set your production Site URL. Add `http://localhost:5173/**` for local development and your exact production callback URLs to the redirect allowlist. The app uses `/?auth_callback=signin&product=creative#sign-in/creative` (and `agent`, `api`); recovery uses `/?auth_callback=recovery&product=creative#update-password/creative` (and the other products). For production use exact paths or the narrowest matching allowlist rules.
3. Enable the email/password provider and email confirmation. Configure SMTP for production email delivery.
4. Enable Google in Supabase Authentication → Providers. Create a **Web application** OAuth client in Google Cloud, configure its consent screen, and add the callback URL shown by Supabase as an authorized redirect URI (`https://PROJECT.supabase.co/auth/v1/callback`). Put the Google client ID and secret in the Supabase dashboard only. Add test users if the Google app is still in testing.
5. Run `npm run build` and deploy the generated `dist` directory. The official Supabase SDK is bundled locally by `scripts/build-auth.mjs` with pinned dependencies in `package-lock.json`.

## Behaviour and verification

- Google uses the official SDK OAuth redirect with PKCE. Email confirmation and password-reset links should be opened in the same browser that requested them, so the stored verifier is available.
- Successful sign-in lands in Speech Studio, Agents or the Developer Hub according to the selected product. Product selection is navigation context, not an authorization role.
- SDK sessions persist across reloads. Passwords are submitted to Supabase and are never saved in workspace storage. Sign-out clears the current Supabase session, not existing local drafts.
- Before keys are configured, Google and email actions show an unavailable message and make no auth request. There is no fake account creation or local password fallback.
- Test Google consent/return, cancel/error, email signup/confirmation, wrong-password error, email login, recovery/update password and sign-out with a dedicated test account once configured.
- Existing tools remain local previews. This integration does **not** make local browser drafts a protected cloud workspace. Apply backend token verification, user-scoped authorization and database/storage RLS before connecting private cloud records. Never trust the product query parameter for access control.

Reference: [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow), [password reset](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail).
