import { Router } from 'express';
import { RoleName } from '@prisma/client';
import { listPropertiesAndUnits, listTechnicians } from '../controllers/property.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { resolveTenant } from '../middleware/tenant.middleware.js';
import { requireRoles } from '../middleware/rbac.middleware.js';

const router = Router();

router.use(authenticate, resolveTenant);

router.get('/', listPropertiesAndUnits);
router.get('/technicians', requireRoles([RoleName.ORGANISATION_ADMIN]), listTechnicians);

export default router;
