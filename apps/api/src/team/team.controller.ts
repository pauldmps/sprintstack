import { Controller, Delete, Get, HttpCode, HttpStatus, Patch, Post, Put } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { z } from 'zod';
import { activeOrganizationOf } from '@/auth/active-organization';
import type { Auth } from '@/auth/auth';
import { userIdSchema, uuidSchema } from '@/common.schema';
import { ZodBody, ZodParam, ZodQuery } from '@/zod-validation.pipe';
import {
  addTeamMemberSchema,
  type CreateHoliday,
  createHolidaySchema,
  isoDateSchema,
  setSprintCapacitySchema,
  type TimeOffEntry,
  timeOffSchema,
  type UpdateHoliday,
  updateHolidaySchema,
  updateTeamMemberSchema,
} from './team.schema';
import { TeamService, type Viewer } from './team.service';

const optionalDate = isoDateSchema.optional();

/** The signed-in person in their active organization; team data always lives in one. */
export const viewerOf = (session: UserSession<Auth>): Viewer => ({
  organizationId: activeOrganizationOf(session),
  userId: session.user.id,
});

/** A project's team page: members, holidays, time off and sprint capacity. */
@Controller()
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  // Members --------------------------------------------------------------------------------------

  /** The project's members, by name. */
  @Get('projects/:projectId/members')
  listMembers(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
  ) {
    return this.teamService.listMembers(viewerOf(session), projectId);
  }

  /** Adds someone from the organization to the project. Admins only. */
  @Post('projects/:projectId/members')
  addMember(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(addTeamMemberSchema) { userId, role }: z.output<typeof addTeamMemberSchema>,
  ) {
    return this.teamService.addMember(viewerOf(session), projectId, userId, role);
  }

  /** Changes a member's role (admins), or title and estimates (admins or themselves). */
  @Patch('projects/:projectId/members/:userId')
  updateMember(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodParam('userId', userIdSchema) userId: string,
    @ZodBody(updateTeamMemberSchema) input: z.output<typeof updateTeamMemberSchema>,
  ) {
    return this.teamService.updateMember(viewerOf(session), projectId, { ...input, userId });
  }

  /** Takes someone off the project. Admins only; never the last admin. */
  @Delete('projects/:projectId/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeMember(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodParam('userId', userIdSchema) userId: string,
  ) {
    await this.teamService.removeMember(viewerOf(session), projectId, userId);
  }

  // Holidays -------------------------------------------------------------------------------------

  /** The project's holidays, earliest first, optionally between two ISO dates. */
  @Get('projects/:projectId/holidays')
  listHolidays(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodQuery('from', optionalDate) from?: string,
    @ZodQuery('to', optionalDate) to?: string,
  ) {
    return this.teamService.listHolidays(viewerOf(session), projectId, from, to);
  }

  /** Admins only. */
  @Post('projects/:projectId/holidays')
  createHoliday(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(createHolidaySchema) input: CreateHoliday,
  ) {
    return this.teamService.createHoliday(viewerOf(session), projectId, input);
  }

  /** Admins only. Only the fields sent change. */
  @Patch('holidays/:id')
  updateHoliday(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(updateHolidaySchema) input: UpdateHoliday,
  ) {
    return this.teamService.updateHoliday(viewerOf(session), id, input);
  }

  /** Admins only. */
  @Delete('holidays/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteHoliday(
    @Session() session: UserSession<Auth>,
    @ZodParam('id', uuidSchema) id: string,
  ) {
    await this.teamService.deleteHoliday(viewerOf(session), id);
  }

  // Time off -------------------------------------------------------------------------------------

  /** Time off of the project's members, optionally only what touches two ISO dates. */
  @Get('projects/:projectId/time-off')
  listTimeOff(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodQuery('from', optionalDate) from?: string,
    @ZodQuery('to', optionalDate) to?: string,
  ) {
    return this.teamService.listTimeOff(viewerOf(session), projectId, from, to);
  }

  /** Books time off for yourself, or for anyone on the project if an admin. */
  @Post('projects/:projectId/time-off')
  createTimeOff(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(timeOffSchema) input: TimeOffEntry,
  ) {
    return this.teamService.createTimeOff(viewerOf(session), projectId, input);
  }

  /** Your own entries, or anyone's if an admin. Replaces the whole entry. */
  @Put('projects/:projectId/time-off/:id')
  updateTimeOff(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodParam('id', uuidSchema) id: string,
    @ZodBody(timeOffSchema) input: TimeOffEntry,
  ) {
    return this.teamService.updateTimeOff(viewerOf(session), projectId, id, input);
  }

  /** Your own entries, or anyone's if an admin. */
  @Delete('projects/:projectId/time-off/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteTimeOff(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodParam('id', uuidSchema) id: string,
  ) {
    await this.teamService.deleteTimeOff(viewerOf(session), projectId, id);
  }

  // Sprint capacity ------------------------------------------------------------------------------

  /** Hand-made capacity adjustments for the project's sprints, or one sprint's. */
  @Get('projects/:projectId/sprint-capacities')
  listSprintCapacities(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodQuery('sprintId', uuidSchema.optional()) sprintId?: string,
  ) {
    return this.teamService.listSprintCapacities(viewerOf(session), projectId, sprintId);
  }

  /** Sets a member's adjustment for a sprint; zero clears it. Yourself, or anyone if an admin. */
  @Put('sprints/:sprintId/capacities/:userId')
  setSprintCapacity(
    @Session() session: UserSession<Auth>,
    @ZodParam('sprintId', uuidSchema) sprintId: string,
    @ZodParam('userId', userIdSchema) userId: string,
    @ZodBody(setSprintCapacitySchema) { adjustmentDays }: z.output<typeof setSprintCapacitySchema>,
  ) {
    return this.teamService.setSprintCapacity(viewerOf(session), {
      sprintId,
      userId,
      adjustmentDays,
    });
  }
}
