import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { UserList, UserSummary } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { userActor } from '../../audit/index.js';
import { AdminUsersService } from '../application/admin-users.service.js';
import {
  CreateUserRequestDto,
  ListUsersQueryDto,
  UpdateUserStatusRequestDto,
  UserListDto,
  UserSummaryDto,
} from './dto.js';

/** Account administration (US-1.3 AC-7, US-1.15). Personas: only ADMIN manages accounts. */
@ApiTags('admin')
@Roles('ADMIN')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly adminUsers: AdminUsersService) {}

  @Post()
  @ZodResponse({ status: 201, type: UserSummaryDto })
  create(@Body() body: CreateUserRequestDto): Promise<UserSummary> {
    return this.adminUsers.create(body);
  }

  @Get()
  @ZodResponse({ type: UserListDto })
  list(@Query() query: ListUsersQueryDto): Promise<UserList> {
    return this.adminUsers.list(query);
  }

  /** US-1.15: locks (ending every session) or unlocks an account; 409 on oneself or the last ADMIN. */
  @Patch(':id/status')
  @ZodResponse({ type: UserSummaryDto })
  setStatus(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: UpdateUserStatusRequestDto,
  ): Promise<UserSummary> {
    return this.adminUsers.setStatus(userActor(user), id, body);
  }
}
