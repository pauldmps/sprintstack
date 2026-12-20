import {
  ActivitySkeleton,
  BurndownSkeleton,
  NextItemsSkeleton,
  WidgetFrameSkeleton,
  WorkStatusSkeleton,
} from '@/components/(main)/dashboard/skeletons';

/** The person's own widget order isn't known yet, so this is the default one. */
const WidgetsLoading = () => (
  <div className="grid gap-4 xl:grid-cols-2">
    <WidgetFrameSkeleton title="Your next items">
      <NextItemsSkeleton />
    </WidgetFrameSkeleton>
    <WidgetFrameSkeleton title="Recent activity">
      <ActivitySkeleton />
    </WidgetFrameSkeleton>
    <WidgetFrameSkeleton title="Burndown">
      <BurndownSkeleton />
    </WidgetFrameSkeleton>
    <WidgetFrameSkeleton title="Work item status">
      <WorkStatusSkeleton />
    </WidgetFrameSkeleton>
  </div>
);

export default WidgetsLoading;
