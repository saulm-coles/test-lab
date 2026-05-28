import type { TestStatus } from '@/lib/types';

const styles: Record<TestStatus, string> = {
  'in-progress': 'border-coles-dark text-coles-dark',
  completed: 'border-coles-red text-coles-red',
  proposed: 'border-coles-stroke text-coles-dark-2',
};

const labels: Record<TestStatus, string> = {
  'in-progress': 'In progress',
  completed: 'Completed',
  proposed: 'Proposed',
};

export default function StatusPill({ status }: { status: TestStatus }) {
  return (
    <span
      className={`inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full border ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
