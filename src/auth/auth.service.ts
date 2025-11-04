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
import { eq } from 'drizzle-orm';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from './interfaces';
import { UserEntity } from '@/users/entities/user.entity';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    try {
      const user = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.email, email),
        columns: { id: true, email: true, password: true },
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

      return {
        access_token: await this.getJwtToken(payload, 3600),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error('Error finding user', error);
      throw new InternalServerErrorException('Error during login');
    }
  }

  private async getJwtToken(payload: JwtPayload, expiresIn: number) {
    return await this.jwtService.signAsync(payload, { expiresIn });
  }

  async checkAuthStatus(user: UserEntity) {
    const { password, ...rest } = user;

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };

    return {
      ...rest,
      access_token: await this.getJwtToken(payload, 3600),
    };
  }
}
