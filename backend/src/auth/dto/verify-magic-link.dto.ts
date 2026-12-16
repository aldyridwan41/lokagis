import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

type TransformParams = {
  value: unknown;
};

function trimString({ value }: TransformParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class VerifyMagicLinkDto {
  @IsString()
  @Transform(trimString)
  @IsNotEmpty()
  @MaxLength(512)
  token: string;
}
