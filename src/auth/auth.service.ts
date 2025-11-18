import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import bcrypt from 'bcryptjs';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { and, eq } from 'drizzle-orm';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './interfaces';
import { ConfigService } from '@nestjs/config';

interface TokenPair {
  access_token: string;
  refresh_token: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) { }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    try {
      const user = await this.drizzle.query.users.findFirst({
        where: and(eq(sc.users.email, email), eq(sc.users.isActive, true)),
      });

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const payload: JwtPayload = {
        sub: user.id,
        email: email,
      };

      const { password: _, ...sanitizedUser } = user;
      const { access_token, refresh_token } = await this.getJwtToken(payload);

      return {
        user: sanitizedUser,
        access_token,
        refresh_token,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error('Error finding user', error);
      throw new InternalServerErrorException('Error during login');
    }
  }

  private async getJwtToken(payload: JwtPayload): Promise<TokenPair> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        expiresIn: '7d',
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      }),
    ]);
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const { sub } = await this.verifyRefreshToken(refreshToken);

      const user = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.id, sub),
      });

      if (!user) throw new UnauthorizedException('User not found');

      if (!user.isActive || user.isDeleted)
        throw new UnauthorizedException('User is inactive');

      const payload: JwtPayload = {
        sub: user.id,
        email: user.email,
      };

      const { password: _, ...sanitizedUser } = user;
      const { access_token, refresh_token } = await this.getJwtToken(payload);

      return {
        user: sanitizedUser,
        access_token,
        refresh_token,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error('Error refreshing token', error);
      throw new InternalServerErrorException('Error during token refresh');
    }
  }

  async verifyRefreshToken(token: string): Promise<JwtPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      return payload;
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }
}
