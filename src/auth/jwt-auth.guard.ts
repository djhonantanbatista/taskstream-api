import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from '../users/users.service';
import { IS_PUBLIC_KEY } from './decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const authDisabled =
      this.configService.get<string>('AUTH_DISABLED') === 'true';

    if (authDisabled) {
      const request = context.switchToHttp().getRequest<{ user?: unknown }>();
      const demoEmail = this.configService.get<string>(
        'DEMO_EMAIL',
        'demo@taskstream.dev',
      );
      const demoUser = await this.usersService.findByEmail(demoEmail);
      if (!demoUser) {
        throw new UnauthorizedException(
          'AUTH_DISABLED=true but demo user is missing. Set SEED_DEMO=true.',
        );
      }
      request.user = demoUser;
      return true;
    }

    const result = await super.canActivate(context);
    return result as boolean;
  }

  handleRequest<TUser>(err: Error | null, user: TUser): TUser {
    if (err || !user) {
      throw err || new UnauthorizedException('Missing or invalid Bearer token');
    }
    return user;
  }
}
