import { loadTests } from '@/lib/load-tests';
import HomeView from '@/components/HomeView';

export const dynamic = 'force-static';

export default async function HomePage() {
  const tests = await loadTests();
  return <HomeView tests={tests} />;
}
