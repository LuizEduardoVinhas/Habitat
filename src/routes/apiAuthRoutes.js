import { Router } from 'express';
import ApiAuthController from '../controllers/ApiAuthController.js';

const router = Router();

router.get('/api/auth/csrf', ApiAuthController.csrf.bind(ApiAuthController));
router.post('/api/auth/register', ApiAuthController.register.bind(ApiAuthController));
router.post('/api/auth/login', ApiAuthController.login.bind(ApiAuthController));
router.delete('/api/auth/logout', ApiAuthController.logout.bind(ApiAuthController));
router.get('/api/auth/me', ApiAuthController.me.bind(ApiAuthController));

export default router;
