import { ForbiddenException } from '@nestjs/common';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { describe, expect, it, vi } from 'vitest';
import type { Auth } from '@/auth/auth';
import { TeamController } from './team.controller';
import type { TeamService } from './team.service';

const sessionWith = (activeOrganizationId: string | null) =>
  ({ session: { activeOrganizationId }, user: { id: 'me' } }) as unknown as UserSession<Auth>;

describe('TeamController', () => {
  it('passes the viewer from the session to the service', async () => {
    const listMembers = vi.fn().mockResolvedValue([]);
    const controller = new TeamController({ listMembers } as unknown as TeamService);

    await controller.listMembers(sessionWith('org1'), 'p1');

    expect(listMembers).toHaveBeenCalledWith({ organizationId: 'org1', userId: 'me' }, 'p1');
  });

  it('refuses without an active organization', () => {
    const controller = new TeamController({} as TeamService);
    expect(() => controller.listMembers(sessionWith(null), 'p1')).toThrow(ForbiddenException);
  });

  it('takes the member and sprint for a capacity from the route', async () => {
    const setSprintCapacity = vi.fn().mockResolvedValue({});
    const controller = new TeamController({ setSprintCapacity } as unknown as TeamService);

    await controller.setSprintCapacity(sessionWith('org1'), 's1', 'u2', { adjustmentDays: -1.5 });

    expect(setSprintCapacity).toHaveBeenCalledWith(
      { organizationId: 'org1', userId: 'me' },
      { sprintId: 's1', userId: 'u2', adjustmentDays: -1.5 },
    );
  });
});
