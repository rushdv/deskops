import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { config } from '../config/index.js';
import { UserSessionPayload, LoginResponse } from '../types/auth.js';

export class AuthService {
  static async login(email: string, password: string): Promise<LoginResponse> {
    const user = await prisma.user.findFirst({
      where: { email, isActive: true },
      include: {
        role: true,
        organisation: true,
      },
    });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid email or password');
    }

    const payload: UserSessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name,
      organisationId: user.organisationId,
      organisationName: user.organisation.name,
    };

    const accessToken = jwt.sign(payload, config.jwtAccessSecret, {
      expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'],
    });

    const refreshToken = jwt.sign(payload, config.jwtRefreshSecret, {
      expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'],
    });

    return {
      accessToken,
      refreshToken,
      user: payload,
    };
  }

  static verifyAccessToken(token: string): UserSessionPayload {
    try {
      return jwt.verify(token, config.jwtAccessSecret) as UserSessionPayload;
    } catch {
      throw new Error('Invalid or expired access token');
    }
  }

  static async refreshTokens(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const decoded = jwt.verify(refreshToken, config.jwtRefreshSecret) as UserSessionPayload;

      // Verify user is still active
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: { role: true },
      });

      if (!user || !user.isActive) {
        throw new Error('User inactive or not found');
      }

      const newPayload: UserSessionPayload = {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
        organisationId: user.organisationId,
      };

      const newAccessToken = jwt.sign(newPayload, config.jwtAccessSecret, {
        expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'],
      });

      const newRefreshToken = jwt.sign(newPayload, config.jwtRefreshSecret, {
        expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'],
      });

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch {
      throw new Error('Invalid or expired refresh token');
    }
  }

  /**
   * Returns the authenticated user's profile, role, and tenant organisation metadata.
   */
  static async getCurrentUser(userId: string, organisationId: string) {
    return prisma.user.findFirst({
      where: {
        id: userId,
        organisationId,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        organisationId: true,
        role: { select: { name: true } },
        organisation: {
          select: {
            name: true,
            slug: true,
            reopenWindowHours: true,
          },
        },
        residentProfile: {
          select: {
            unitId: true,
            unit: {
              select: {
                unitNumber: true,
                property: { select: { name: true, code: true } },
              },
            },
          },
        },
        technicianProfile: {
          select: {
            phone: true,
            maxActiveTickets: true,
            skills: { select: { skill: true } },
            coverages: { select: { propertyId: true } },
          },
        },
      },
    });
  }
}
