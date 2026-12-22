import {
  BadRequestException,
  Body,
  Injectable,
  Param,
  type PipeTransform,
  Query,
} from '@nestjs/common';
import { ApiBody, ApiParam, type ApiParamOptions, ApiQuery } from '@nestjs/swagger';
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

const inputSchema = (schema: z.ZodType) => {
  const { $schema, ...input } = z.toJSONSchema(schema, {
    io: 'input',
    target: 'draft-2020-12',
    unrepresentable: 'any',
  });
  // Swagger's TypeScript declarations still model the narrower OpenAPI 3.0 schema.
  return input as Extract<ApiParamOptions, { schema: object }>['schema'];
};

const documented =
  (parameter: ParameterDecorator, operation: MethodDecorator): ParameterDecorator =>
  (target, key, index) => {
    parameter(target, key, index);
    if (key === undefined) return;
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (descriptor) operation(target, key, descriptor);
  };

/** The request body, parsed with `schema`. */
export const ZodBody = (schema: z.ZodType) =>
  documented(Body(new ZodValidationPipe(schema)), ApiBody({ schema: inputSchema(schema) }));

/** A route param, parsed with `schema`. */
export const ZodParam = (name: string, schema: z.ZodType) =>
  documented(
    Param(name, new ZodValidationPipe(schema)),
    ApiParam({ name, schema: inputSchema(schema) }),
  );

/** A query string value, parsed with `schema`. Values arrive as strings, so coerce numbers. */
export const ZodQuery = (name: string, schema: z.ZodType) =>
  documented(
    Query(name, new ZodValidationPipe(schema)),
    ApiQuery({
      name,
      required: !schema.isOptional(),
      schema: inputSchema(schema),
    }),
  );
