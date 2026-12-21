import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class GoogleTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(8192)
  token: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'tfaCode must contain exactly 6 digits',
  })
  tfaCode?: string;
}
