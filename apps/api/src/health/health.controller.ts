import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { HealthService, type HealthStatus } from './health.service';

/**
 * HealthController
 *
 * Provides liveness and readiness endpoints for infrastructure monitoring,
 * load balancers, and Docker/Kubernetes health checks.
 */
@ApiTags('health')
// Also served without a version, at the path container health checks use
@Controller({ path: 'health', version: [VERSION_NEUTRAL, '1'] })
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * Liveness probe — verifies the API process is running.
   */
  @Get()
  @ApiOperation({
    summary: 'Liveness check',
    description: 'Returns 200 if the API process is running.',
  })
  @ApiResponse({ status: 200, description: 'API is alive' })
  check(): HealthStatus {
    return this.healthService.check();
  }

  /**
   * Readiness probe — verifies the API is ready to serve traffic.
   */
  @Get('ready')
  @ApiOperation({
    summary: 'Readiness check',
    description: 'Returns 200 if the API is ready to accept requests.',
  })
  @ApiResponse({ status: 200, description: 'API is ready' })
  async ready() {
    return await this.healthService.ready();
  }
}
