import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { KECAMATAN_IDS } from '../../common/kecamatan-options.js';

type TransformParams = {
  value: unknown;
};

function trimNullableString({ value }: TransformParams): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export class UpdateBusinessProfileDto {
  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @MaxLength(150)
  namaUsaha?: string | null;

  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @MaxLength(300)
  alamatUsaha?: string | null;

  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @MaxLength(100)
  kecamatanUsaha?: string | null;

  @IsOptional()
  @IsBoolean()
  belumMemilikiLokasi?: boolean;

  @IsOptional()
  @IsBoolean()
  memilikiUsahaKuliner?: boolean | null;

  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @IsIn(KECAMATAN_IDS, {
    message: 'Kecamatan lokasi usaha tidak valid',
  })
  kecamatanUsahaId?: string | null;

  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @IsIn(KECAMATAN_IDS, {
    message: 'Kecamatan diminati tidak valid',
  })
  kecamatanDiminatiId?: string | null;

  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @MaxLength(300)
  alamatRumah?: string | null;

  @IsOptional()
  @IsString()
  @Transform(trimNullableString)
  @IsIn(KECAMATAN_IDS, {
    message: 'Kecamatan domisili tidak valid',
  })
  kecamatanDomisiliId?: string | null;
}
