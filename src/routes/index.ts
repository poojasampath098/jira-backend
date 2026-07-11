import { Router } from 'express';
import { getHealth, getLiveness } from '../controllers/health.controller';
import {
  getTickets,
  getTicketById,
  updateTicket,
} from '../controllers/ticket.controller';
import {
  handleSlackEvents,
  handleSlackCommands,
  handleSlackActions,
} from '../controllers/slack.controller';
import { apiLimiter, authLimiter } from '../middleware/rateLimiter';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/health', getHealth);
router.get('/health/live', getLiveness);

router.post('/slack/events', handleSlackEvents);
router.post('/slack/commands', handleSlackCommands);
router.post('/slack/actions', handleSlackActions);

router.get('/tickets', authenticate, getTickets);
router.get('/tickets/:id', authenticate, getTicketById);
router.patch('/tickets/:id', authenticate, apiLimiter, updateTicket);

export default router;
