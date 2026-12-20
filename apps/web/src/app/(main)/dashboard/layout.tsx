import type { ReactNode } from 'react';
import Dashboard from '@/components/(main)/dashboard';

interface DashboardLayoutProps {
  /** The greeting, from page.tsx. */
  children: ReactNode;
  /** From @summary. */
  summary: ReactNode;
  /** From @widgets. */
  widgets: ReactNode;
}

/**
 * Each section is its own slot, which starts its queries and streams in on its own. Nothing is
 * awaited here: a layout sits outside its loading states, so it would hold up every section.
 */
const DashboardLayout = ({ children, summary, widgets }: DashboardLayoutProps) => (
  <Dashboard greeting={children} summary={summary} widgets={widgets} />
);

export default DashboardLayout;
