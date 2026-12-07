'use client';

import { useState } from 'react';
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  School,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import {
  SEGMENTS,
  SegmentKey,
  EVENT_DAYS_CUSTOM,
  ACTIVE_TIME_SLOTS,
} from '@/lib/constants';
import { formatWhatsAppMask, getEndTime } from '@/lib/utils';
import {
  submitBooking,
  getAvailabilityCounts,
  Appointment,
} from '@/app/actions';
import { TicketReceipt } from './TicketReceipt';

interface BookingFlowProps {
  initialCounts: Record<string, number>;
}

export function BookingFlow({ initialCounts }: BookingFlowProps) {
  const [counts, setCounts] = useState<Record<string, number>>(initialCounts);
  const [logoError, setLogoError] = useState(false);

  const [selectedSegment, setSelectedSegment] = useState<SegmentKey>('infantil');
  const [selectedDate, setSelectedDate] = useState<string>(EVENT_DAYS_CUSTOM[0].date);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  const [guardianName, setGuardianName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [studentName, setStudentName] = useState('');
  const [grade2027, setGrade2027] = useState('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  const currentSegment = SEGMENTS[selectedSegment];

  const availableSlots = ACTIVE_TIME_SLOTS.map((time) => {
    const key = `${selectedSegment}|${selectedDate}|${time}`;
    const occupied = counts[key] || 0;
    const remaining = currentSegment.capacityPerSlot - occupied;
    return { time, remaining };
  }).filter((slot) => slot.remaining > 0);

  const handleSegmentChange = (seg: SegmentKey) => {
    setSelectedSegment(seg);
    setSelectedTime(null);
    setGrade2027('');
    setErrorMessage(null);
  };

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSelectedTime(null);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const result = await submitBooking({
      segment: selectedSegment,
      event_date: selectedDate,
      event_time: selectedTime,
      guardian_name: guardianName,
      whatsapp,
      student_name: studentName,
      grade_2027: grade2027,
      notes,
    });

    const freshCounts = await getAvailabilityCounts();
    setCounts(freshCounts);
    setIsSubmitting(false);

    if (!result.success) {
      setErrorMessage(result.message || 'Não foi possível concluir o agendamento.');
      if (result.error_code === 'SLOT_FULL') {
        setSelectedTime(null);
      }
      return;
    }

    if (result.data) {
      setConfirmedAppointment(result.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBookAnother = () => {
    setConfirmedAppointment(null);
    setSelectedTime(null);
    setStudentName('');
    setGrade2027('');
    setNotes('');
    setErrorMessage(null);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6">
      <header className="mb-6 rounded-xl bg-white p-6 shadow-sm border border-slate-200/80 text-center">
        <div className="mx-auto mb-3 flex justify-center">
          {!logoError ? (
            <img
              src="/logo-saber-viver.png"
              alt="Logo Colégio Saber Viver"
              onError={() => setLogoError(true)}
              className="h-14 w-auto object-contain"
            />
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2 border border-blue-100">
              <School className="h-6 w-6 text-[#1E3A8A]" />
              <span className="font-extrabold tracking-tight text-[#1E3A8A] text-base">
                COLÉGIO SABER VIVER
              </span>
            </div>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tracking-tight">
          Acolhida Família: 15 e 16 de dezembro
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl mx-auto">
          Reserve o melhor horário para o atendimento individualizado da sua família na escola.
          Vamos entregar a lista de materiais e alinhar os detalhes para o próximo ano letivo.
        </p>
      </header>

      {confirmedAppointment ? (
        <TicketReceipt
          appointment={confirmedAppointment}
          onBookAnother={handleBookAnother}
        />
      ) : (
        <div className="space-y-5">
          <section className="rounded-xl bg-white p-5 shadow-sm border border-slate-200/80">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E3A8A] text-xs font-bold text-white">
                1
              </span>
              <h2 className="text-base font-bold text-[#1E3A8A]">
                Escolha o segmento do aluno em 2027
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(Object.keys(SEGMENTS) as SegmentKey[]).map((key) => {
                const seg = SEGMENTS[key];
                const isActive = selectedSegment === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSegmentChange(key)}
                    className={`rounded-xl p-3.5 text-left transition border-2 ${
                      isActive
                        ? 'border-[#1E3A8A] bg-blue-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p
                      className={`text-sm font-bold ${
                        isActive ? 'text-[#1E3A8A]' : 'text-slate-700'
                      }`}
                    >
                      {seg.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {seg.grades[0]} a {seg.grades[seg.grades.length - 1]}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-sm border border-slate-200/80">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E3A8A] text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-base font-bold text-[#1E3A8A]">Escolha o dia</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {EVENT_DAYS_CUSTOM.map((day) => {
                const isActive = selectedDate === day.date;
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => handleDateChange(day.date)}
                    className={`flex items-center justify-center gap-2 rounded-xl p-3.5 border-2 transition ${
                      isActive
                        ? 'border-[#1E3A8A] bg-blue-50/60 text-[#1E3A8A] font-bold shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 font-medium hover:border-slate-300'
                    }`}
                  >
                    <Calendar className="h-4 w-4 shrink-0" />
                    <span className="text-sm">{day.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl bg-white p-5 shadow-sm border border-slate-200/80">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E3A8A] text-xs font-bold text-white">
                  3
                </span>
                <h2 className="text-base font-bold text-[#1E3A8A]">
                  Escolha um horário disponível
                </h2>
              </div>
            </div>

            {availableSlots.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-center">
                <p className="text-sm font-medium text-amber-900">
                  Não há mais horários disponíveis para este dia. Tente o outro dia ou entre em
                  contato com a secretaria.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {availableSlots.map(({ time, remaining }) => {
                    const isSelected = selectedTime === time;
                    const isLastSpot = remaining === 1;

                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() => {
                          setSelectedTime(time);
                          setErrorMessage(null);
                        }}
                        className={`flex flex-col items-start rounded-xl p-3 border-2 transition text-left ${
                          isSelected
                            ? 'border-[#1E3A8A] bg-blue-50/70 shadow-sm'
                            : 'border-slate-200 bg-white hover:border-orange-300'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="flex items-center gap-1.5 text-base font-extrabold text-slate-800">
                            <Clock className="h-4 w-4 text-[#1E3A8A]" />
                            {time}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 text-[#1E3A8A]" />
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          até {getEndTime(time)}
                        </span>

                        <span
                          className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isLastSpot
                              ? 'bg-[#EA580C] text-white'
                              : 'bg-orange-100 text-[#EA580C]'
                          }`}
                        >
                          {isLastSpot
                            ? 'Última vaga!'
                            : `${remaining} vagas disponíveis`}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-slate-400">
                  Horários lotados não são exibidos.
                </p>
              </>
            )}
          </section>

          {selectedTime && (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl bg-white p-5 shadow-sm border-2 border-[#1E3A8A]/20 space-y-4 animate-fadeIn"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EA580C] text-xs font-bold text-white">
                  4
                </span>
                <h2 className="text-base font-bold text-[#1E3A8A]">
                  Dados da família ({selectedTime} às {getEndTime(selectedTime)})
                </h2>
              </div>

              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
                  <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <p>{errorMessage}</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Nome completo do responsável *
                </label>
                <input
                  type="text"
                  required
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Ex: Maria Clara Oliveira"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(formatWhatsAppMask(e.target.value))}
                  placeholder="(00) 00000-0000"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Nome completo do aluno *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Ex: Lucas Oliveira Santos"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Série em 2027 ({currentSegment.label}) *
                </label>
                <select
                  required
                  value={grade2027}
                  onChange={(e) => setGrade2027(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="">Selecione a série...</option>
                  {currentSegment.grades.map((grade) => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                  Observação (opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Alguma necessidade específica ou informação para a coordenação?"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3.5 text-base font-bold text-white shadow-md hover:bg-orange-700 disabled:opacity-60 transition"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Confirmando vaga...
                  </>
                ) : (
                  <>
                    Confirmar Agendamento
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
