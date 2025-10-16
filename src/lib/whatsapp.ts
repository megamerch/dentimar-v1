export interface WhatsAppMessage {
  to: string;
  message: string;
}

export async function sendWhatsAppMessage(
  phoneNumber: string,
  message: string
): Promise<boolean> {
  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const response = await fetch(
      `${supabaseUrl}/functions/v1/send-whatsapp`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: phoneNumber,
          message: message,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('WhatsApp API error:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    return false;
  }
}

export function formatAppointmentApprovalMessage(
  patientName: string,
  serviceType: string,
  date: string,
  time: string
): string {
  const formattedDate = new Date(date).toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `Hola ${patientName},

✅ Tu cita ha sido confirmada!

📋 Servicio: ${serviceType}
📅 Fecha: ${formattedDate}
🕐 Hora: ${time}

📍 Dentimar - Tu clínica dental de confianza

Por favor, llega 10 minutos antes de tu cita. Si necesitas hacer algún cambio, contáctanos lo antes posible.

¡Te esperamos!`;
}

export function formatAppointmentCancellationMessage(
  patientName: string,
  serviceType: string,
  date: string,
  time: string
): string {
  const formattedDate = new Date(date).toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `Hola ${patientName},

❌ Tu cita ha sido cancelada.

📋 Servicio: ${serviceType}
📅 Fecha: ${formattedDate}
🕐 Hora: ${time}

Si deseas reagendar, por favor contáctanos.

Dentimar - Tu clínica dental de confianza`;
}
