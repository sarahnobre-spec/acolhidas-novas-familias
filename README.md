# Acolhida Família — Colégio Saber Viver

Sistema web mobile-first de agendamento individualizado para o evento **Acolhida Família (15 e 16 de dezembro)**, desenvolvido com **Next.js (App Router)**, **Tailwind CSS**, **Lucide Icons** e **Supabase**.

## Como publicar na Vercel (Passo a Passo)

### 1. Configurar o Banco de Dados (Supabase)
1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Abra o **SQL Editor** no menu lateral, cole todo o conteúdo do arquivo `supabase/schema.sql` e clique em **Run**.
3. Vá em **Project Settings > API** e copie:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **service_role** key (`SUPABASE_SERVICE_ROLE_KEY`)

### 2. Adicionar Logo (Opcional)
- Caso deseje exibir o brasão/logo oficial, salve o arquivo em `public/logo-saber-viver.png`. Se não houver arquivo, o sistema exibe automaticamente um emblema institucional elegante.

### 3. Deploy na Vercel
**Opção A — Via GitHub (Recomendado):**
1. Crie um repositório no GitHub e envie os arquivos desta pasta.
2. Acesse [vercel.com/new](https://vercel.com/new), importe o repositório e configure as **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD` (senha de acesso ao painel `/admin`)
   - `NEXT_PUBLIC_LUNCH_BREAK` (`false` por padrão; altere para `true` se desejar bloquear o horário das 12:00)
3. Clique em **Deploy**.

**Opção B — Via Terminal (Vercel CLI):**
```bash
npm install
npx vercel --prod
```
