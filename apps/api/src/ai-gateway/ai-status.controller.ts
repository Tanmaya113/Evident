import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiStatusDto, ApiResponse } from '@evident/shared';

import { AiGatewayService } from './ai-gateway.service';

@ApiTags('ai')
@Controller({ path: 'ai', version: '1' })
export class AiStatusController {
  constructor(private readonly aiGateway: AiGatewayService) {}

  @Get('status')
  @ApiOperation({
    summary: 'Which AI provider is active, and whether results are demo data',
  })
  getStatus(): ApiResponse<AiStatusDto> {
    return {
      success: true,
      data: {
        provider: this.aiGateway.getActiveProviderName(),
        demo: this.aiGateway.isDemo(),
      },
    };
  }
}
