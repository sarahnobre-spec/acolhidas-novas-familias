'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabase';
import { SEGMENTS, SegmentKey, ACTIVE_TIME_SLOTS } from '@/lib/constants';

export interface Appointment {
  id: string;
  protocol: string;
  segment: SegmentKey;
  event_date: string;
  event_time: string;
  guardian_name: string;
  whatsapp: string;
  student_name: string;
  grade_2027: string;
  notes: string | null;
  status: 'aguardando' | 'compareceu' | 'faltou';
  created_at: string;
}

export async function getAvailabilityCounts() {
  if (!isSupabaseConfigured()) return {};

  const { data, error } = await supabaseAdmin
    .from('appointments')
    .select('segment, event_date, event_time');

  if (error) {
    console.error('Erro ao buscar disponibilidade:', error);
    return {};
  }

  const counts: Record<string, number> = {};
  for (const row of data || []) {
    const key = `${row.segment}|${row.event_date}|${row.event_time}`;
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

export async function submitBooking(formData: {
  segment: SegmentKey;
  event_date: string;
  event_time: string;
  guardian_name: string;
  whatsapp: string;
  student_name: string;
  grade_2027: string;
  notes?: string;
}) {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      message: 'Banco de dados ainda não configurado nas variáveis de ambiente.',
    };
  }

  const segmentConfig = SEGMENTS[formData.segment];
  if (!segmentConfig) {
    return { success: false, message: 'Segmento inválido.' };
  }

  if (!(ACTIVE_TIME_SLOTS as readonly string[]).includes(formData.event_time)) {
    return { success: false, message: 'Horário inválido ou indisponível.' };
  }

  if (!segmentConfig.grades.includes(formData.grade_2027)) {
    return { success: false, message: 'A série selecionada não pertence a este segmento.' };
  }

  const digits = formData.whatsapp.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 11) {
    return { success: false, message: 'Informe um número de WhatsApp válido com DDD.' };
  }

  const { data, error } = await supabaseAdmin.rpc('create_booking', {
    p_segment: formData.segment,
    p_event_date: formData.event_date,
    p_event_time: formData.event_time,
    p_guardian_name: formData.guardian_name,
    p_whatsapp: formData.whatsapp,
    p_student_name: formData.student_name,
    p_grade_2027: formData.grade_2027,
    p_notes: formData.notes || null,
    p_max_capacity: segmentConfig.capacityPerSlot,
  });

  if (error) {
    console.error('Erro RPC create_booking:', error);
    return {
      success: false,
      message: 'Erro de comunicação com o servidor. Tente novamente em instantes.',
    };
  }

  revalidatePath('/');
  revalidatePath('/admin');

  return data as {
    success: boolean;
    error_code?: 'DUPLICATE_STUDENT' | 'SLOT_FULL';
    message?: string;
    data?: Appointment;
  };
}

export async function loginAdmin(password: string) {
  if (process.env.ADMIN_PASSWORD && password === process.env.ADMIN_PASSWORD) {
    cookies().set('sv_admin_session', 'authenticated', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 12,
      path: '/',
    });
    return { success: true };
  }
  return { success: false, message: 'Senha incorreta.' };
}

export async function logoutAdmin() {
  cookies().delete('sv_admin_session');
  revalidatePath('/admin');
}

async function assertAdmin() {
  const session = cookies().get('sv_admin_session');
  if (!session || session.value !== 'authenticated') {
    throw new Error('Não autorizado');
  }
}

export async function getAllAppointments(): Promise<Appointment[]> {
  await assertAdmin();
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await supabaseAdmin
    .from('appointments')
    .select('*')
    .order('event_date', { ascending: true })
    .order('event_time', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data || []) as Appointment[];
}

export async function updateAppointmentStatus(
  id: string,
  status: 'aguardando' | 'compareceu' | 'faltou'
) {
  await assertAdmin();
  const { error } = await supabaseAdmin
    .from('appointments')
    .update({ status })
    .eq('id', id);

  if (error) return { success: false, message: error.message };
  revalidatePath('/admin');
  return { success: true };
}

export async function cancelAppointment(id: string) {
  await assertAdmin();
  const { error } = await supabaseAdmin.from('appointments').delete().eq('id', id);

  if (error) return { success: false, message: error.message };
  revalidatePath('/');
  revalidatePath('/admin');
  return { success: true };
}
