# College Memories

A static photo gallery with albums for First, Second, Third, and Fourth Year. It uses Supabase Free for its hosted PostgreSQL database, image storage, and uploader sign-in, and Render's free static-site hosting.

## Set up the Supabase project

1. Create a Supabase project on the Free plan.
2. In **SQL Editor**, paste in `schema.sql` and run it. This creates the photo table, public album viewing, and uploader-only upload/delete permissions.
3. In **Project Settings → API**, copy the **Project URL** and **anon/public key**. Put them into `public/config.js`:

   ```js
   export const SUPABASE_URL = "https://your-project.supabase.co";
   export const SUPABASE_ANON_KEY = "your-anon-public-key";
   ```

   The anon/public key is designed to be included in a website. Never use a `service_role` key in this project.
4. In **Authentication → Users**, create or invite an account for each person who should upload. The website has no public sign-up form.
5. In Supabase **Authentication → URL Configuration**, add the Render site URL to the allowed redirect URLs after Render gives you one.

## Publish on Render for free

Render deploys this static site from a Git repository. The repository must contain this folder's files.

1. Create a private GitHub repository and upload the website files. Do not upload passwords or private keys. The project `.gitignore` excludes local `.env`, `uploads`, and `node_modules` paths.
2. In Render, choose **New → Blueprint** and connect that repository. Render will read `render.yaml` and create the static site. The static-site plan is free.
3. Wait for the deploy to finish and open the `onrender.com` address from Render.
4. If you change `public/config.js` later, commit and push the update so Render redeploys the site.

## Free-plan limits and photo privacy

- Supabase Free includes 1 GB of file storage. Keep an independent backup of important photos.
- Supabase may pause a free project after a week of inactivity; it can be resumed from the Supabase dashboard. Free plans have usage limits that can change.
- Photos and captions are publicly viewable to anyone who can access the website or image URLs. Do not upload private pictures.
- Only signed-in uploader accounts can add photos or delete their own photos.
- Each image can be up to 15 MB. Accepted formats are JPG, PNG, GIF, and WebP.

The previous local `CollegePics` database is not used by this hosted version and is not changed or deleted.
