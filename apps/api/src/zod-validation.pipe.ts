import {
  BadRequestException,
  Body,
  Injectable,
  Param,
  type PipeTransform,
  Query,
} from '@nestjs/common';
import { z } from 'zod';

/**
 * Parses a route param, query value or body with a zod schema and passes on its output,
 * transforms included. A failure is a 400 with zod's message.
 */
@Injectable()
export class ZodValidationPipe<T extends z.ZodType> implements PipeTransform<unknown, z.output<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) throw new BadRequestException(z.prettifyError(result.error));
    return result.data;
  }
}

/** The request body, parsed with `schema`. */
export const ZodBody = (schema: z.ZodType) => Body(new ZodValidationPipe(schema));

/** A route param, parsed with `schema`. */
export const ZodParam = (name: string, schema: z.ZodType) =>
  Param(name, new ZodValidationPipe(schema));

/** A query string value, parsed with `schema`. Values arrive as strings, so coerce numbers. */
export const ZodQuery = (name: string, schema: z.ZodType) =>
  Query(name, new ZodValidationPipe(schema));
