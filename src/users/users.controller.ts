import { Controller, Get, Body, Patch } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Policies } from '../iam/authorization/decorators/policies.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { EmailDomainPolicy } from '../iam/authorization/policies';
import { ActiveUser } from '../iam/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/interfaces';
import { UsersService } from './users.service';
import { UpdateProfileDto } from '../iam/authentication/dto/update-profile.dto/update-profile.dto';

@Auth(AuthType.Bearer, AuthType.ApiKey)
@Controller('users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  @Policies(new EmailDomainPolicy('example.com'))
  @Get()
  findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        phone: true,
        role: true,
      },
    });
  }
  @Auth(AuthType.Bearer)
  @Get('me')
  getProfile(@ActiveUser() activeUser: ActiveUserData) {
    return this.usersService.getProfile(activeUser.sub);
  }

  @Auth(AuthType.Bearer)
  @Patch('me')
  updateProfile(@ActiveUser() activeUser: ActiveUserData, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(activeUser.sub, dto);
  }
}
