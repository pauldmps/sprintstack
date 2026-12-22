import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupOpenApi(app: INestApplication, authUrl?: string) {
  const cookie = `${authUrl?.startsWith('https:') ? '__Secure-' : ''}better-auth.session_token`;
  const config = new DocumentBuilder()
    .setTitle('Sprintstack API')
    .setDescription(
      'Project planning and collaboration. Sign in through Better Auth at /api/auth before using protected endpoints.',
    )
    .setVersion('1.0.0')
    .setOpenAPIVersion('3.1.0')
    .addCookieAuth(cookie)
    .addSecurityRequirements('cookie')
    .build();

  SwaggerModule.setup(
    'docs',
    app,
    () => {
      const document = SwaggerModule.createDocument(app, config, {
        operationIdFactory: (controller, method) =>
          `${controller.replace(/Controller$/, '')}_${method}`,
      });
      for (const route of ['/', '/health', '/robots.txt']) {
        const operation = document.paths[route]?.get;
        if (operation) operation.security = [];
      }
      return document;
    },
    { jsonDocumentUrl: '/docs/openapi.json', raw: ['json'] },
  );
}
