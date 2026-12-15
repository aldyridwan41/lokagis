import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

type TransformParams = {
  value: unknown;
};

function trimString({ value }: TransformParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateBusinessProfileDto {
  @IsOptional()
  @IsString()
  @Transform(trimString)
  @MaxLength(150)
  namaUsaha?: string;

  @IsOptional()
  @IsString()
  @Transform(trimString)
  @MaxLength(300)
  alamatUsaha?: string;

  @IsOptional()
  @IsString()
  @Transform(trimString)
  @MaxLength(100)
  kecamatanUsaha?: string;

  @IsBoolean()
  belumMemilikiLokasi: boolean;
}
