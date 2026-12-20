import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class SignUpDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @Transform(({ value }) => value.trim().toLowerCase())
  @IsEmail()
  @MaxLength(320)
  email?: string;

  @IsOptional()
  @Transform(({ value }) => value.trim())
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(128)
  password: string;
}
