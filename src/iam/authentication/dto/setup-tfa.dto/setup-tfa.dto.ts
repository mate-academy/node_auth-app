import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class SetupTfaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  currentPassword: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'tfaCode must contain exactly 6 digits',
  })
  tfaCode?: string;
}
