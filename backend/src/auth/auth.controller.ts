import {
  Body,
  Controller,
  Get,
  GoneException,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { VerifyMagicLinkDto } from './dto/verify-magic-link.dto.js';
import { ResendVerificationDto } from './dto/resend-verification.dto.js';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/password-reset.dto.js';
import { UpdateBusinessProfileDto } from './dto/business-profile.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { GoogleOAuthFlowError } from './google-oauth.service.js';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
  };
};

const OAUTH_STATE_COOKIE = 'oauth_state';
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private getCookieOptions() {
    const secureSetting = this.configService.get<string>('COOKIE_SECURE');

    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure:
        secureSetting === 'true' ||
        (secureSetting !== 'false' && process.env.NODE_ENV === 'production'),
      path: '/',
    };
  }

  private getOAuthStateCookieOptions() {
    return {
      ...this.getCookieOptions(),
      maxAge: OAUTH_STATE_MAX_AGE_MS,
    };
  }

  private getClientIp(request: Request): string {
    return request.ip || request.socket?.remoteAddress || 'unknown';
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterDto, @Req() request: Request) {
    return this.authService.register(dto, this.getClientIp(request));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(dto);

    if ('requiresEmailVerification' in result) {
      return result;
    }

    response.cookie(
      'access_token',
      result.accessToken,
      this.getCookieOptions(),
    );

    return {
      user: result.user,
    };
  }

  @Post('verify-email')
  verifyEmailLegacy() {
    throw new GoneException(
      'Verifikasi OTP sudah tidak digunakan. Silakan gunakan tautan verifikasi email.',
    );
  }

  @Post('resend-otp')
  resendOtpLegacy() {
    throw new GoneException(
      'Pengiriman ulang OTP sudah tidak digunakan. Silakan gunakan endpoint resend-verification.',
    );
  }

  @Post('verify-magic-link')
  @HttpCode(HttpStatus.OK)
  async verifyMagicLink(
    @Body() dto: VerifyMagicLinkDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.verifyMagicLink(
      dto.token,
      this.getClientIp(request),
    );

    response.cookie(
      'access_token',
      result.accessToken,
      this.getCookieOptions(),
    );

    return {
      user: result.user,
    };
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  resendVerification(
    @Body() dto: ResendVerificationDto,
    @Req() request: Request,
  ) {
    return this.authService.resendVerification(dto, this.getClientIp(request));
  }

  @Get('google')
  async googleAuth(
    @Query('mode') mode: string | undefined,
    @Res() response: Response,
  ) {
    try {
      const request = await this.authService.startGoogleAuth(mode);

      response.cookie(
        OAUTH_STATE_COOKIE,
        request.state,
        this.getOAuthStateCookieOptions(),
      );
      response.redirect(request.authUrl);
    } catch (error: unknown) {
      const code =
        error instanceof GoogleOAuthFlowError ? error.code : 'oauth_failed';
      response.clearCookie(OAUTH_STATE_COOKIE, this.getCookieOptions());
      response.redirect(
        `${this.authService.getFrontendUrl()}/auth?mode=${
          mode === 'register' ? 'register' : 'login'
        }&error=${encodeURIComponent(code)}`,
      );
    }
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const cookies = request.cookies as Record<string, string> | undefined;
    const cookieState = cookies?.[OAUTH_STATE_COOKIE];

    response.clearCookie(OAUTH_STATE_COOKIE, this.getCookieOptions());

    const result = await this.authService.handleGoogleCallback({
      code,
      state,
      error,
      cookieState,
    });

    if (result.accessToken) {
      response.cookie(
        'access_token',
        result.accessToken,
        this.getCookieOptions(),
      );
    }

    response.redirect(result.redirectUrl);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: ForgotPasswordDto, @Req() request: Request) {
    return this.authService.forgotPassword(
      dto.email,
      this.getClientIp(request),
    );
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto, @Req() request: Request) {
    return this.authService.resetPassword(
      dto.token,
      dto.password,
      this.getClientIp(request),
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('access_token', this.getCookieOptions());

    return {
      success: true,
      message: 'Logout berhasil',
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() request: AuthenticatedRequest) {
    return this.authService.getMe(request.user.userId);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getBusinessProfile(@Req() request: AuthenticatedRequest) {
    return this.authService.getBusinessProfile(request.user.userId);
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  updateBusinessProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateBusinessProfileDto,
  ) {
    return this.authService.updateBusinessProfile(request.user.userId, dto);
  }
}
