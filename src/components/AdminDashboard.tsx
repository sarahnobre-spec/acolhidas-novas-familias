'use client';

import { useState } from 'react';
import {
  Lock,
  Search,
  Download,
  Printer,
  Plus,
  Trash2,
  LogOut,
  Users,
  Calendar,
  X,
} from 'lucide-react';
import {
  Appointment,
  loginAdmin,
  logoutAdmin,
  updateAppointmentStatus,
  cancelAppointment,
  submitBooking,
  getAllAppointments,
} from '@/app/actions';
import {
  SEGMENTS,
  SegmentKey,
  EVENT_DAYS_CUSTOM,
  ACTIVE_TIME_SLOTS,
  TOTAL_CAPACITY,
} from '@/lib/constants';
import { formatWhatsAppMask, getEndTime } from '@/lib/utils';

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialAppointments: Appointment[];
}

export function AdminDashboard({
  initialAuthenticated,
  initialAppointments,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [filterDay, setFilterDay] = useState<string>(EVENT_DAYS_CUSTOM[0].date);
  const [filterSegment, setFilterSegment] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualSegment, setManualSegment] = useState<SegmentKey>('infantil');
  const [manualDate, setManualDate] = useState<string>(EVENT_DAYS_CUSTOM[0].date);
  const [manualTime, setManualTime] = useState<string>(ACTIVE_TIME_SLOTS[0]);
  const [manualGuardian, setManualGuardian] = useState('');
  const [manualWhatsapp, setManualWhatsapp] = useState('');
  const [manualStudent, setManualStudent] = useState('');
  const [manualGrade, setManualGrade] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualError, setManualError] = useState('');
  const [isSavingManual, setIsSavingManual] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginAdmin(password);
    if (res.success) {
      setAuthenticated(true);
      const data = await getAllAppointments();
      setAppointments(data);
    } else {
      setLoginError(res.message || 'Senha inválida');
    }
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-xl bg-white p-6 shadow-md border border-slate-200 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#1E3A8A]">
            <Lock className="h-5 w-5" />
            <h1 className="text-lg font-bold">Painel da Secretaria</h1>
          </div>
          <p className="text-xs text-slate-500">
            Acesso restrito — Acolhida Família (Colégio Saber Viver)
          </p>
          {loginError && <p className="text-xs font-semibold text-red-600">{loginError}</p>}
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite a senha administrativa"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1E3A8A] focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#1E3A8A] py-2.5 text-sm font-bold text-white hover:bg-blue-900"
          >
            Entrar
          </button>
        </form>
      </div>
    );
  }

  const totalBooked = appointments.length;
  const countBySegment = {
    infantil: appointments.filter((a) => a.segment === 'infantil').length,
    fund1: appointments.filter((a) => a.segment === 'fund1').length,
    fund2_medio: appointments.filter((a) => a.segment === 'fund2_medio').length,
  };
  const countDay1 = appointments.filter((a) => a.event_date === EVENT_DAYS_CUSTOM[0].date).length;
  const countDay2 = appointments.filter((a) => a.event_date === EVENT_DAYS_CUSTOM[1].date).length;

  const filteredAppointments = appointments.filter((app) => {
    if (app.event_date !== filterDay) return false;
    if (filterSegment !== 'all' && app.segment !== filterSegment) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchStudent = app.student_name.toLowerCase().includes(q);
      const matchGuardian = app.guardian_name.toLowerCase().includes(q);
      const matchProtocol = app.protocol.toLowerCase().includes(q);
      if (!matchStudent && !matchGuardian && !matchProtocol) return false;
    }
    return true;
  });

  const handleStatusChange = async (
    id: string,
    newStatus: 'aguardando' | 'compareceu' | 'faltou'
  ) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
    await updateAppointmentStatus(id, newStatus);
  };

  const handleCancel = async (app: Appointment) => {
    const ok = window.confirm(
      `Cancelar agendamento ${app.protocol} de ${app.student_name} (${app.event_time})? A vaga será liberada imediatamente.`
    );
    if (!ok) return;

    await cancelAppointment(app.id);
    setAppointments((prev) => prev.filter((a) => a.id !== app.id));
  };

  const handleExportCSV = () => {
    const headers = [
      'Protocolo',
      'Data',
      'Horário',
      'Segmento',
      'Série',
      'Aluno',
      'Responsável',
      'WhatsApp',
      'Status',
    ];

    const statusLabels = {
      aguardando: 'Aguardando',
      compareceu: 'Compareceu',
      faltou: 'Faltou',
    };

    const rows = appointments.map((a) => {
      const [y, m, d] = a.event_date.split('-');
      return [
        a.protocol,
        `${d}/${m}/${y}`,
        a.event_time,
        SEGMENTS[a.segment].label,
        a.grade_2027,
        `"${a.student_name.replace(/"/g, '""')}"`,
        `"${a.guardian_name.replace(/"/g, '""')}"`,
        a.whatsapp,
        statusLabels[a.status],
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `acolhida-familia-saber-viver-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingManual(true);
    setManualError('');

    const res = await submitBooking({
      segment: manualSegment,
      event_date: manualDate,
      event_time: manualTime,
      guardian_name: manualGuardian,
      whatsapp: manualWhatsapp,
      student_name: manualStudent,
      grade_2027: manualGrade,
      notes: manualNotes,
    });

    setIsSavingManual(false);

    if (!res.success) {
      setManualError(res.message || 'Erro ao agendar.');
      return;
    }

    const updated = await getAllAppointments();
    setAppointments(updated);
    setShowManualModal(false);
    setManualGuardian('');
    setManualWhatsapp('');
    setManualStudent('');
    setManualGrade('');
    setManualNotes('');
  };

  const getSlotCapacityForFilter = () => {
    if (filterSegment === 'all') {
      return (
        SEGMENTS.infantil.capacityPerSlot +
        SEGMENTS.fund1.capacityPerSlot +
        SEGMENTS.fund2_medio.capacityPerSlot
      );
    }
    return SEGMENTS[filterSegment as SegmentKey].capacityPerSlot;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm border border-slate-200 print:shadow-none print:border-b print:rounded-none">
        <div>
          <h1 className="text-xl font-extrabold text-[#1E3A8A]">
            Gestão Acolhida Família — Colégio Saber Viver
          </h1>
          <p className="text-xs text-slate-500">
            Controle de vagas, check-in e lista de atendimento •{' '}
            {EVENT_DAYS_CUSTOM.find((d) => d.date === filterDay)?.label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={() => setShowManualModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-700"
          >
            <Plus className="h-4 w-4" />
            Agendamento Manual
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-[#1E3A8A]" />
            Exportar CSV
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-[#1E3A8A]" />
            Imprimir Lista (A4)
          </button>

          <button
            onClick={async () => {
              await logoutAdmin();
              setAuthenticated(false);
            }}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-red-600"
            title="Sair"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 no-print">
        <div className="rounded-xl bg-[#1E3A8A] p-4 text-white shadow-sm">
          <p className="text-[11px] uppercase text-blue-200 font-semibold">Total Geral</p>
          <p className="mt-1 text-2xl font-extrabold">
            {totalBooked} <span className="text-sm font-normal text-blue-200">de {TOTAL_CAPACITY}</span>
          </p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-200">
          <p className="text-[11px] uppercase text-slate-400 font-semibold">Ed. Infantil</p>
          <p className="mt-1 text-xl font-extrabold text-slate-800">
            {countBySegment.infantil}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {ACTIVE_TIME_SLOTS.length * 2 * 3}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-200">
          <p className="text-[11px] uppercase text-slate-400 font-semibold">Fundamental I</p>
          <p className="mt-1 text-xl font-extrabold text-slate-800">
            {countBySegment.fund1}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {ACTIVE_TIME_SLOTS.length * 2 * 2}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-200">
          <p className="text-[11px] uppercase text-slate-400 font-semibold">Fund. II e Médio</p>
          <p className="mt-1 text-xl font-extrabold text-slate-800">
            {countBySegment.fund2_medio}{' '}
            <span className="text-xs font-normal text-slate-400">
              / {ACTIVE_TIME_SLOTS.length * 2 * 1}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-200">
          <p className="text-[11px] uppercase text-slate-400 font-semibold">Dia 15/12</p>
          <p className="mt-1 text-xl font-extrabold text-[#EA580C]">{countDay1} famílias</p>
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm border border-slate-200">
          <p className="text-[11px] uppercase text-slate-400 font-semibold">Dia 16/12</p>
          <p className="mt-1 text-xl font-extrabold text-[#EA580C]">{countDay2} famílias</p>
        </div>
      </div>

      <div className="mb-5 flex flex-col sm:flex-row gap-3 rounded-xl bg-white p-4 shadow-sm border border-slate-200 no-print">
        <div className="flex gap-2">
          {EVENT_DAYS_CUSTOM.map((day) => (
            <button
              key={day.date}
              onClick={() => setFilterDay(day.date)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filterDay === day.date
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {day.shortLabel}
            </button>
          ))}
        </div>

        <select
          value={filterSegment}
          onChange={(e) => setFilterSegment(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">Todos os segmentos</option>
          <option value="infantil">Educação Infantil</option>
          <option value="fund1">Ensino Fundamental I</option>
          <option value="fund2_medio">Fundamental II e Médio</option>
        </select>

        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por aluno, responsável ou protocolo (#SV-...)..."
            className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-[#1E3A8A] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4">
        {ACTIVE_TIME_SLOTS.map((time) => {
          const slotApps = filteredAppointments.filter((a) => a.event_time === time);
          const maxSlotCap = getSlotCapacityForFilter();
          const isFull = slotApps.length >= maxSlotCap;

          return (
            <div
              key={time}
              className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden print-break-inside-avoid"
            >
              <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-extrabold text-[#1E3A8A]">
                    {time} às {getEndTime(time)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isFull
                        ? 'bg-red-100 text-red-700'
                        : 'bg-blue-100 text-[#1E3A8A]'
                    }`}
                  >
                    <Users className="inline h-3 w-3 mr-1" />
                    Ocupação: {slotApps.length}/{maxSlotCap} {isFull ? '(LOTADO)' : ''}
                  </span>
                </div>
              </div>

              {slotApps.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-400 italic">
                  Nenhum agendamento neste horário para o filtro selecionado.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {slotApps.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/60"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono font-bold text-slate-700">
                            {app.protocol}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {app.student_name}
                          </span>
                          <span className="rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[11px] font-semibold text-[#EA580C]">
                            {app.grade_2027} • {SEGMENTS[app.segment].shortLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          Resp.: <strong>{app.guardian_name}</strong> • WhatsApp:{' '}
                          <a
                            href={`https://wa.me/55${app.whatsapp.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1E3A8A] underline"
                          >
                            {app.whatsapp}
                          </a>
                        </p>
                        {app.notes && (
                          <p className="text-xs text-amber-800 bg-amber-50 inline-block px-2 py-0.5 rounded mt-1">
                            Obs: {app.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 no-print shrink-0">
                        <button
                          onClick={() => handleStatusChange(app.id, 'aguardando')}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold border transition ${
                            app.status === 'aguardando'
                              ? 'bg-amber-400 border-amber-500 text-amber-950'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-amber-50'
                          }`}
                        >
                          Aguardando
                        </button>

                        <button
                          onClick={() => handleStatusChange(app.id, 'compareceu')}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold border transition ${
                            app.status === 'compareceu'
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-emerald-50'
                          }`}
                        >
                          Compareceu
                        </button>

                        <button
                          onClick={() => handleStatusChange(app.id, 'faltou')}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold border transition ${
                            app.status === 'faltou'
                              ? 'bg-red-600 border-red-700 text-white'
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-red-50'
                          }`}
                        >
                          Faltou
                        </button>

                        <button
                          onClick={() => handleCancel(app)}
                          title="Cancelar e liberar vaga"
                          className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="hidden print:block text-xs font-semibold uppercase text-slate-600">
                        [ {app.status} ]
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#1E3A8A]">
                Novo Agendamento Manual (Secretaria)
              </h2>
              <button
                onClick={() => setShowManualModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {manualError && (
              <p className="rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-red-700">
                {manualError}
              </p>
            )}

            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Segmento
                  </label>
                  <select
                    value={manualSegment}
                    onChange={(e) => {
                      setManualSegment(e.target.value as SegmentKey);
                      setManualGrade('');
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="infantil">Ed. Infantil</option>
                    <option value="fund1">Fundamental I</option>
                    <option value="fund2_medio">Fund. II e Médio</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Série 2027
                  </label>
                  <select
                    required
                    value={manualGrade}
                    onChange={(e) => setManualGrade(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="">Selecione...</option>
                    {SEGMENTS[manualSegment].grades.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Dia
                  </label>
                  <select
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    {EVENT_DAYS_CUSTOM.map((d) => (
                      <option key={d.date} value={d.date}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Horário
                  </label>
                  <select
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  >
                    {ACTIVE_TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {t} às {getEndTime(t)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  Nome do Aluno *
                </label>
                <input
                  type="text"
                  required
                  value={manualStudent}
                  onChange={(e) => setManualStudent(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Responsável *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualGuardian}
                    onChange={(e) => setManualGuardian(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={manualWhatsapp}
                    onChange={(e) => setManualWhatsapp(formatWhatsAppMask(e.target.value))}
                    placeholder="(00) 00000-0000"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  Observação
                </label>
                <input
                  type="text"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Ex: Encaixe via telefone"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingManual}
                className="w-full rounded-xl bg-[#EA580C] py-2.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {isSavingManual ? 'Salvando...' : 'Confirmar Encaixe'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
