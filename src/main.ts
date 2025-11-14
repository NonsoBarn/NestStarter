import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { TransformInterceptor } from './common/interceptors/TransformInterceptor.interceptor';

import helmet from 'helmet';
import compression from 'compression';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security middleware
  app.use(helmet());
  app.use(compression());

  // Validation
  app.useGlobalPipes(new ValidationPipe());

  // CORS
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://localhost:8080', // Other dev servers
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    credentials: true,
  });

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.useGlobalInterceptors(new TransformInterceptor('DD/MM/YYYY HH:mm:ss'));
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
