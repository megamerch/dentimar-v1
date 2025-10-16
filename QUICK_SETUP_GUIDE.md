# Quick Google Calendar Setup Guide

Follow these steps in order. Each step is explained in simple terms.

---

## Part 1: Create Google OAuth Credentials (5-10 minutes)

### Step 1: Go to Google Cloud Console
1. Open your browser and go to: https://console.cloud.google.com/
2. Sign in with your Google account

### Step 2: Create a New Project
1. At the top of the page, click the project dropdown (it might say "Select a project")
2. Click "NEW PROJECT" button (top right of the popup)
3. Enter project name: `Dentimar Calendar`
4. Click "CREATE" button
5. Wait for the project to be created (you'll see a notification)
6. Click "SELECT PROJECT" in the notification

### Step 3: Enable Google Calendar API
1. In the left sidebar, click "APIs & Services" > "Library"
2. In the search box, type: `Google Calendar API`
3. Click on "Google Calendar API" in the results
4. Click the blue "ENABLE" button
5. Wait for it to enable (takes a few seconds)

### Step 4: Configure OAuth Consent Screen
1. In the left sidebar, click "APIs & Services" > "OAuth consent screen"
2. Select "External" radio button
3. Click "CREATE" button
4. Fill in the form:
   - **App name**: `Dentimar Calendar`
   - **User support email**: Select your email from dropdown
   - **Developer contact email**: Enter your email
5. Click "SAVE AND CONTINUE" at the bottom
6. On the "Scopes" page, click "ADD OR REMOVE SCOPES"
7. In the filter box, type: `calendar`
8. Check these two boxes:
   - `https://www.googleapis.com/auth/calendar.events`
   - `https://www.googleapis.com/auth/calendar.readonly`
9. Scroll down and click "UPDATE"
10. Click "SAVE AND CONTINUE"
11. On "Test users" page, click "ADD USERS"
12. Enter your email address
13. Click "ADD"
14. Click "SAVE AND CONTINUE"
15. Click "BACK TO DASHBOARD"

### Step 5: Create OAuth Credentials
1. In the left sidebar, click "APIs & Services" > "Credentials"
2. Click "CREATE CREDENTIALS" at the top
3. Select "OAuth client ID"
4. For "Application type", select "Web application"
5. For "Name", enter: `Dentimar Web Client`
6. Under "Authorized redirect URIs", click "ADD URI"
7. Enter this EXACT URL (copy and paste):
   ```
   https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback
   ```
8. Click "CREATE"
9. A popup will show your credentials
10. **IMPORTANT**: Copy both values and save them somewhere safe:
    - **Client ID** (looks like: xxxxx.apps.googleusercontent.com)
    - **Client Secret** (looks like: GOCSPX-xxxxx)

✅ **Part 1 Complete!** You now have your Google OAuth credentials.

---

## Part 2: Configure Supabase (5 minutes)

### Step 1: Add Secrets to Supabase
1. Go to: https://supabase.com/dashboard/project/pkjqehndndxsmwsfpvec/settings/functions
2. Scroll down to "Secrets" section
3. Click "Add new secret"
4. Add THREE secrets one by one:

**Secret 1:**
- Name: `GOOGLE_OAUTH_CLIENT_ID`
- Value: [Paste your Client ID from Part 1]
- Click "Create secret"

**Secret 2:**
- Name: `GOOGLE_OAUTH_CLIENT_SECRET`
- Value: [Paste your Client Secret from Part 1]
- Click "Create secret"

**Secret 3:**
- Name: `GOOGLE_OAUTH_REDIRECT_URI`
- Value: `https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback`
- Click "Create secret"

✅ **Part 2 Complete!** Supabase now has your credentials.

---

## Part 3: Deploy Edge Functions (10 minutes)

You need to install the Supabase CLI and deploy the functions. Here's how:

### Step 1: Install Supabase CLI

**On Mac/Linux:**
Open Terminal and run:
```bash
npm install -g supabase
```

**On Windows:**
Open Command Prompt or PowerShell and run:
```bash
npm install -g supabase
```

Wait for it to install (may take 1-2 minutes).

### Step 2: Login to Supabase
In your terminal, run:
```bash
supabase login
```

This will open a browser window. Click "Authorize" to allow the CLI access.

### Step 3: Link Your Project
In your terminal, navigate to your project folder:
```bash
cd /tmp/cc-agent/58391199/project
```

Then link to your Supabase project:
```bash
supabase link --project-ref pkjqehndndxsmwsfpvec
```

You may be asked for your database password. Enter it when prompted.

### Step 4: Deploy the Functions
Now deploy the two edge functions:

```bash
supabase functions deploy google-oauth-init
```

Wait for it to complete, then:

```bash
supabase functions deploy google-oauth-callback
```

Wait for it to complete.

✅ **Part 3 Complete!** Your edge functions are now live on Supabase.

---

## Part 4: Test the Connection (2 minutes)

1. Go to your application in the browser
2. Login to the admin panel
3. Click "Calendar Settings" in the sidebar
4. Click the blue "Connect Google Calendar" button
5. A Google popup should appear asking for permissions
6. Click "Allow" or "Continue"
7. The popup should close and you should see a success message

✅ **Setup Complete!** Your Google Calendar is now connected.

---

## Troubleshooting

### "supabase: command not found"
- The CLI didn't install correctly
- Try running: `npm install -g supabase` again
- Or try: `npx supabase@latest` instead of `supabase` in all commands

### "Failed to initiate OAuth flow"
- Edge functions aren't deployed yet
- Go back to Part 3 and complete the deployment steps

### "Redirect URI mismatch" error from Google
- The redirect URI in Google Cloud Console doesn't match exactly
- Go to Google Cloud Console > Credentials > Edit your OAuth client
- Make sure the redirect URI is EXACTLY: `https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback`
- No extra spaces or characters

### Can't find database password
- Go to Supabase dashboard
- Project Settings > Database > Reset database password
- Use the new password when linking

---

## What Happens After Setup?

Once connected:
- When you confirm an appointment, it automatically adds it to Google Calendar
- When you cancel an appointment, it removes it from Google Calendar
- Your calendar shows your availability
- Prevents double-booking

---

## Need Help?

If you get stuck:
1. Check the error message in the browser console (press F12)
2. Check Supabase function logs at: https://supabase.com/dashboard/project/pkjqehndndxsmwsfpvec/logs/edge-functions
3. Make sure all steps were completed exactly as written
