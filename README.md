# College Memories

A private photo gallery with albums for First, Second, Third, and Fourth Year. It uses Supabase for its PostgreSQL database, private image storage, and sign-in, and Render's free static-site hosting.

## Set up the Supabase project

1. Create a Supabase project on the Free plan.
2. In **SQL Editor**, run all of `schema.sql`. It creates the photo table and private storage bucket. Only signed-in users can view albums or upload photos.
3. In **Authentication → Users**, create one shared user for your group. Use the account email as the login name and set a strong password. Do not enable public sign-ups.
4. In **Project Settings → API**, copy the **Project URL** and **anon/public** (or **publishable**) key into `public/config.js`:

   ```js
   export const SUPABASE_URL = "https://your-project.supabase.co";
   export const SUPABASE_ANON_KEY = "your-anon-public-key";
   ```

   These public client settings can be in the website. Never use a `service_role` or secret key.
5. After changing `schema.sql`, run the whole updated file again in SQL Editor. It removes the previous public-view policies and makes the photo bucket private.

## Publish on Render

1. Commit and push the website files to the GitHub repository.
2. In Render, choose **New → Blueprint** and connect the repository. Render reads `render.yaml` and creates the free static site.
3. Add the Render site's URL under Supabase **Authentication → URL Configuration** if you use email confirmation or recovery links.

## Shared account and photo access

- Everyone in the group uses the same account email and password. Supabase login uses an email, not a separate username.
- Anyone with those credentials can view and upload pictures. Because the account is shared, Supabase cannot tell which person uploaded each photo.
- Photos are private in Supabase Storage. The website creates temporary signed image URLs for signed-in users.
- Photo deletion is disabled so a person using the shared login cannot accidentally remove everyone else's photos.
- To change the shared password, sign in to the Supabase dashboard, go to **Authentication → Users**, select the shared user, and reset its password. Give the new password only to people who should have access. There is no separate password-change page on the website.
- Each image can be up to 15 MB. Accepted formats are JPG, PNG, GIF, and WebP.
- Supabase Free includes 1 GB of file storage and may pause projects after a week of inactivity. Keep a separate backup of important photos.
