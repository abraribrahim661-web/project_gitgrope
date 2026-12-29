import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'ok',
      service: 'mersal-backend',
      architecture: 'Clean Architecture',
      phase: 'Foundation Phase',
      scope: ['FR-10: Delivery & Addresses', 'FR-12: Admin & Dashboard'],
      timestamp: new Date().toISOString(),
    };
  }
}
