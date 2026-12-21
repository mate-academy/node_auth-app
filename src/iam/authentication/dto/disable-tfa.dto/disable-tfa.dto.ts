import { IsString, Matches } from 'class-validator';
import { SetupTfaDto } from '../setup-tfa.dto/setup-tfa.dto';

export class DisableTfaDto extends SetupTfaDto {
  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'code must contain exactly 6 digits',
  })
  code: string;
}
