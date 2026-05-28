import { loadTests } from '@/lib/load-tests';
import TestDetail from '@/components/TestDetail';
import { notFound } from 'next/navigation';

export async function generateStaticParams() {
  const tests = await loadTests();
  return tests.map((t) => ({ testNumber: t.testNumber }));
}

export default async function TestPage({
  params,
}: {
  params: { testNumber: string };
}) {
  const tests = await loadTests();
  const test = tests.find(
    (t) => t.testNumber === decodeURIComponent(params.testNumber),
  );
  if (!test) notFound();
  return <TestDetail test={test} />;
}
