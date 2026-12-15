import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { MarketPotentialController } from "./market-potential.controller.js";
import { MarketPotentialService } from "./market-potential.service.js";
import { AhpWeightedOverlayService } from "./ahp-weighted-overlay.service.js";
import { WilayahDataService } from "./wilayah-data.service.js";
import { AnthropicAIService } from "./anthropic-ai.service.js";

@Module({
  imports: [PrismaModule],
  controllers: [MarketPotentialController],
  providers: [
    MarketPotentialService,
    AhpWeightedOverlayService,
    WilayahDataService,
    AnthropicAIService,
  ],
  exports: [MarketPotentialService],
})
export class MarketPotentialModule {}
