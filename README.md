# College Memories

A private photo gallery with albums for First, Second, Third, and Fourth Year. It uses Supabase for its PostgreSQL database, private image storage, and sign-in, and Render's free static-site hosting.

## Set up the Supabase project

1. In **SQL Editor**, run all of `schema.sql`. Run the latest version again after any changes; this version makes the albums private and adds admin-only photo deletion.
2. In **Authentication → Users**, create one shared user for your group. Use an email and strong password. Everyone in the group uses those same credentials to view and upload.
3. Create a second Supabase Auth user for yourself as the admin. It needs a different email from the shared account. Keep its credentials private.
4. Copy the admin user's **User UID** from **Authentication → Users**. In SQL Editor, run this, replacing the example UUID with the admin user's UID:

   ```sql
   insert into public.photo_admins (user_id)
   values ('PASTE-ADMIN-USER-UUID-HERE')
   on conflict do nothing;
   ```

   Only a user listed in `photo_admins` can delete photos. The admin can also view and upload.
5. In **Project Settings → API**, copy the **Project URL** and **anon/public** (or **publishable**) key into `public/config.js`:

   ```js
   export const SUPABASE_URL = "https://your-project.supabase.co";
   export const SUPABASE_ANON_KEY = "your-anon-public-key";
   ```

   These public client settings can be in the website. Never use a `service_role` or secret key.

## Publish on Render

1. Commit and push the website files to the GitHub repository.
2. In Render, choose **New → Blueprint** and connect the repository. Render reads `render.yaml` and creates the free static site.
3. If you use email confirmation or recovery links, add the Render site's URL under Supabase **Authentication → URL Configuration**.

## Shared account and photo access

- Everyone in the group uses the shared account email and password. Supabase login uses an email, not a separate username.
- Signed-in users can view and upload pictures. Only the separate admin account can remove them.
- Photos are private in Supabase Storage. The website creates temporary signed image URLs for signed-in users.
- To change the shared password, sign in to the Supabase dashboard, go to **Authentication → Users**, select the shared user, and reset its password. Give the new password only to people who should have access.
- Each image can be up to 15 MB. Accepted formats are JPG, PNG, GIF, and WebP.
- Supabase Free includes 1 GB of file storage and may pause projects after a week of inactivity. Keep a separate backup of important photos.
