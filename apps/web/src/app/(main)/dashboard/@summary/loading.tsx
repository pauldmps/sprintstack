import { SprintTileSkeleton, StatTileSkeleton } from '@/components/(main)/dashboard/skeletons';

const SummaryLoading = () => (
  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
    <div className="grid md:col-span-2 xl:col-span-1">
      <SprintTileSkeleton />
    </div>
    <StatTileSkeleton label="your assigned items" />
    <StatTileSkeleton label="your review queue" />
  </div>
);

export default SummaryLoading;
