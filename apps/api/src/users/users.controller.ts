import { Controller, Get, Patch, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { z } from 'zod';
import { pageSizeSchema, userIdSchema, uuidSchema } from '@/common.schema';
import { ZodBody, ZodParam, ZodQuery } from '@/zod-validation.pipe';
import type { Auth } from '../auth/auth';
import { avatarUploadSchema, updateMeSchema, userSearchSchema } from './users.schema';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** People in the active organization, e.g. for @mentions. `search` matches name or email. */
  @Get('users')
  search(
    @Session() session: UserSession<Auth>,
    @ZodQuery('search', userSearchSchema) search: string | null | undefined,
    @ZodQuery('first', pageSizeSchema(20)) first: number,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.usersService.search(activeOrganizationId, { search: search ?? null, first });
  }

  /** Members of a project in the active organization, by name. `after` is the last id shown. */
  @Get('projects/:projectId/users')
  byProject(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodQuery('first', pageSizeSchema(20)) first: number,
    @ZodQuery('after', userIdSchema.optional()) after?: string,
  ) {
    const { activeOrganizationId } = session.session;
    if (!activeOrganizationId) return [];
    return this.usersService.getByProject(activeOrganizationId, { projectId, first, after });
  }

  /**
   * The current user. Doesn't need an active organization: someone who has signed up from an
   * invite has none until they accept it.
   */
  @Get('me')
  me(@Session() session: UserSession<Auth>) {
    return this.usersService.getCurrentUser(session.user.id);
  }

  /** Starts a profile photo upload for the current user. Save its `key` with PATCH /me. */
  @Post('me/avatar-upload')
  createAvatarUpload(
    @Session() session: UserSession<Auth>,
    @ZodBody(avatarUploadSchema) { contentType }: z.output<typeof avatarUploadSchema>,
  ) {
    return this.usersService.createAvatarUpload(session.user.id, contentType);
  }

  /** Updates the current user. Leave a field out to keep it; a null image or jobTitle clears it. */
  @Patch('me')
  updateMe(
    @Session() session: UserSession<Auth>,
    @ZodBody(updateMeSchema) input: z.output<typeof updateMeSchema>,
  ) {
    return this.usersService.updateCurrentUser(session.user.id, input);
  }
}
