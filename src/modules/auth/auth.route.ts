import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validateRequest } from '../../middleware/error.middleware';
import { signupSchema, loginSchema } from './auth.validation';

const router = Router();

router.post('/signup', validateRequest(signupSchema), AuthController.signup);
router.post('/login', validateRequest(loginSchema), AuthController.login);

export const AuthRoutes = router;
