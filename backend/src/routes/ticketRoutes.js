const express = require('express');
const router = express.Router();
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  addConversation
} = require('../controllers/ticketController');
const { authenticate, authorize } = require('../middlewares/auth');

router.post('/:id/conversations', authenticate, addConversation);
router.get('/', authenticate, getTickets);
router.get('/:id', authenticate, getTicketById);
router.put('/:id', authenticate, updateTicket);
router.delete('/:id', authenticate, authorize('admin'), deleteTicket);

module.exports = router;