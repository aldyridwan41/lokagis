import { Body, Controller, Get, Post } from "@nestjs/common";
import { MarketPotentialService } from "./market-potential.service.js";
import { WilayahDataService } from "./wilayah-data.service.js";
import { AnalisisPotensiPasarDto, JelaskanAIDto } from "./dto/analisis.dto.js";

@Controller("market-potential")
export class MarketPotentialController {
  constructor(
    private readonly marketPotentialService: MarketPotentialService,
    private readonly wilayahData: WilayahDataService,
  ) {}

  @Get("overview")
  async getOverview() {
    return this.marketPotentialService.getOverview();
  }

  @Post("analisis")
  async analisis(@Body() dto: AnalisisPotensiPasarDto) {
    const idOrName = dto.kecamatanId || dto.kecamatan || "Panakkukang";
    return this.marketPotentialService.analisisPotensiPasar(idOrName);
  }

  @Post("jelaskan-ai")
  async jelaskanAI(@Body() dto: JelaskanAIDto) {
    return this.marketPotentialService.jelaskanDenganAI(dto);
  }

  @Get("kecamatan")
  async kecamatan() {
    return this.wilayahData.daftarKecamatan();
  }
}
