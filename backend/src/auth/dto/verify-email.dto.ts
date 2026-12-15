import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

type TransformParams = {
  value: unknown;
};

function trimString({ value }: TransformParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class VerifyEmailDto {
  @IsEmail()
  @Transform(trimString)
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'Kode verifikasi harus 6 digit angka' })
  otp: string;
}
