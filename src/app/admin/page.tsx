import { cookies } from 'next/headers';
import { getAllAppointments } from '../actions';
import { AdminDashboard } from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = cookies().get('sv_admin_session');
  const isAuthenticated = session?.value === 'authenticated';

  if (!isAuthenticated) {
    return <AdminDashboard initialAuthenticated={false} initialAppointments={[]} />;
  }

  const appointments = await getAllAppointments();
  return <AdminDashboard initialAuthenticated={true} initialAppointments={appointments} />;
}
