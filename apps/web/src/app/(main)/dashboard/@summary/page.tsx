import { AWAITING_REVIEW } from '@/components/(main)/dashboard/data';
import Summary from '@/components/(main)/dashboard/summary';
import { getSelectedProject } from '@/server/queries/projects';
import { getCurrentSprint } from '@/server/queries/sprints';
import { getMe } from '@/server/queries/users';
import { getWorkItemsByAssignee, getWorkItemsByProjectId } from '@/server/queries/work-items';

/** Awaits only the selected project, whose id the other queries need. */
const SummaryPage = async () => {
  const project = await getSelectedProject();

  const allWorkItems = project ? getWorkItemsByProjectId(project.id) : Promise.resolve([]);
  const userWorkItems = project
    ? getMe().then(({ id }) => getWorkItemsByAssignee(project.id, id))
    : Promise.resolve([]);

  return (
    <Summary
      allWorkItems={allWorkItems}
      userWorkItems={userWorkItems}
      sprint={project ? getCurrentSprint(project.id) : Promise.resolve(null)}
      // Placeholder until the API serves it.
      awaitingReview={Promise.resolve(AWAITING_REVIEW)}
    />
  );
};

export default SummaryPage;
