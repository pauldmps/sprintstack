import { Module } from '@nestjs/common';
import { CsvParseController } from './csv-parse.controller';
import { CsvParseService } from './csv-parse.service';

/** Importing work items from CSV text the client sends. */
@Module({
  controllers: [CsvParseController],
  providers: [CsvParseService],
})
export class CsvParseModule {}
