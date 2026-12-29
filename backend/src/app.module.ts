import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '@infrastructure/database/prisma.module';
import { HealthController } from '@presentation/controllers/health.controller';
import { IdentityModule } from './identity.module';
import { DeliveryAddressModule } from './delivery-address.module';
import { AdminModule } from './admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.example'],
    }),
    PrismaModule,
    IdentityModule,
    DeliveryAddressModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
