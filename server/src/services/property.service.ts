import { RoleName } from '@prisma/client';
import prisma from '../lib/prisma.js';

export class PropertyService {
  /**
   * Lists properties and their units scoped strictly to the tenant organisation.
   */
  static async listPropertiesAndUnits(organisationId: string) {
    return prisma.property.findMany({
      where: { organisationId },
      include: {
        units: {
          select: { id: true, unitNumber: true, floor: true },
        },
      },
    });
  }

  /**
   * Lists active technicians and their trade skills/property coverages scoped to the tenant.
   */
  static async listTechnicians(organisationId: string) {
    return prisma.user.findMany({
      where: {
        organisationId,
        isActive: true,
        role: { name: RoleName.TECHNICIAN },
      },
      select: {
        id: true,
        name: true,
        email: true,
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
