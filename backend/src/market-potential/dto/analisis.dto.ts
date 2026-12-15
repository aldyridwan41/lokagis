import { IsString, IsOptional, IsArray, IsObject } from "class-validator";

export class AnalisisPotensiPasarDto {
  @IsOptional()
  @IsString()
  kecamatanId?: string;

  @IsOptional()
  @IsString()
  kecamatan?: string;

  @IsOptional()
  @IsArray()
  indicators?: string[];
}

export class JelaskanAIDto {
  @IsOptional()
  @IsString()
  kecamatan?: string;

  @IsOptional()
  @IsString()
  pertanyaan?: string;

  @IsOptional()
  @IsArray()
  indicators?: string[];

  @IsOptional()
  @IsObject()
  ringkasanData?: {
    kepadatanPenduduk: number;
    jumlahUmkmKompetitor: number;
    poi: number;
    aksesibilitas?: number;
  };

  @IsOptional()
  @IsObject()
  result?: {
    potentialClass: string;
    score: number;
    rank?: number;
    insight: string;
  };
}
