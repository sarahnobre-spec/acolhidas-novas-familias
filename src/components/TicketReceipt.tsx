'use client';

import { useState } from 'react';
import {
  CalendarPlus,
  Check,
  Copy,
  PlusCircle,
  Ticket,
  User,
  GraduationCap,
  Calendar,
  Clock,
} from 'lucide-react';
import { Appointment } from '@/app/actions';
import { SEGMENTS, EVENT_DAYS_CUSTOM } from '@/lib/constants';
import { buildGoogleCalendarUrl, buildWhatsAppSummary, getEndTime } from '@/lib/utils';

interface TicketReceiptProps {
  appointment: Appointment;
  onBookAnother: () => void;
}

export function TicketReceipt({ appointment, onBookAnother }: TicketReceiptProps) {
  const [copied, setCopied] = useState(false);

  const segmentInfo = SEGMENTS[appointment.segment];
  const dayInfo = EVENT_DAYS_CUSTOM.find((d) => d.date === appointment.event_date);
  const googleCalUrl = buildGoogleCalendarUrl(appointment);

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppSummary(appointment);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="mx-auto max-w-md animate-fadeIn">
      <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
        <p className="text-sm font-semibold text-emerald-800">
          Agendamento confirmado com sucesso!
        </p>
        <p className="text-xs text-emerald-700 mt-0.5">
          Guarde o comprovante abaixo para apresentar na recepção.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-white shadow-md border border-slate-200">
        <div className="bg-[#1E3A8A] px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Colégio Saber Viver
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-3 py-1 text-xs font-bold text-white">
              <Ticket className="h-3.5 w-3.5" />
              {appointment.protocol}
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold">Acolhida Família</h2>
          <p className="text-xs text-blue-100">Atendimento Individualizado • Ano Letivo 2027</p>
        </div>

        <div className="relative flex items-center justify-between px-4">
          <div className="-ml-7 h-6 w-6 rounded-full bg-[#F8FAFC] border border-slate-200" />
          <div className="w-full border-t-2 border-dashed border-slate-200" />
          <div className="-mr-7 h-6 w-6 rounded-full bg-[#F8FAFC] border border-slate-200" />
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-[#1E3A8A] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase">Aluno(a)</p>
              <p className="text-base font-bold text-slate-900">{appointment.student_name}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <GraduationCap className="h-5 w-5 text-[#1E3A8A] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase">Série / Segmento</p>
              <p className="text-sm font-semibold text-slate-800">
                {appointment.grade_2027} • {segmentInfo.label}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
            <div className="flex items-start gap-2.5">
              <Calendar className="h-4 w-4 text-[#EA580C] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-medium text-slate-400 uppercase">Data</p>
                <p className="text-sm font-bold text-slate-800">
                  {dayInfo ? dayInfo.shortLabel : appointment.event_date}
                </p>
                <p className="text-xs text-slate-500">{dayInfo?.dayName}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-[#EA580C] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-medium text-slate-400 uppercase">Horário</p>
                <p className="text-sm font-bold text-slate-800">
                  {appointment.event_time} às {getEndTime(appointment.event_time)}
                </p>
                <p className="text-xs text-slate-500">Duração: 1h</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        <a
          href={googleCalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-orange-700 transition"
        >
          <CalendarPlus className="h-4 w-4" />
          Adicionar ao Google Agenda
        </a>

        <button
          type="button"
          onClick={handleCopyWhatsApp}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              <span className="text-emerald-700">Comprovante copiado!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-[#1E3A8A]" />
              Copiar comprovante para WhatsApp
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onBookAnother}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-[#1E3A8A] hover:bg-blue-50 transition"
        >
          <PlusCircle className="h-4 w-4" />
          Agendar outro filho(a)
        </button>
      </div>
    </div>
  );
}
