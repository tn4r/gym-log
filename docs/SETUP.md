# Setup guide (plain English)

You'll do this once, and it takes about 30 minutes. Do it on a computer, with your iPhone nearby for the last part.

Here's what you're setting up:
- **GitHub** stores the app's code and hosts the app as a free website, so your iPhone can install it.
- **Supabase** is a free online database that keeps a backup of your workouts and syncs your devices.

Neither needs a credit card.

---

## Part 1 — GitHub (stores and hosts the app)

1. Go to **https://github.com/signup** and create a free account.
   - Your **username** becomes part of your app's address, e.g. `https://yourname.github.io/gym-log/`.
2. Once you're logged in, click the **+** in the top-right → **New repository**.
   - **Repository name:** `gym-log`
   - Choose **Public**. Free GitHub Pages needs this. Only the *code* is public. Your workout data never goes to GitHub; it lives on your phone and in Supabase.
   - Leave everything else unticked, then click **Create repository**.
3. Leave this tab open. You'll come back to it.

## Part 2 — Supabase (cloud backup and login)

1. Go to **https://supabase.com** → **Start your project**. The easiest option is **Continue with GitHub**.
2. Click **New project**:
   - **Name:** `gym-log`
   - **Database password:** click *Generate a password* and save it in your password manager. The app never uses it, but Supabase wants one.
   - **Region:** pick the one closest to you (e.g. *Sydney* if you're in Australia).
   - Click **Create new project**, then wait 1–2 minutes while it sets up.
3. **Create the database table:**
   - In the left sidebar, click **SQL Editor** → **New query**.
   - Open the file `supabase/schema.sql` from this project folder. Copy **everything** in it and paste it into the editor.
   - Click **Run**. You should see "Success. No rows returned".
4. **Set up login by email code:**
   - Left sidebar → **Authentication** → **Sign In / Providers** (on some layouts, **Providers** → **Email**). Make sure **Email** is enabled. If you see **Email OTP Length**, set it to **6**.
   - **Authentication** → **Emails** (or **Email Templates**) → **Magic Link**. Replace the message body with:
     ```html
     <h2>Your Gym Log code</h2>
     <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>Type this code into the app. It expires in 1 hour.</p>
     ```
     Click **Save**.

     *Why a code and not a link?* On iPhone, an app on your home screen has its own storage, separate from Safari. Tapping a link in an email would log in *Safari*, not your app. Typing the code logs in the app itself.
   - **Authentication** → **URL Configuration** → **Site URL**. Set it to `https://YOUR-GITHUB-USERNAME.github.io/gym-log/` and click **Save**.
5. **Copy your two keys:**
   - Left sidebar → **Project Settings** (gear icon) → **API** (it may be called **Data API** or **API Keys**).
   - Copy the **Project URL** (looks like `https://abcdxyz.supabase.co`).
   - Copy the **anon public** key. On newer layouts it's the **Publishable key**, starting `sb_publishable_`. Either one works.
   - Both of these are *meant* to be public. Your data is protected by your login plus the security rules created in step 3.
   - ⚠️ Do **not** use the `service_role` or **secret** key anywhere.

## Part 3 — Connect GitHub to Supabase and turn on hosting

Back in your GitHub `gym-log` repository tab:

1. **Settings** (top menu of the repo) → **Secrets and variables** → **Actions** → the **Variables** tab → **New repository variable**. Add two:
   - Name `VITE_SUPABASE_URL`, value = your Project URL
   - Name `VITE_SUPABASE_ANON_KEY`, value = your anon / publishable key
2. **Settings** → **Pages** → under **Build and deployment** → **Source**, choose **GitHub Actions**.

## Part 4 — Upload the code

Send me your **GitHub username** and I'll run the upload for you. The first time, a browser window will pop up asking you to sign in to GitHub. That's normal; approve it.

(If you'd rather run it yourself, these are the commands, run in this project folder:)
```powershell
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/gym-log.git
```
```powershell
git push -u origin main
```

Then:
1. In your GitHub repo, click the **Actions** tab. You'll see "Deploy to GitHub Pages" running. After about 1–2 minutes it should show a green ✓.
2. Your app is live at `https://YOUR-GITHUB-USERNAME.github.io/gym-log/`.

Every future update works the same way: I push the code, and about 2 minutes later your phone offers a **"New version ready · Reload"** banner.

## Part 5 — Install on your iPhone

1. Open **Safari** (it must be Safari, not Chrome) and go to your app address.
2. Tap the **Share** button (square with an arrow) → scroll → **Add to Home Screen** → **Add**.
3. Open **Gym** from your home screen. It should open full screen, with no Safari bars.
4. Go to **Settings** → enter your email → **Email me a code** → type the 6-digit code from the email.

## Part 6 — Lock it to just you (important)

Once you've signed in successfully:
- Supabase → **Authentication** → **Sign In / Providers** → turn **off** "Allow new users to sign up" → **Save**.

Now nobody else can create an account, even if they find your app's address.

---

## Good to know
- **Supabase free tier pauses a project after 7 days with no activity.** Using the app daily keeps it awake. If it ever does pause, the app keeps working offline. Click **Restore** in the Supabase dashboard and everything syncs again.
- **Free email has a small hourly limit** (a few login emails per hour). You'll rarely need to sign in, because the app stays logged in.
- **Your data lives on your phone first.** Supabase is the backup and sync copy. Phase 3 adds a one-tap export file as a second backup.

## Running the app on your computer (optional, for development)
Copy `.env.example` to `.env.local`, paste in the same two values, then run:
```powershell
npm install
```
```powershell
npm run dev
```
