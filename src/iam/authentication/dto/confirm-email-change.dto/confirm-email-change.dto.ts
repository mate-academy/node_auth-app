import { IsString, Matches } from 'class-validator';

export class ConfirmEmailChangeDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'Invalid email change token',
  })
  token: string;
}
