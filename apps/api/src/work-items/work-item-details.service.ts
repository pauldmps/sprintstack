import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import { type ProjectViewer, requireProject, visibleProject } from '@/auth/project-access';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { StorageService } from '@/storage/storage.service';
import type { attachmentUploadSchema, commentSchema, linkSchema } from './work-items.schema';
import { WorkItemsService } from './work-items.service';

const uploadPrefix = (projectId: string) => `staged/projects/${projectId}/`;

@Injectable()
export class WorkItemDetailsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly workItems: WorkItemsService,
  ) {}

  async prepareUpload(
    viewer: ProjectViewer,
    projectId: string,
    input: z.output<typeof attachmentUploadSchema>,
  ) {
    await requireProject(this.prisma, viewer, projectId, 'write');
    const storageKey = `${uploadPrefix(projectId)}${randomUUID()}`;
    const upload = await this.storage.getFileUploadUrl(storageKey, input.mimeType, input.sizeBytes);
    const { id } = await this.prisma.attachment.create({
      data: { ...input, storageKey, uploadedById: viewer.userId },
      select: { id: true },
    });
    return { attachmentId: id, ...upload };
  }

  async attach(viewer: ProjectViewer, id: string, attachmentId: string) {
    const { projectId } = await this.item(this.prisma, viewer, id);
    await requireProject(this.prisma, viewer, projectId, 'write');
    const attachment = await this.prisma.attachment.findFirst({
      where: {
        id: attachmentId,
        uploadedById: viewer.userId,
        workItemId: null,
        storageKey: { startsWith: uploadPrefix(projectId) },
      },
    });
    if (!attachment) throw new NotFoundException('Pending attachment not found.');
    const file = await this.storage.getUploadedFile(attachment.storageKey);
    const etag = file?.etag;
    if (!etag || file.sizeBytes !== attachment.sizeBytes || file.mimeType !== attachment.mimeType) {
      throw new ConflictException('Upload the expected file before attaching it.');
    }
    const storageKey = `projects/${projectId}/attachments/${attachmentId}`;
    return this.prisma.$transaction(async (tx) => {
      await this.item(tx, viewer, id);
      await requireProject(tx, viewer, projectId, 'write');
      const result = await tx.attachment.updateMany({
        where: { id: attachmentId, workItemId: null },
        data: { workItemId: id, storageKey },
      });
      if (!result.count) throw new ConflictException('Attachment was already claimed.');
      if (!(await this.storage.finalizeUpload(attachment.storageKey, storageKey, etag))) {
        throw new ConflictException(
          'The upload changed. Upload the file again before attaching it.',
        );
      }
      await tx.activity.create({
        data: {
          projectId,
          workItemId: id,
          actorId: viewer.userId,
          action: 'attached',
          data: { attachmentId },
        },
      });
      const { storageKey: _pendingKey, ...metadata } = attachment;
      return { ...metadata, workItemId: id };
    });
  }

  async addComment(viewer: ProjectViewer, id: string, { body }: z.output<typeof commentSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const { projectId } = await this.item(tx, viewer, id);
      await requireProject(tx, viewer, projectId, 'write');
      const comment = await tx.comment.create({
        data: { workItemId: id, authorId: viewer.userId, body: body as Prisma.InputJsonValue },
      });
      await tx.activity.create({
        data: {
          projectId,
          workItemId: id,
          actorId: viewer.userId,
          action: 'commented',
          data: { commentId: comment.id },
        },
      });
      return comment;
    });
  }

  async listLinks(viewer: ProjectViewer, id: string) {
    const { projectId } = await this.item(this.prisma, viewer, id);
    const target = { select: { id: true, number: true, title: true, type: true } } as const;
    const [links, hierarchy] = await Promise.all([
      this.prisma.workItemLink.findMany({
        where: {
          OR: [{ fromId: id }, { toId: id }],
          from: { deletedAt: null, project: visibleProject(viewer) },
          to: { deletedAt: null, project: visibleProject(viewer) },
        },
        include: { from: target, to: target },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.workItem.findFirst({
        where: { id, projectId, deletedAt: null },
        select: {
          parent: { select: { ...target.select, projectId: true, deletedAt: true } },
          children: {
            where: { projectId, deletedAt: null },
            ...target,
            orderBy: { number: 'asc' },
          },
        },
      }),
    ]);
    const result = links.map(({ id: linkId, fromId, from, to, kind }) => ({
      id: linkId,
      target: fromId === id ? to : from,
      kind:
        kind === 'precedes'
          ? fromId === id
            ? 'succeeded_by'
            : 'preceded_by'
          : kind === 'causes' && fromId !== id
            ? 'caused_by'
            : kind,
    }));
    const parent = hierarchy?.parent;
    return [
      ...(parent?.projectId === projectId && !parent.deletedAt
        ? [
            {
              id: parent.id,
              kind: 'parent' as const,
              target: {
                id: parent.id,
                number: parent.number,
                title: parent.title,
                type: parent.type,
              },
            },
          ]
        : []),
      ...(hierarchy?.children ?? []).map((child) => ({
        id: child.id,
        kind: 'child' as const,
        target: child,
      })),
      ...result,
    ];
  }

  async addLink(
    viewer: ProjectViewer,
    id: string,
    { targetId, kind }: z.output<typeof linkSchema>,
  ) {
    if (id === targetId) throw new BadRequestException('An item cannot link to itself.');
    if (kind === 'parent' || kind === 'child') {
      const { projectId } = await this.item(this.prisma, viewer, id);
      await requireProject(this.prisma, viewer, projectId, 'write');
      await this.workItems.update(viewer.organizationId, viewer.userId, {
        id: kind === 'parent' ? id : targetId,
        parentId: kind === 'parent' ? targetId : id,
      });
      return { id: targetId, targetId, kind };
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { projectId } = await this.item(tx, viewer, id);
        await requireProject(tx, viewer, projectId, 'write');
        const target = await tx.workItem.findFirst({
          where: { id: targetId, projectId, deletedAt: null },
          select: { id: true },
        });
        if (!target) throw new NotFoundException('Target work item not found in this project.');
        const inverse =
          kind === 'caused_by' || kind === 'preceded_by' || (kind === 'related' && id > targetId);
        const link = await tx.workItemLink.create({
          data: {
            fromId: inverse ? targetId : id,
            toId: inverse ? id : targetId,
            kind:
              kind === 'caused_by'
                ? 'causes'
                : kind === 'succeeded_by' || kind === 'preceded_by'
                  ? 'precedes'
                  : kind,
            createdById: viewer.userId,
          },
        });
        await tx.activity.create({
          data: {
            projectId,
            workItemId: id,
            actorId: viewer.userId,
            action: 'linked',
            data: { targetId, kind },
          },
        });
        return { id: link.id, targetId, kind };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This link already exists.');
      }
      throw error;
    }
  }

  private async item(db: Prisma.TransactionClient, viewer: ProjectViewer, id: string) {
    const item = await db.workItem.findFirst({
      where: { id, deletedAt: null, project: visibleProject(viewer) },
      select: { projectId: true },
    });
    if (!item) throw new NotFoundException('Work item not found.');
    return item;
  }
}
