import { IsString, Matches } from 'class-validator';

export class ConfirmTfaDto {
  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'code must contain exactly 6 digits',
  })
  code: string;
}
