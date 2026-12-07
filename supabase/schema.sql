-- 1. Tabela de Agendamentos
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol VARCHAR(20) UNIQUE NOT NULL,
  segment VARCHAR(30) NOT NULL CHECK (segment IN ('infantil', 'fund1', 'fund2_medio')),
  event_date DATE NOT NULL CHECK (event_date IN ('2026-12-15', '2026-12-16')),
  event_time VARCHAR(5) NOT NULL,
  guardian_name TEXT NOT NULL,
  whatsapp VARCHAR(20) NOT NULL,
  student_name TEXT NOT NULL,
  student_name_normalized TEXT NOT NULL,
  grade_2027 VARCHAR(50) NOT NULL,
  notes TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'aguardando' CHECK (status IN ('aguardando', 'compareceu', 'faltou')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Índice Único para impedir duplicidade (mesmo aluno + mesma série)
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_student_grade 
ON public.appointments (student_name_normalized, grade_2027);

-- Índice para performance nas buscas por segmento/data/horário
CREATE INDEX IF NOT EXISTS idx_slot_lookup 
ON public.appointments (segment, event_date, event_time);

-- Sequência para protocolo único (#SV-1001, #SV-1002...)
CREATE SEQUENCE IF NOT EXISTS protocol_seq START 1001;

-- 3. Função Transacional (RPC) com Lock de Concorrência
CREATE OR REPLACE FUNCTION public.create_booking(
  p_segment VARCHAR,
  p_event_date DATE,
  p_event_time VARCHAR,
  p_guardian_name TEXT,
  p_whatsapp VARCHAR,
  p_student_name TEXT,
  p_grade_2027 VARCHAR,
  p_notes TEXT DEFAULT NULL,
  p_max_capacity INT DEFAULT 1
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_count INT;
  v_normalized_student TEXT;
  v_protocol VARCHAR(20);
  v_record RECORD;
BEGIN
  -- Normaliza nome do aluno (trim, lowercase, espaços simples)
  v_normalized_student := LOWER(REGEXP_REPLACE(TRIM(p_student_name), '\s+', ' ', 'g'));

  -- Trava transacional exclusiva para a combinação (segmento + data + horário)
  PERFORM pg_advisory_xact_lock(hashtext(p_segment || ':' || p_event_date::TEXT || ':' || p_event_time));

  -- Verifica duplicidade de aluno + série
  IF EXISTS (
    SELECT 1 FROM public.appointments 
    WHERE student_name_normalized = v_normalized_student 
      AND grade_2027 = p_grade_2027
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error_code', 'DUPLICATE_STUDENT',
      'message', 'Este aluno já possui um agendamento confirmado para esta série.'
    );
  END IF;

  -- Conta vagas já ocupadas no slot
  SELECT COUNT(*) INTO v_current_count
  FROM public.appointments
  WHERE segment = p_segment
    AND event_date = p_event_date
    AND event_time = p_event_time;

  IF v_current_count >= p_max_capacity THEN
    RETURN jsonb_build_object(
      'success', false,
      'error_code', 'SLOT_FULL',
      'message', 'Que pena! Esta vaga acabou de ser preenchida por outra família. Por favor, escolha outro horário disponível.'
    );
  END IF;

  -- Gera protocolo único
  v_protocol := '#SV-' || nextval('protocol_seq')::TEXT;

  -- Insere o registro
  INSERT INTO public.appointments (
    protocol, segment, event_date, event_time,
    guardian_name, whatsapp, student_name, student_name_normalized,
    grade_2027, notes
  ) VALUES (
    v_protocol, p_segment, p_event_date, p_event_time,
    TRIM(p_guardian_name), TRIM(p_whatsapp), TRIM(p_student_name), v_normalized_student,
    p_grade_2027, NULLIF(TRIM(COALESCE(p_notes, '')), '')
  )
  RETURNING * INTO v_record;

  RETURN jsonb_build_object(
    'success', true,
    'data', row_to_json(v_record)
  );
END;
$$;
