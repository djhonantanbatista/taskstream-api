import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.use(helmet());

  const corsOrigin = configService.get<string>('CORS_ORIGIN', '*');
  app.enableCors({
    origin:
      corsOrigin === '*' ? true : corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  const config = new DocumentBuilder()
    .setTitle('TaskStream API')
    .setDescription(
      'Collaborative task API with real-time SSE, project workspaces, JWT auth, Redis/memory cache, and automatic audit logging. Built for forever-free cloud tiers.',
    )
    .setVersion('2.0')
    .addBearerAuth()
    .addTag('health', 'Liveness and readiness')
    .addTag('auth', 'Registration and JWT login')
    .addTag('projects', 'User-owned project workspaces')
    .addTag('tasks', 'Task CRUD, filters, and real-time events')
    .addTag('audit-logs', 'Automatic mutation history')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
  console.log(`TaskStream API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api`);
}
void bootstrap();
