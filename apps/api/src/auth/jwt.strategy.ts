import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: 'factorydx-mvp-jwt-secret',
    });
  }

  async validate(payload: { sub: string; loginId: string }) {
    return { userId: payload.sub, loginId: payload.loginId };
  }
}
