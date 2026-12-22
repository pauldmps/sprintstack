import { ConflictException, Injectable } from '@nestjs/common';
import { type ProjectViewer, requireProject } from '@/auth/project-access';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { Cacheable, CacheEvict } from '@/redis/cacheable';
import { type UpdateProjectSettings, WEEKDAYS } from './project-settings.schema';

const settingsKey = (projectId: string) => `api:project-settings:v1:${projectId}`;
const details = { name: true, key: true, description: true } as const;
const settingsInclude = { project: { select: details } } as const;

@Injectable()
export class ProjectSettingsService {
  constructor(private readonly prismaService: PrismaService) {}

  async getProjectSettings(viewer: ProjectViewer, projectId: string) {
    await requireProject(this.prismaService, viewer, projectId);
    return this.readSettings(projectId);
  }

  @Cacheable({ key: settingsKey, ttl: 60_000 })
  private async readSettings(projectId: string) {
    return this.prismaService.projectSettings.findUnique({
      where: { projectId },
      include: settingsInclude,
    });
  }

  async updateProjectSettings(
    viewer: ProjectViewer,
    projectId: string,
    input: UpdateProjectSettings,
  ) {
    try {
      return await this.saveSettings(projectId, viewer, input);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        input.details
      ) {
        throw new ConflictException(`Another project already uses the key ${input.details.key}.`);
      }
      throw error;
    }
  }

  @CacheEvict(settingsKey)
  private async saveSettings(
    projectId: string,
    viewer: ProjectViewer,
    input: UpdateProjectSettings,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await requireProject(tx, viewer, projectId, 'admin');
      if (input.details) await tx.project.update({ where: { id: projectId }, data: input.details });
      const { sprints, notifications } = input;
      const data = {
        ...(sprints && {
          sprintDuration: sprints.length,
          sprintStartsOn: (WEEKDAYS.indexOf(sprints.startDay) + 1) % 7,
          startSprintAutomatically: sprints.autoStart,
          carryOverIncompleteWork: sprints.carryOver,
        }),
        ...(notifications && { notificationSettings: notifications }),
      };
      return tx.projectSettings.upsert({
        where: { projectId },
        create: { projectId, ...data },
        update: data,
        include: settingsInclude,
      });
    });
  }
}
