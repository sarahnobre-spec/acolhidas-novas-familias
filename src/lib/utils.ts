import { SEGMENTS, SegmentKey, EVENT_DAYS_CUSTOM } from './constants';

export function formatWhatsAppMask(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function getEndTime(startTime: string): string {
  const [hour] = startTime.split(':').map(Number);
  return `${String(hour + 1).padStart(2, '0')}:00`;
}

export function buildGoogleCalendarUrl(appointment: {
  protocol: string;
  student_name: string;
  grade_2027: string;
  segment: SegmentKey;
  event_date: string;
  event_time: string;
}): string {
  const dateCompact = appointment.event_date.replace(/-/g, '');
  const startHour = appointment.event_time.replace(':', '') + '00';
  const endHour = getEndTime(appointment.event_time).replace(':', '') + '00';

  const title = encodeURIComponent(
    `Acolhida Família - Colégio Saber Viver (${appointment.student_name})`
  );
  const details = encodeURIComponent(
    `Protocolo: ${appointment.protocol}\nAluno(a): ${appointment.student_name}\nSérie 2027: ${appointment.grade_2027} (${SEGMENTS[appointment.segment].label})\nAtendimento individualizado e entrega da lista de materiais.`
  );
  const location = encodeURIComponent('Colégio Saber Viver');

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateCompact}T${startHour}/${dateCompact}T${endHour}&details=${details}&location=${location}`;
}

export function buildWhatsAppSummary(appointment: {
  protocol: string;
  student_name: string;
  grade_2027: string;
  segment: SegmentKey;
  event_date: string;
  event_time: string;
}): string {
  const dayInfo = EVENT_DAYS_CUSTOM.find((d) => d.date === appointment.event_date);
  return [
    `*COMPROVANTE - ACOLHIDA FAMÍLIA*`,
    `🏫 *Colégio Saber Viver*`,
    `🎫 *Protocolo:* ${appointment.protocol}`,
    `👤 *Aluno(a):* ${appointment.student_name}`,
    `📚 *Série 2027:* ${appointment.grade_2027} (${SEGMENTS[appointment.segment].shortLabel})`,
    `📅 *Data:* ${dayInfo ? dayInfo.label : appointment.event_date}`,
    `⏰ *Horário:* ${appointment.event_time} às ${getEndTime(appointment.event_time)}`,
    ``,
    `_Apresente este protocolo na recepção do colégio._`,
  ].join('\n');
}
