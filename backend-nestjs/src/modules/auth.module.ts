import { Body, Controller, Injectable, Module, Post } from '@nestjs/common';

export type AuthProvider = 'email' | 'apple' | 'google';
export type AccountRole =
  | 'influencer'
  | 'talent_manager'
  | 'company_owner'
  | 'company_campaign'
  | 'company_finance';

@Injectable()
export class AuthService {
  registerOrLogin(input: {
    provider: AuthProvider;
    email: string;
    fullName: string;
    role: AccountRole;
    locale: 'ar' | 'en';
  }) {
    if (!input.email.includes('@')) {
      throw new Error('Invalid email address');
    }
    return {
      userId: `usr_${Date.now()}`,
      provider: input.provider,
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      role: input.role,
      locale: input.locale,
      createdAtUtc: new Date().toISOString(),
    };
  }
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('session')
  createSession(
    @Body()
    body: {
      provider: AuthProvider;
      email: string;
      fullName: string;
      role: AccountRole;
      locale: 'ar' | 'en';
    },
  ) {
    return this.authService.registerOrLogin(body);
  }
}

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
