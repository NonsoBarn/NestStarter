import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UsersService } from '../users/users.service';

import * as bcrypt from 'bcryptjs';
import { UserRole } from 'src/users/entities/user.entity';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);

  const testUsers = [
    {
      email: 'admin@example.com',
      password: await bcrypt.hash('admin123', 12),
      firstName: 'Super',
      lastName: 'Admin',
      role: UserRole.SUPERADMIN,
    },
    {
      email: 'manager@example.com',
      password: await bcrypt.hash('manager123', 12),
      firstName: 'Project',
      lastName: 'Manager',
      role: UserRole.ADMIN,
    },
    {
      email: 'user@example.com',
      password: await bcrypt.hash('user123', 12),
      firstName: 'Regular',
      lastName: 'User',
      role: UserRole.USER,
    },
  ];

  for (const userData of testUsers) {
    try {
      const existingUser = await usersService.findByEmail(userData.email);
      if (!existingUser) {
        await usersService.create(userData);
        console.log(`Created user: ${userData.email}`);
      } else {
        console.log(`User ${userData.email} already exists`);
      }
    } catch (error) {
      console.error(`Error creating user ${userData.email}:`, error.message);
    }
  }

  console.log('Seeding completed!');
  await app.close();
}

bootstrap();
