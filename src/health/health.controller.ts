import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness / readiness probe' })
  check() {
    return this.health.check([() => this.db.pingCheck('database')]);
  }

  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Simple liveness probe (no DB)' })
  live() {
    return {
      status: 'ok',
      service: 'taskstream-api',
      timestamp: new Date().toISOString(),
    };
  }
}
