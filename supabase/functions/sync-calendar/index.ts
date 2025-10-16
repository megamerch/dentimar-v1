import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AppointmentRequest {
  id: string;
  patient_name: string;
  patient_email: string;
  appointment_date: string;
  appointment_time: string;
  service_type: string;
  duration_minutes: number;
  notes: string;
  google_calendar_event_id?: string;
  status: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: settings, error: settingsError } = await supabase
      .from('calendar_settings')
      .select('*')
      .single();

    if (settingsError || !settings) {
      return new Response(
        JSON.stringify({ error: 'Calendar settings not found' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!settings.sync_enabled) {
      return new Response(
        JSON.stringify({ error: 'Calendar sync is not enabled' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointment_requests')
      .select('*')
      .eq('status', 'confirmed')
      .is('google_calendar_event_id', null);

    if (appointmentsError) {
      throw appointmentsError;
    }

    const syncedCount = await syncAppointmentsToCalendar(
      appointments || [],
      settings,
      supabase
    );

    await supabase
      .from('calendar_settings')
      .update({ last_sync_at: new Date().toISOString() })
      .eq('id', settings.id);

    return new Response(
      JSON.stringify({
        success: true,
        synced: syncedCount,
        message: `Successfully synced ${syncedCount} appointments`,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error syncing calendar:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

async function syncAppointmentsToCalendar(
  appointments: AppointmentRequest[],
  settings: any,
  supabase: any
): Promise<number> {
  let syncedCount = 0;

  for (const appointment of appointments) {
    try {
      const startDateTime = new Date(
        `${appointment.appointment_date}T${appointment.appointment_time}:00`
      );
      const endDateTime = new Date(startDateTime);
      endDateTime.setMinutes(endDateTime.getMinutes() + appointment.duration_minutes);

      const event = {
        summary: `${appointment.service_type} - ${appointment.patient_name}`,
        description: `Patient: ${appointment.patient_name}\nEmail: ${appointment.patient_email}\nNotes: ${appointment.notes}`,
        start: {
          dateTime: startDateTime.toISOString(),
          timeZone: settings.timezone,
        },
        end: {
          dateTime: endDateTime.toISOString(),
          timeZone: settings.timezone,
        },
      };

      const calendarId = encodeURIComponent(settings.google_calendar_id);
      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${settings.google_access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(event),
        }
      );

      if (response.ok) {
        const eventData = await response.json();
        await supabase
          .from('appointment_requests')
          .update({ google_calendar_event_id: eventData.id })
          .eq('id', appointment.id);

        syncedCount++;
      }
    } catch (error) {
      console.error(`Error syncing appointment ${appointment.id}:`, error);
    }
  }

  return syncedCount;
}
