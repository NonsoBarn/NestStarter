import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import {
  CreateUserDto,
  LoginUserDto,
  UserResponseDto,
  AuthResponseDto,
  RefreshTokenDto,
} from '../users/dto/create-user.dto';
import { User } from '../users/entities/user.entity';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  // register user
  async register(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const hashedPassword = await bcrypt.hash(createUserDto.password, 12);

    const user = await this.usersService.create({
      ...createUserDto,
      password: hashedPassword,
    });

    return new UserResponseDto(user);
  }

  // login user
  async login(loginUserDto: LoginUserDto): Promise<{
    access_token: string;
    refresh_token: string;
    user: UserResponseDto;
  }> {
    const user = await this.validateUser(
      loginUserDto.email,
      loginUserDto.password,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate both access token and refresh token
    const tokens = await this.generateTokens(user);

    // Store the refresh token in database
    await this.usersService.updateRefreshToken(user.id, tokens.refresh_token);

    const safeUser = plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });

    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      user: safeUser,
    };
  }

  // logout method
  async logout(userId: number): Promise<{ message: string }> {
    await this.usersService.removeRefreshToken(userId);
    return { message: 'Logged out successfully' };
  }

  //Add refresh token method
  async refreshTokens(
    refreshTokenDto: RefreshTokenDto,
  ): Promise<AuthResponseDto> {
    try {
      // Verify the refresh token is valid
      const payload = this.jwtService.verify(refreshTokenDto.refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-key',
      });

      // Check if user exists and refresh token is valid
      const user = await this.usersService.findById(payload.sub);
      const isValid = await this.usersService.validateRefreshToken(
        payload.sub,
        refreshTokenDto.refreshToken,
      );

      if (!user || !isValid) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new tokens
      const tokens = await this.generateTokens(user);

      // Update refresh token in database (token rotation)
      await this.usersService.updateRefreshToken(user.id, tokens.refresh_token);

      const safeUser = plainToInstance(UserResponseDto, user, {
        excludeExtraneousValues: true,
      });

      return new AuthResponseDto({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      });
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);
    if (user && (await bcrypt.compare(password, user.password))) {
      return user;
    }
    return null;
  }

  async validateUserById(userId: number): Promise<User | null> {
    return this.usersService.findById(userId);
  }

  //Helper ro generate both tokens
  private async generateTokens(user: User): Promise<{
    access_token: string;
    refresh_token: string;
  }> {
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };

    // Access token - short lived (15 minutes)
    const access_token = this.jwtService.sign(payload, {
      expiresIn: '15m',
      secret: process.env.JWT_SECRET || 'secret-key',
    });

    // Refresh token - long lived (7 days) with different secret
    const refresh_token = this.jwtService.sign(payload, {
      expiresIn: '7d',
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-key',
    });

    return { access_token, refresh_token };
  }
}
