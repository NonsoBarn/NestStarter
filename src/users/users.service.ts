import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserRole } from './entities/user.entity';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  // create user
  async create(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.findByEmail(createUserDto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const user = this.usersRepository.create(createUserDto);
    const savedUser = await this.usersRepository.save(user);

    return plainToInstance(User, savedUser);
  }

  // find user by email
  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  // find user by id
  async findById(id: number): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  // all users
  async findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  // Update user Role
  async updateUserRole(id: number, role: UserRole): Promise<User | null> {
    await this.usersRepository.update(id, { role });
    return this.findById(id);
  }

  // Soft Delete User
  async softDeleteUser(id: number): Promise<void> {
    const user = await this.findById(id);

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    user.isDeleted = true;
    user.deletedAt = new Date();
    await this.usersRepository.save(user);
  }

  // Refresh token in database
  async updateRefreshToken(
    userId: number,
    refreshToken: string,
  ): Promise<void> {
    // Hash the refresh token before storing it (similar to passwords)
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 12);
    await this.usersRepository.update(userId, {
      refreshToken: hashedRefreshToken,
    });
  }

  // Remove refresh token (for logout)
  async removeRefreshToken(userId: number): Promise<void> {
    await this.usersRepository.update(userId, {
      refreshToken: undefined,
    });
  }

  //validate refresh token
  async validateRefreshToken(
    userId: number,
    refreshToken: string,
  ): Promise<boolean> {
    const user = await this.findById(userId);
    if (!user || !user.refreshToken) {
      return false;
    }

    // Verify the provided refresh token matches the stored hashed one
    return bcrypt.compare(refreshToken, user.refreshToken);
  }

  //  Complete delete
  async deleteUser(id: number): Promise<{ message: string }> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.usersRepository.delete(id);
    return { message: 'User permanently deleted successfully' };
  }
}
