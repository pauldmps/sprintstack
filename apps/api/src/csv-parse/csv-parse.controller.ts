import { Controller, Post } from '@nestjs/common';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { activeOrganizationOf } from '@/auth/active-organization';
import type { Auth } from '@/auth/auth';
import { uuidSchema } from '@/common.schema';
import { ZodBody, ZodParam } from '@/zod-validation.pipe';
import type { CsvImportModel } from './csv-parse.model';
import { csvImportSchema } from './csv-parse.schema';
import { CsvParseService } from './csv-parse.service';

/** CSV imports: the client reads the file and sends its text, so no multipart upload is needed. */
@Controller('projects/:projectId/csv-import')
export class CsvParseController {
  constructor(private readonly csvParseService: CsvParseService) {}

  /**
   * Imports work items from a CSV export into a project. AI matches the columns to fields; values
   * are converted and checked before anything is written.
   */
  @Post()
  importCsv(
    @Session() session: UserSession<Auth>,
    @ZodParam('projectId', uuidSchema) projectId: string,
    @ZodBody(csvImportSchema) { content }: { content: string },
  ): Promise<CsvImportModel> {
    return this.csvParseService.importCsv(
      content,
      projectId,
      activeOrganizationOf(session),
      session.user.id,
    );
  }
}
