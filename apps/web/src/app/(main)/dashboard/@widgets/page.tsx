import {
  ACTIVITY,
  BURNDOWN,
  BURNDOWN_TICKS,
  NEXT_ITEMS,
  SPRINT,
  STATUS_COUNTS,
} from '@/components/(main)/dashboard/data';
import Widgets from '@/components/(main)/dashboard/widgets';

/** Placeholders until the API serves these; each becomes a query started here without awaiting. */
const WidgetsPage = () => (
  <Widgets
    nextItems={Promise.resolve(NEXT_ITEMS)}
    activity={Promise.resolve(ACTIVITY)}
    burndown={Promise.resolve({ sprint: SPRINT, points: BURNDOWN, ticks: BURNDOWN_TICKS })}
    status={Promise.resolve({ sprintName: SPRINT.name, counts: STATUS_COUNTS })}
  />
);

export default WidgetsPage;
