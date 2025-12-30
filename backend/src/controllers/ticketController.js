const { query } = require('../config/database');
const { generateTicketNumber, validatePropertyValue } = require('../utils/helpers');

const createTicket = async (req, res) => {
  try {
    const { subject, description, created_for, priority = 'medium', category, due_date, properties = [] } = req.body;
    const created_by = req.user.id;

    // Start transaction
    await query('BEGIN');

    // Generate ticket number
    const ticketNumber = generateTicketNumber();

    // Create ticket
    const ticketResult = await query(
      `INSERT INTO tickets 
       (ticket_number, subject, description, created_by, created_for, priority, category, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [ticketNumber, subject, description, created_by, created_for, priority, category, due_date]
    );

    const ticket = ticketResult.rows[0];

for (const property of properties) {
  if (!property) continue;
  
  const { property_id, value } = property;
  
  // Also check if property_id exists
  if (!property_id) continue;
  
  // Get property definition
  const propertyResult = await query(
    'SELECT * FROM ticket_properties WHERE id = $1',
    [property_id]
  );

  if (propertyResult.rows.length > 0) {
    const propertyDef = propertyResult.rows[0];
    
    // ADD LOGGING HERE
    console.log('Validating property:', {
      id: propertyDef.id,
      name: propertyDef.name,
      label: propertyDef.label,
      data_type: propertyDef.data_type,
      value: value,
      isBoolean: propertyDef.data_type === 'boolean'
    });
    
    // Validate property value
    const validation = validatePropertyValue(propertyDef, value);
    if (!validation.valid) {
      console.log('Validation failed:', validation.message);
      await query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: validation.message
      });
    }
    // END OF ADDED LOGGING

    // Insert property value
    await query(
      `INSERT INTO ticket_property_values (ticket_id, property_id, value)
       VALUES ($1, $2, $3)`,
      [ticket.id, property_id, value]
    );
  }
}

    await query('COMMIT');

    // Get complete ticket with properties
    const completeTicket = await getTicketWithProperties(ticket.id);

    res.status(201).json({
      success: true,
      ticket: completeTicket
    });

  } catch (error) {
    await query('ROLLBACK');
    console.error('Create ticket error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create ticket'
    });
  }
};

const getTickets = async (req, res) => {
  try {
    const { status, priority, assigned_to, created_for, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const userRole = req.user.role;
    const userId = req.user.id;

    // Build base conditions and params
    const conditions = [];
    const params = [];
    let paramCount = 1;

    // Filter based on user role
    if (userRole === 'user') {
      conditions.push(`(t.created_for = $${paramCount} OR t.created_by = $${paramCount})`);
      params.push(userId);
      paramCount++;
    }

    if (status) {
      conditions.push(`t.status = $${paramCount}`);
      params.push(status);
      paramCount++;
    }

    if (priority) {
      conditions.push(`t.priority = $${paramCount}`);
      params.push(priority);
      paramCount++;
    }

    if (assigned_to) {
      conditions.push(`t.assigned_to = $${paramCount}`);
      params.push(assigned_to);
      paramCount++;
    }

    if (created_for) {
      conditions.push(`t.created_for = $${paramCount}`);
      params.push(created_for);
      paramCount++;
    }

    // Build WHERE clause
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count query
    const countQuery = `
      SELECT COUNT(*) as count 
      FROM tickets t
      ${whereClause}
    `;
    
    const countResult = await query(countQuery, params);
    const total = parseInt(countResult.rows[0]?.count || 0);

    // Main query - FIXED: Parameter numbers for pagination
    // We need to continue the parameter numbering from where we left off
    const mainQuery = `
      SELECT t.*, 
        creator.email as creator_email,
        creator.first_name as creator_first_name,
        creator.last_name as creator_last_name,
        assignee.email as assignee_email,
        assignee.first_name as assignee_first_name,
        assignee.last_name as assignee_last_name,
        customer.email as customer_email,
        customer.first_name as customer_first_name,
        customer.last_name as customer_last_name
      FROM tickets t
      LEFT JOIN users creator ON t.created_by = creator.id
      LEFT JOIN users assignee ON t.assigned_to = assignee.id
      LEFT JOIN users customer ON t.created_for = customer.id
      ${whereClause}
      ORDER BY t.created_at DESC 
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    // Add pagination params
    const mainParams = [...params, limit, offset];
    const result = await query(mainQuery, mainParams);

    // Get properties for each ticket
    const ticketsWithProperties = await Promise.all(
      result.rows.map(async (ticket) => {
        return await getTicketWithProperties(ticket.id);
      })
    );

    res.json({
      success: true,
      tickets: ticketsWithProperties,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tickets',
      error: error.message
    });
  }
};


const addConversation = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, is_internal_note = false } = req.body;
    const user_id = req.user.id;

    // Check if ticket exists
    const ticketResult = await query(
      'SELECT * FROM tickets WHERE id = $1',
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    const ticket = ticketResult.rows[0];

    // Check authorization
    if (req.user.role === 'user' && 
        ticket.created_for !== req.user.id && 
        ticket.created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access'
      });
    }

    // Add conversation
    const result = await query(
      `INSERT INTO ticket_conversations (ticket_id, user_id, message, is_internal_note)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, user_id, message, is_internal_note]
    );

    // Get conversation with user details
    const conversationResult = await query(
      `SELECT tc.*, u.email, u.first_name, u.last_name
       FROM ticket_conversations tc
       LEFT JOIN users u ON tc.user_id = u.id
       WHERE tc.id = $1`,
      [result.rows[0].id]
    );

    res.status(201).json({
      success: true,
      conversation: conversationResult.rows[0]
    });

  } catch (error) {
    console.error('Add conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add conversation'
    });
  }
};

const getTicketById = async (req, res) => {
  try {
    const { id } = req.params;

    const ticket = await getTicketWithProperties(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    // Check authorization
    if (req.user.role === 'user' && 
        ticket.created_for !== req.user.id && 
        ticket.created_by !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access'
      });
    }

    res.json({
      success: true,
      ticket
    });

  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch ticket'
    });
  }
};

const updateTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Get existing ticket
    const existingResult = await query(
      'SELECT * FROM tickets WHERE id = $1',
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    const existingTicket = existingResult.rows[0];

    // Check authorization
    if (userRole === 'user' && existingTicket.created_by !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access'
      });
    }

    // Build update query
    const updateFields = [];
    const updateValues = [];
    let paramCount = 1;

    const allowedFields = ['subject', 'description', 'status', 'priority', 
                          'category', 'assigned_to', 'due_date', 'resolved_at'];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        // FIX: Handle empty string for assigned_to - convert to null
        if (field === 'assigned_to') {
          if (updates[field] === '' || updates[field] === null) {
            updateFields.push(`${field} = NULL`);
          } else {
            updateFields.push(`${field} = $${paramCount}`);
            updateValues.push(updates[field]);
            paramCount++;
          }
        } else if (field === 'due_date') {
          // Handle empty due_date
          if (updates[field] === '' || updates[field] === null) {
            updateFields.push(`${field} = NULL`);
          } else {
            updateFields.push(`${field} = $${paramCount}`);
            updateValues.push(updates[field]);
            paramCount++;
          }
        } else {
          updateFields.push(`${field} = $${paramCount}`);
          updateValues.push(updates[field]);
          paramCount++;
        }
      }
    }

    if (updates.status === 'resolved' && !updates.resolved_at) {
      updateFields.push('resolved_at = $' + paramCount);
      updateValues.push(new Date());
      paramCount++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    updateValues.push(id);
    updateFields.push('updated_at = CURRENT_TIMESTAMP');

    const updateResult = await query(
      `UPDATE tickets 
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      updateValues
    );

    // Update custom properties if provided
    if (updates.properties) {
      await query('DELETE FROM ticket_property_values WHERE ticket_id = $1', [id]);

      for (const property of updates.properties) {
        const { property_id, value } = property;
        
        const propertyResult = await query(
          'SELECT * FROM ticket_properties WHERE id = $1',
          [property_id]
        );

        if (propertyResult.rows.length > 0) {
          const propertyDef = propertyResult.rows[0];
          
          const validation = validatePropertyValue(propertyDef, value);
          if (!validation.valid) {
            return res.status(400).json({
              success: false,
              message: validation.message
            });
          }

          await query(
            `INSERT INTO ticket_property_values (ticket_id, property_id, value)
             VALUES ($1, $2, $3)`,
            [id, property_id, value]
          );
        }
      }
    }

    const updatedTicket = await getTicketWithProperties(id);

    res.json({
      success: true,
      ticket: updatedTicket
    });

  } catch (error) {
    console.error('Update ticket error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update ticket',
      error: error.message
    });
  }
};

const deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM tickets WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }

    res.json({
      success: true,
      message: 'Ticket deleted successfully'
    });

  } catch (error) {
    console.error('Delete ticket error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete ticket'
    });
  }
};

// Helper function to get ticket with properties
async function getTicketWithProperties(ticketId) {
  const ticketResult = await query(
    `SELECT t.*, 
      creator.email as creator_email,
      creator.first_name as creator_first_name,
      creator.last_name as creator_last_name,
      assignee.email as assignee_email,
      assignee.first_name as assignee_first_name,
      assignee.last_name as assignee_last_name,
      customer.email as customer_email,
      customer.first_name as customer_first_name,
      customer.last_name as customer_last_name
     FROM tickets t
     LEFT JOIN users creator ON t.created_by = creator.id
     LEFT JOIN users assignee ON t.assigned_to = assignee.id
     LEFT JOIN users customer ON t.created_for = customer.id
     WHERE t.id = $1`,
    [ticketId]
  );

  if (ticketResult.rows.length === 0) {
    return null;
  }

  const ticket = ticketResult.rows[0];

  // Get custom properties
  const propertiesResult = await query(
    `SELECT pv.*, p.name, p.label, p.type, p.data_type, p.options
     FROM ticket_property_values pv
     JOIN ticket_properties p ON pv.property_id = p.id
     WHERE pv.ticket_id = $1`,
    [ticketId]
  );

  ticket.properties = propertiesResult.rows;

  // Get conversations
  const conversationsResult = await query(
    `SELECT tc.*, u.email, u.first_name, u.last_name
     FROM ticket_conversations tc
     LEFT JOIN users u ON tc.user_id = u.id
     WHERE tc.ticket_id = $1
     ORDER BY tc.created_at ASC`,
    [ticketId]
  );

  ticket.conversations = conversationsResult.rows;

  return ticket;
}

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  addConversation
};