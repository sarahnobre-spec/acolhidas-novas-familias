import { getAvailabilityCounts } from './actions';
import { BookingFlow } from '@/components/BookingFlow';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialCounts = await getAvailabilityCounts();

  return (
    <main className="min-h-screen pb-12">
      <BookingFlow initialCounts={initialCounts} />
    </main>
  );
}
