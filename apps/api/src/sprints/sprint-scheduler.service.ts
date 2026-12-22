import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SprintsService } from './sprints.service';

@Injectable()
export class SprintScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(SprintScheduler.name);
  private timer?: ReturnType<typeof setInterval>;
  private running?: Promise<void>;

  constructor(
    private readonly config: ConfigService,
    private readonly sprints: SprintsService,
  ) {}

  onApplicationBootstrap() {
    if (this.config.get('SPRINT_SCHEDULER_ENABLED') !== 'true') return;
    this.tick();
    this.timer = setInterval(() => this.tick(), 60_000);
    this.timer.unref();
  }

  async onModuleDestroy() {
    clearInterval(this.timer);
    await this.running;
  }

  private tick() {
    if (this.running) return;
    this.running = this.advance()
      .catch((error: unknown) => {
        this.logger.error('Could not scan for due sprints.', error);
      })
      .finally(() => {
        this.running = undefined;
      });
  }

  private async advance() {
    const now = new Date();
    for (const { id } of await this.sprints.dueProjects(now)) {
      try {
        await this.sprints.advanceAutomatically(id, now);
      } catch (error) {
        this.logger.error(
          `Could not advance sprints for project ${id}; will retry next tick.`,
          error,
        );
      }
    }
  }
}
