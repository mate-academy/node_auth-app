import { Body, Controller, Get, Patch, Query } from '@nestjs/common';

import { Role } from '../../generated/prisma/enums';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { Roles } from '../iam/authentication/decorators/roles.decorator';
import { UpdateProfileDto } from '../iam/authentication/dto/update-profile.dto/update-profile.dto';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { ActiveUser } from '../iam/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/interfaces';
import { ListUsersDto } from './dto/list-users.dto';
import { UsersService } from './users.service';

@Auth(AuthType.Bearer, AuthType.ApiKey)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(Role.Admin)
  @Get()
  findAll(@Query() query: ListUsersDto) {
    return this.usersService.findAll(query);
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
