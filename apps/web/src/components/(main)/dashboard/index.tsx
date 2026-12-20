import type { Sprint } from '@sprintstack/api-client/endpoints/sprints';
import type { User } from '@sprintstack/api-client/endpoints/users';
import type { WorkItem } from '@sprintstack/api-client/endpoints/work-items';
import DashboardProvider from '@sprintstack/shared/providers/main/dashboard';
import { Suspense } from 'react';
import type { ActivityGroup, Burndown as BurndownData, StatusSummary } from './data';
import FirstName from './first-name';
import { NameSkeleton } from './skeletons';
import Summary from './summary';
import Today from './today';
import Widgets from './widgets';
import AddWidget from './widgets/add-widget';

/** The dashboard's data, as promises the route starts without awaiting. */
interface DashboardProps {
  /** The selected project, whose saved widget order the dashboard follows. */
  projectId: string | undefined;
  me: Promise<User>;
  sprint: Promise<Sprint | null>;
  awaitingReview: Promise<number>;
  nextItems: Promise<WorkItem[]>;
  activity: Promise<ActivityGroup[]>;
  burndown: Promise<BurndownData>;
  status: Promise<StatusSummary>;
  allWorkItems: Promise<WorkItem[]>;
  userWorkItems: Promise<WorkItem[]>;
}

/**
 * The layout renders straight away; each section shows its skeleton until its own promise
 * resolves, and an error in its place if it fails.
 */
const Dashboard = ({
  projectId,
  me,
  sprint,
  awaitingReview,
  nextItems,
  activity,
  burndown,
  status,
  allWorkItems,
  userWorkItems,
}: DashboardProps) => (
  <DashboardProvider projectId={projectId}>
    <div className="flex flex-col gap-6 px-4 py-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Today />
          <h1 className="headline text-7xl leading-none">
            Hello,
            <span className="text-brand-ink ml-4">
              {
                <Suspense fallback={<NameSkeleton />}>
                  <FirstName me={me} />
                </Suspense>
              }
              .
            </span>
          </h1>
        </div>
        <AddWidget />
      </div>
      <Summary
        sprint={sprint}
        awaitingReview={awaitingReview}
        allWorkItems={allWorkItems}
        userWorkItems={userWorkItems}
      />
      <Widgets nextItems={nextItems} activity={activity} burndown={burndown} status={status} />
    </div>
  </DashboardProvider>
);

export default Dashboard;
