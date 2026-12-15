import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, MaxLength } from 'class-validator';

type TransformParams = {
  value: unknown;
};

function trimString({ value }: TransformParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class ResendOtpDto {
  @IsEmail()
  @Transform(trimString)
  @IsNotEmpty()
  @MaxLength(254)
  email: string;
}
