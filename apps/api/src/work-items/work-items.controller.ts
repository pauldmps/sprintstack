import { Controller, Get, Patch, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { z } from 'zod';
import { activeOrganizationOf } from '@/auth/active-organization';
import type { Auth } from '@/auth/auth';
import { projectViewer } from '@/auth/project-access';
import { userIdSchema, uuidSchema } from '@/common.schema';
import { orNotFound } from '@/or-not-found';
import { ZodBody, ZodParam, ZodQuery } from '@/zod-validation.pipe';
import { WorkItemDetailsService } from './work-item-details.service';
import {
  attachFileSchema,
  attachmentUploadSchema,
  type CreateWorkItem,
  commentSchema,
  createWorkItemSchema,
  linkSchema,
  type UpdateWorkItem,
  updateWorkItemSchema,
} from './work-items.schema';
import { WorkItemsService } from './work-items.service';

@Controller()
export class WorkItemsController {
  constructor(
    private readonly workItemsService: WorkItemsService,
    private readonly details: WorkItemDetailsService,
  ) {}

  /** A project's work items, or only one person's with `assigneeId`. */
  @Get('projects/:projectId/work-items')
  listByProject(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodQuery('assigneeId', userIdSchema.optional()) assigneeId?: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return assigneeId
      ? this.workItemsService.getAllByAssignee(
          activeOrganizationId,
          session.user.id,
          projectId,
          assigneeId,
        )
      : this.workItemsService.getAllByProjectId(activeOrganizationId, session.user.id, projectId);
  }

  /** The project's work items in no sprint. */
  @Get('projects/:projectId/backlog')
  listBacklog(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.workItemsService.getAllInBacklog(activeOrganizationId, session.user.id, projectId);
  }

  @Get('sprints/:sprintId/work-items')
  listBySprint(
    @Session() session: UserSession<Auth>,
    @ZodParam('sprintId', uuidSchema) sprintId: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.workItemsService.getAllBySprintId(activeOrganizationId, session.user.id, sprintId);
  }

  /** Creates a work item. The viewer is the reporter; it goes last in its group. */
  @Post('work-items')
  create(
    @Session() session: UserSession<Auth>,
    @ZodBody(createWorkItemSchema) input: CreateWorkItem,
  ) {
    return this.workItemsService.create(activeOrganizationOf(session), session.user.id, input);
  }

  @Get('work-items/:id')
  getById(@Session() session: UserSession<Auth>, @ZodParam('id', uuidSchema) id: string) {
    return orNotFound(
      this.workItemsService.findById(activeOrganizationOf(session), session.user.id, id),
      'Work item not found.',
    );
  }

  /** Only the fields sent change. Null clears a field that can be empty. */
  @Patch('work-items/:id')
  update(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(updateWorkItemSchema) changes: Omit<UpdateWorkItem, 'id'>,
  ) {
    return this.workItemsService.update(activeOrganizationOf(session), session.user.id, {
      ...changes,
      id,
    });
  }

  @Get('work-items/:id/comments')
  listComments(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) workItemId: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.workItemsService.getAllCommentsByWorkItemId(
      activeOrganizationId,
      session.user.id,
      workItemId,
    );
  }

  @Get('work-items/:id/attachments')
  listAttachments(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) workItemId: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.workItemsService.getAllAttachmentsByWorkItemId(
      activeOrganizationId,
      session.user.id,
      workItemId,
    );
  }

  @Post('work-items/:id/comments')
  addComment(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(commentSchema) input: z.output<typeof commentSchema>,
  ) {
    return this.details.addComment(projectViewer(session), id, input);
  }

  @Get('work-items/:id/links')
  listLinks(@Session() session: UserSession<Auth>, @ZodParam('id', uuidSchema) id: string) {
    return this.details.listLinks(projectViewer(session), id);
  }

  @Post('work-items/:id/links')
  addLink(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(linkSchema) input: z.output<typeof linkSchema>,
  ) {
    return this.details.addLink(projectViewer(session), id, input);
  }

  @Post('projects/:projectId/attachments/upload')
  prepareUpload(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(attachmentUploadSchema) input: z.output<typeof attachmentUploadSchema>,
  ) {
    return this.details.prepareUpload(projectViewer(session), projectId, input);
  }

  @Post('work-items/:id/attachments')
  attachFile(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(attachFileSchema) { attachmentId }: z.output<typeof attachFileSchema>,
  ) {
    return this.details.attach(projectViewer(session), id, attachmentId);
  }
}
