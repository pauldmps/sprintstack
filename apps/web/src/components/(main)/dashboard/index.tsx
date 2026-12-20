'use client';

import DashboardProvider from '@sprintstack/shared/providers/main/dashboard';
import type { ReactNode } from 'react';
import { useProjectContext } from '@/providers/(main)/project';
import ErrorWrapper from './error-wrapper';
import AddWidget from './widgets/add-widget';

/** The dashboard's sections, each rendered by its own route slot. */
interface DashboardProps {
  greeting: ReactNode;
  summary: ReactNode;
  widgets: ReactNode;
}

/** Arranges the sections, and shares the widget order between the add button and the widgets. */
const Dashboard = ({ greeting, summary, widgets }: DashboardProps) => {
  const { projectId } = useProjectContext();
  return (
    <DashboardProvider projectId={projectId}>
      <div className="flex flex-col gap-6 px-4 py-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          {greeting}
          <AddWidget />
        </div>
        {/* The widgets each have their own. */}
        <ErrorWrapper label="your summary">{summary}</ErrorWrapper>
        {widgets}
      </div>
    </DashboardProvider>
  );
};

export default Dashboard;
