import { Router } from 'express';
import ApiMaterialController from '../controllers/ApiMaterialController.js';
import ApiSubmissionController from '../controllers/ApiSubmissionController.js';
import { apiAuthenticated, apiRole } from '../middlewares/apiAuthMiddleware.js';
import { uploadPdf, uploadSubmissionFile } from '../middlewares/upload.js';
import { csrfMultipartProtection } from '../middlewares/csrfMiddleware.js';

const router = Router();

router.get('/api/materials', apiAuthenticated, ApiMaterialController.list.bind(ApiMaterialController));
router.get('/api/materials/:id', apiAuthenticated, ApiMaterialController.detail.bind(ApiMaterialController));
router.get('/api/materials/:id/download', apiAuthenticated, ApiMaterialController.download.bind(ApiMaterialController));
router.post('/api/materials', apiAuthenticated, apiRole('TEACHER'), uploadPdf, csrfMultipartProtection, ApiMaterialController.store.bind(ApiMaterialController));
router.post('/api/materials/:id/reindex', apiAuthenticated, apiRole('TEACHER'), ApiMaterialController.reindex.bind(ApiMaterialController));

router.get('/api/submissions', apiAuthenticated, ApiSubmissionController.list.bind(ApiSubmissionController));
router.get('/api/submissions/:id', apiAuthenticated, ApiSubmissionController.detail.bind(ApiSubmissionController));
router.post('/api/submissions', apiAuthenticated, apiRole('STUDENT'), uploadSubmissionFile, csrfMultipartProtection, ApiSubmissionController.store.bind(ApiSubmissionController));
router.get('/api/submissions/:id/download', apiAuthenticated, ApiSubmissionController.download.bind(ApiSubmissionController));
router.patch('/api/submissions/:id/review', apiAuthenticated, apiRole('TEACHER'), ApiSubmissionController.review.bind(ApiSubmissionController));

export default router;
