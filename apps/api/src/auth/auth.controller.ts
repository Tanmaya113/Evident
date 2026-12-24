import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiResponse as Envelope } from '@evident/shared';

import { CurrentUser, RequestUser } from '../user/current-user.decorator';
import { UserService } from '../user/user.service';

import { AuthService } from './auth.service';
import { AuthResponseDto, LoginDto, RegisterDto } from './dtos';
import { JwtAuthGuard } from './jwt-auth.guard';

/** Slows down password guessing and bulk sign-ups (per IP). */
const AUTH_LIMIT = { default: { limit: 10, ttl: 60_000 } };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  @Post('register')
  @Throttle(AUTH_LIMIT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new account' })
  @ApiResponse({
    status: 201,
    description: 'Account created',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  async register(@Body() dto: RegisterDto): Promise<Envelope<AuthResponseDto>> {
    return { success: true, data: await this.authService.register(dto) };
  }

  @Post('login')
  @Throttle(AUTH_LIMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiResponse({
    status: 200,
    description: 'Authenticated',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginDto): Promise<Envelope<AuthResponseDto>> {
    return { success: true, data: await this.authService.login(dto) };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the authenticated user profile' })
  async me(@CurrentUser() user: RequestUser) {
    // Picked by hand: the user row also holds the password hash
    const { id, email, displayName } = await this.userService.getMe(user.id);
    return { success: true, data: { id, email, displayName } };
  }
}
