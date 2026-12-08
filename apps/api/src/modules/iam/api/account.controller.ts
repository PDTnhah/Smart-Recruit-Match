import { Body, Controller, Get, Header, HttpCode, Patch, Post, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type AuthSession, type MyProfile, ROLES } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { RateLimit } from '../../../common/rate-limit/index.js';
import { AccountService } from '../application/account.service.js';
import { type CookieResponse, setRefreshCookie } from './cookies.js';
import { AuthSessionDto, ChangePasswordRequestDto, MyProfileDto, UpdateMyProfileRequestDto } from './dto.js';

/** The signed-in user's own account (US-1.12, CONTEXT D74). Every role. */
@ApiTags('account')
@Roles(...ROLES)
@Controller('me')
export class AccountController {
  constructor(private readonly accounts: AccountService) {}

  @Get('profile')
  @ZodResponse({ type: MyProfileDto })
  profile(@CurrentUser() user: AuthUser): Promise<MyProfile> {
    return this.accounts.profile(user);
  }

  @Patch('profile')
  @ZodResponse({ type: MyProfileDto })
  updateProfile(@CurrentUser() user: AuthUser, @Body() body: UpdateMyProfileRequestDto): Promise<MyProfile> {
    return this.accounts.updateProfile(user, body);
  }

  /** AC-2: every other session ends; this client gets a fresh one (new cookie). */
  @Post('password')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RateLimit('me.password', 5)
  @ZodResponse({ status: 200, type: AuthSessionDto })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() body: ChangePasswordRequestDto,
    @Res({ passthrough: true }) response: CookieResponse,
  ): Promise<AuthSession> {
    const issued = await this.accounts.changePassword(user, body);
    setRefreshCookie(response, issued.refreshToken, issued.refreshTtlSeconds);
    return issued.session;
  }
}
