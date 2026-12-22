import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import type { Prisma } from '../generated/prisma/client';
import { activeOrganizationOf } from './active-organization';
import type { Auth } from './auth';

export const projectViewer = (session: UserSession<Auth>) => ({
  organizationId: activeOrganizationOf(session),
  userId: session.user.id,
});

export type ProjectViewer = ReturnType<typeof projectViewer>;

export const visibleProject = ({ organizationId, userId }: ProjectViewer) => ({
  organizationId,
  archivedAt: null,
  members: { some: { userId } },
});

export async function requireProject(
  db: Pick<Prisma.TransactionClient, 'projectMember'>,
  viewer: ProjectViewer,
  projectId: string,
  access: 'read' | 'write' | 'admin' = 'read',
) {
  const member = await db.projectMember.findFirst({
    where: {
      projectId,
      userId: viewer.userId,
      project: { organizationId: viewer.organizationId, archivedAt: null },
    },
    select: { role: true },
  });
  if (!member) throw new NotFoundException('Project not found.');
  if (
    (access === 'admin' && member.role !== 'admin') ||
    (access === 'write' && member.role === 'viewer')
  ) {
    throw new ForbiddenException('You cannot make this change to the project.');
  }
}
