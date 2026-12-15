import { Response } from 'express';
import { AuthenticatedRequest } from '../types/auth.js';
import { PropertyService } from '../services/property.service.js';

export const listPropertiesAndUnits = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const properties = await PropertyService.listPropertiesAndUnits(req.tenant!.organisationId);
    res.status(200).json({ success: true, data: properties });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: err instanceof Error ? err.message : 'Failed to list properties' },
    });
  }
};

export const listTechnicians = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const technicians = await PropertyService.listTechnicians(req.tenant!.organisationId);
    res.status(200).json({ success: true, data: technicians });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: err instanceof Error ? err.message : 'Failed to list technicians' },
    });
  }
};
