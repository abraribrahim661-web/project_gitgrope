import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { AccountType } from '@prisma/client';
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthTokenPayload, AuthUser } from './auth.types';
import { LoginDto, RegisterDto } from './auth.dto';

const TOKEN_TTL_SECONDS = 60 * 60;
const SCRYPT_KEY_LENGTH = 64;

function scryptAsync(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterDto) {
    const existing = await this.prisma.account.findFirst({
      where: {
        OR: [
          { phone: input.phone },
          ...(input.email ? [{ email: input.email }] : []),
        ],
      },
      select: { id: true },
    });
    if (existing) throw new ConflictException('Phone or email is already registered');

    const account = await this.prisma.account.create({
      data: {
        name: input.name,
        phone: input.phone,
        email: input.email,
        passwordHash: await this.hashPassword(input.password),
        accountType: input.accountType,
        ...(input.accountType === 'CUSTOMER'
          ? { addresses: { create: { addressDetails: input.addressDetails } } }
          : {}),
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        accountType: true,
        addresses: { select: { id: true, addressDetails: true } },
      },
    });
    return {
      user: account,
      accessToken: this.createToken({ id: account.id, role: account.accountType }),
    };
  }

  async login(input: LoginDto) {
    const account = await this.prisma.account.findFirst({
      where: {
        OR: [{ phone: input.identifier }, { email: input.identifier }],
      },
      include: { addresses: { select: { id: true, addressDetails: true } } },
    });
    if (!account || !(await this.verifyPassword(input.password, account.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      user: {
        id: account.id,
        name: account.name,
        phone: account.phone,
        email: account.email,
        accountType: account.accountType,
        addresses: account.addresses,
      },
      accessToken: this.createToken({ id: account.id, role: account.accountType }),
    };
  }

  verifyToken(token: string): AuthUser {
    const secret = this.getTokenSecret();
    const parts = token.split('.');
    if (parts.length !== 3) throw new UnauthorizedException('Invalid token');
    const [headerPart, payloadPart, signature] = parts;

    let header: { alg?: string; typ?: string };
    let payload: AuthTokenPayload;
    try {
      header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'));
      payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      throw new UnauthorizedException('Invalid token');
    }

    const expected = createHmac('sha256', secret)
      .update(`${headerPart}.${payloadPart}`)
      .digest();
    let provided: Buffer;
    try {
      provided = Buffer.from(signature, 'base64url');
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      throw new UnauthorizedException('Invalid token');
    }
    if (
      !Number.isSafeInteger(payload.id) ||
      payload.id < 1 ||
      !Object.values(AccountType).includes(payload.role) ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new UnauthorizedException('Expired or invalid token');
    }
    return { id: payload.id, role: payload.role };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await scryptAsync(password, salt, SCRYPT_KEY_LENGTH);
    return `scrypt$16384$8$1$${salt.toString('base64url')}$${key.toString('base64url')}`;
  }

  private async verifyPassword(password: string, stored: string): Promise<boolean> {
    const parts = stored.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [, n, r, p, saltPart, keyPart] = parts;
    if (n !== '16384' || r !== '8' || p !== '1') return false;
    const salt = Buffer.from(saltPart, 'base64url');
    const expected = Buffer.from(keyPart, 'base64url');
    if (salt.length !== 16 || expected.length !== SCRYPT_KEY_LENGTH) return false;
    const actual = await scryptAsync(password, salt, expected.length);
    return timingSafeEqual(actual, expected);
  }

  private createToken(user: AuthUser): string {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
      'base64url',
    );
    const payload = Buffer.from(
      JSON.stringify({ ...user, iat: now, exp: now + TOKEN_TTL_SECONDS }),
    ).toString('base64url');
    const unsigned = `${header}.${payload}`;
    const signature = createHmac('sha256', this.getTokenSecret())
      .update(unsigned)
      .digest('base64url');
    return `${unsigned}.${signature}`;
  }

  private getTokenSecret(): string {
    const secret = process.env.AUTH_TOKEN_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
      throw new InternalServerErrorException(
        'AUTH_TOKEN_SECRET must be configured with at least 32 bytes',
      );
    }
    return secret;
  }
}
