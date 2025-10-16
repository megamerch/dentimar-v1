# WhatsApp Business API Setup Guide

This guide will help you set up WhatsApp notifications for your appointment system.

## Prerequisites

You need a WhatsApp Business account and access to the WhatsApp Business API through Meta (Facebook).

## Step 1: Set Up WhatsApp Business API

### Option A: Using Meta Business Suite (Recommended for Production)

1. **Create a Meta Business Account**
   - Go to https://business.facebook.com/
   - Create a business account if you don't have one

2. **Create a WhatsApp Business App**
   - Go to https://developers.facebook.com/
   - Click "My Apps" → "Create App"
   - Select "Business" as the app type
   - Fill in your app details

3. **Add WhatsApp to Your App**
   - In your app dashboard, click "Add Product"
   - Select "WhatsApp" and click "Set Up"

4. **Get Your Credentials**
   - Navigate to WhatsApp → Getting Started
   - You'll see:
     - **Phone Number ID** (looks like: `123456789012345`)
     - **Temporary Access Token** (starts with `EAA...`)

   ⚠️ **IMPORTANT**: The temporary token expires in 24 hours. For production:
   - Go to WhatsApp → Configuration
   - Generate a permanent access token
   - Save this token securely

5. **Verify Your Business**
   - Complete business verification in Meta Business Suite
   - This is required for production use

### Option B: Using a Test Phone Number (For Testing Only)

Meta provides a test phone number for development:
- You can only send messages to up to 5 test phone numbers
- Messages will have a test watermark
- Good for initial testing

## Step 2: Deploy the Edge Function

The `send-whatsapp` edge function needs to be deployed to your Supabase project.

1. **Deploy the function using the Supabase CLI or Dashboard**

   The function is already created at:
   ```
   supabase/functions/send-whatsapp/index.ts
   ```

2. **Or manually create it in Supabase Dashboard:**
   - Go to your Supabase Dashboard: https://supabase.com/dashboard/project/pkjqehndndxsmwsfpvec
   - Navigate to "Edge Functions" in the sidebar
   - Click "Create a new function"
   - Name it: `send-whatsapp`
   - Copy the code from `supabase/functions/send-whatsapp/index.ts`
   - Click "Deploy"

## Step 3: Configure Environment Variables in Supabase

1. **Go to Your Supabase Dashboard**
   - URL: https://supabase.com/dashboard/project/pkjqehndndxsmwsfpvec

2. **Navigate to Edge Functions**
   - Click "Edge Functions" in the left sidebar
   - Find `send-whatsapp` function
   - Click on it to open details

3. **Add Secrets/Environment Variables**
   - Look for "Secrets" or "Environment Variables" section
   - Add the following two secrets:

   **Secret 1:**
   - Name: `WHATSAPP_API_TOKEN`
   - Value: Your WhatsApp API access token (starts with `EAA...`)

   **Secret 2:**
   - Name: `WHATSAPP_PHONE_NUMBER_ID`
   - Value: Your WhatsApp phone number ID (numeric ID)

4. **Save the secrets**

## Step 4: Format Phone Numbers Correctly

WhatsApp requires phone numbers in international format without special characters:

- ✅ Correct: `34612345678` (country code + number, no spaces)
- ✅ Correct: `+34612345678` (the system will clean this)
- ❌ Wrong: `612 34 56 78` (missing country code)
- ❌ Wrong: `+34 612 34 56 78` (has spaces, but system will clean this)

The system automatically removes all non-numeric characters except the leading `+`.

## Step 5: Test the Integration

1. **Create a test appointment** with a valid phone number (including country code)
2. **Go to Admin → Appointments**
3. **Select the appointment**
4. **Click "Confirm & Send WhatsApp"**
5. **Check if the message was sent**

## Troubleshooting

### Error: "WhatsApp API not configured"
- Make sure you've added both `WHATSAPP_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` secrets
- Redeploy the edge function after adding secrets
- Restart your Supabase edge functions

### Error: "Failed to send WhatsApp message"
- Check that your access token hasn't expired
- Verify the phone number format (must include country code)
- Check that the recipient's phone number is registered with WhatsApp
- If using test credentials, make sure the recipient is added as a test number

### Messages not being received
- Verify the phone number has WhatsApp installed
- Check WhatsApp Business API message limits
- Review the WhatsApp API logs in Meta Business Suite

### Token expired
- Generate a permanent access token from WhatsApp → Configuration
- Update the `WHATSAPP_API_TOKEN` secret in Supabase

## Message Format

The system sends formatted messages in Spanish:

**For Confirmations:**
```
Hola [Patient Name],

✅ Tu cita ha sido confirmada!

📋 Servicio: [Service Type]
📅 Fecha: [Date]
🕐 Hora: [Time]

📍 Dentimar - Tu clínica dental de confianza

Por favor, llega 10 minutos antes de tu cita. Si necesitas hacer algún cambio, contáctanos lo antes posible.

¡Te esperamos!
```

**For Cancellations:**
```
Hola [Patient Name],

❌ Tu cita ha sido cancelada.

📋 Servicio: [Service Type]
📅 Fecha: [Date]
🕐 Hora: [Time]

Si deseas reagendar, por favor contáctanos.

Dentimar - Tu clínica dental de confianza
```

## Cost Considerations

WhatsApp Business API charges per conversation:
- Free tier: 1,000 conversations per month
- After that: ~$0.01-0.05 USD per conversation (varies by country)
- A conversation is a 24-hour messaging window

## Security Notes

- Never commit your access token to Git
- Always use Supabase secrets for sensitive credentials
- Rotate your access token regularly
- Enable business verification for production use
- Monitor your API usage in Meta Business Suite

## Support

For more information:
- WhatsApp Business API Docs: https://developers.facebook.com/docs/whatsapp
- Meta Business Help Center: https://www.facebook.com/business/help
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
