# Google Calendar Integration Setup Guide

This guide will walk you through setting up Google Calendar integration for your dental clinic application.

## Prerequisites

- A Google account
- Access to your Supabase project dashboard

## Step 1: Google Cloud Console Setup

### 1.1 Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top
3. Click "New Project"
4. Enter a project name (e.g., "Dentimar Calendar")
5. Click "Create"

### 1.2 Enable Google Calendar API

1. In your Google Cloud project, go to "APIs & Services" > "Library"
2. Search for "Google Calendar API"
3. Click on it and click "Enable"

### 1.3 Configure OAuth Consent Screen

1. Go to "APIs & Services" > "OAuth consent screen"
2. Select "External" user type
3. Click "Create"
4. Fill in the required information:
   - **App name**: Dentimar Calendar Integration
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click "Save and Continue"
6. On the "Scopes" page, click "Add or Remove Scopes"
7. Add these scopes:
   - `https://www.googleapis.com/auth/calendar.events`
   - `https://www.googleapis.com/auth/calendar.readonly`
   - `https://www.googleapis.com/auth/userinfo.email`
8. Click "Update" then "Save and Continue"
9. Add test users if in testing mode (add your email)
10. Click "Save and Continue"

### 1.4 Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Select "Web application" as the application type
4. Set a name (e.g., "Dentimar Web Client")
5. Add Authorized redirect URIs:
   - `https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback`
   - For local testing: `http://localhost:54321/functions/v1/google-oauth-callback`
6. Click "Create"
7. **IMPORTANT**: Copy your Client ID and Client Secret - you'll need these next

## Step 2: Configure Supabase Edge Functions

### 2.1 Set Environment Variables in Supabase

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to "Project Settings" > "Edge Functions"
4. Add these secrets:
   - **Name**: `GOOGLE_OAUTH_CLIENT_ID`
     **Value**: Your Google Client ID from step 1.4

   - **Name**: `GOOGLE_OAUTH_CLIENT_SECRET`
     **Value**: Your Google Client Secret from step 1.4

   - **Name**: `GOOGLE_OAUTH_REDIRECT_URI`
     **Value**: `https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback`

### 2.2 Deploy Edge Functions

You need to deploy the edge functions using the Supabase CLI or dashboard:

**Option A: Using Supabase CLI (Recommended)**

```bash
# Install Supabase CLI if you haven't
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref pkjqehndndxsmwsfpvec

# Deploy the functions
supabase functions deploy google-oauth-init
supabase functions deploy google-oauth-callback
```

**Option B: Manual Deployment via Dashboard**

1. Go to your Supabase Dashboard
2. Navigate to "Edge Functions"
3. Click "Deploy new function"
4. Upload the function code from:
   - `supabase/functions/google-oauth-init/index.ts`
   - `supabase/functions/google-oauth-callback/index.ts`

## Step 3: Update Local Environment Variables

The `.env` file in your project has placeholders. Update them with your actual values:

```env
GOOGLE_OAUTH_CLIENT_ID=your-actual-client-id.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=your-actual-client-secret
GOOGLE_OAUTH_REDIRECT_URI=https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback
```

## Step 4: Test the Integration

1. Build and run your application:
   ```bash
   npm run dev
   ```

2. Login to the admin panel
3. Navigate to "Calendar Settings"
4. Click "Connect Google Calendar"
5. You should be redirected to Google's authorization page
6. Grant the requested permissions
7. You should be redirected back and see a success message

## Step 5: Verify Setup

After connecting:

1. Go to "Appointments" page
2. Select an appointment and change status to "Confirmed"
3. Check your Google Calendar - the appointment should appear there
4. Change the status to "Cancelled" - the event should be removed from Google Calendar

## Troubleshooting

### "Failed to initiate OAuth flow"

**Cause**: Edge functions are not deployed or environment variables are not set.

**Solution**:
1. Make sure you've deployed the edge functions (Step 2.2)
2. Verify environment variables are set in Supabase dashboard
3. Check the Supabase function logs for errors

### "OAuth Error" after clicking authorize

**Cause**: Redirect URI mismatch

**Solution**:
1. Go to Google Cloud Console > Credentials
2. Edit your OAuth 2.0 Client ID
3. Ensure the redirect URI exactly matches: `https://pkjqehndndxsmwsfpvec.supabase.co/functions/v1/google-oauth-callback`

### Appointments not syncing to calendar

**Cause**: Calendar sync not enabled or token expired

**Solution**:
1. Go to Calendar Settings
2. Ensure "Enable Automatic Calendar Sync" is checked
3. Try disconnecting and reconnecting your Google account

### "Token expired" errors

**Cause**: Access token needs refresh (normal behavior)

**Solution**: The system should automatically refresh tokens, but if it doesn't work:
1. Disconnect Google Calendar in settings
2. Reconnect to get fresh tokens

## Security Notes

- Never commit your `.env` file with real credentials
- Keep your Client Secret secure
- Only add trusted users as test users in Google Cloud Console
- Regularly review connected applications in your Google account settings

## Support

If you continue to have issues:

1. Check Supabase function logs in your dashboard
2. Check browser console for error messages
3. Verify all URLs match exactly (no trailing slashes, correct protocol)
4. Ensure Google Calendar API is enabled in Google Cloud Console

## Next Steps

Once setup is complete:

- Configure your business hours in Calendar Settings
- Set up treatments with appropriate durations and colors
- Train staff on confirming appointments to trigger calendar sync
- Consider setting up automatic sync intervals
