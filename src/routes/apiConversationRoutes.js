import { Router } from 'express';
import ApiConversationController, { requireConversationParticipant } from '../controllers/ApiConversationController.js';
import { apiAuthenticated } from '../middlewares/apiAuthMiddleware.js';
import { csrfMultipartProtection } from '../middlewares/csrfMiddleware.js';
import { uploadConversationAttachment } from '../middlewares/upload.js';

const router = Router();

router.get('/api/conversations', apiAuthenticated, ApiConversationController.list.bind(ApiConversationController));
router.post('/api/conversations', apiAuthenticated, ApiConversationController.open.bind(ApiConversationController));
router.get(
  '/api/conversations/:conversationId/messages',
  apiAuthenticated,
  requireConversationParticipant,
  ApiConversationController.messages.bind(ApiConversationController),
);
router.post(
  '/api/conversations/:conversationId/messages',
  apiAuthenticated,
  requireConversationParticipant,
  uploadConversationAttachment,
  csrfMultipartProtection,
  ApiConversationController.sendMessage.bind(ApiConversationController),
);
router.get(
  '/api/conversations/:conversationId/attachments/:attachmentId/download',
  apiAuthenticated,
  requireConversationParticipant,
  ApiConversationController.downloadAttachment.bind(ApiConversationController),
);

export default router;
