const { query } = require('../config/database');
const { generateTicketNumber } = require('../utils/helpers');

class Ticket {
  static async create({
    subject,
    description,
    created_by,
    created_for,
    priority = 'medium',
    category,
    due_date,
    assigned_to = null
  }) {
    const ticketNumber = generateTicketNumber();
    
    const result = await query(
      `INSERT INTO tickets 
       (ticket_number, subject, description, created_by, created_for, 
        priority, category, due_date, assigned_to)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [ticketNumber, subject, description, created_by, created_for, 
       priority, category, due_date, assigned_to]
    );
    
    return result.rows[0];
  }

  static async findById(id) {
    const result = await query(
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
      [id]
    );
    
    return result.rows[0];
  }

  static async findAll({
    status,
    priority,
    assigned_to,
    created_for,
    created_by,
    page = 1,
    limit = 20
  } = {}) {
    const offset = (page - 1) * limit;
    
    let queryStr = `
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
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;

    if (status) {
      queryStr += ` AND t.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (priority) {
      queryStr += ` AND t.priority = $${paramCount}`;
      params.push(priority);
      paramCount++;
    }

    if (assigned_to) {
      queryStr += ` AND t.assigned_to = $${paramCount}`;
      params.push(assigned_to);
      paramCount++;
    }

    if (created_for) {
      queryStr += ` AND t.created_for = $${paramCount}`;
      params.push(created_for);
      paramCount++;
    }

    if (created_by) {
      queryStr += ` AND t.created_by = $${paramCount}`;
      params.push(created_by);
      paramCount++;
    }

    // Count total
    const countResult = await query(
      queryStr.replace(/SELECT.*FROM/, 'SELECT COUNT(*) FROM'),
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Add pagination
    queryStr += ` ORDER BY t.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await query(queryStr, params);

    return {
      tickets: result.rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / limit)
    };
  }

  static async update(id, updates) {
    const allowedFields = [
      'subject', 'description', 'status', 'priority', 
      'category', 'assigned_to', 'due_date', 'resolved_at'
    ];
    
    const updateFields = [];
    const updateValues = [];
    let paramCount = 1;

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateFields.push(`${field} = $${paramCount}`);
        updateValues.push(updates[field]);
        paramCount++;
      }
    }

    if (updateFields.length === 0) {
      return null;
    }

    // If status is being set to resolved and resolved_at isn't provided
    if (updates.status === 'resolved' && !updates.resolved_at) {
      updateFields.push('resolved_at = $' + paramCount);
      updateValues.push(new Date());
      paramCount++;
    }

    updateValues.push(id);
    updateFields.push('updated_at = CURRENT_TIMESTAMP');

    const result = await query(
      `UPDATE tickets 
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      updateValues
    );

    return result.rows[0];
  }

  static async delete(id) {
    const result = await query(
      'DELETE FROM tickets WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows[0];
  }

  static async addPropertyValue(ticketId, propertyId, value) {
    const result = await query(
      `INSERT INTO ticket_property_values (ticket_id, property_id, value)
       VALUES ($1, $2, $3)
       ON CONFLICT (ticket_id, property_id) 
       DO UPDATE SET value = $3, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [ticketId, propertyId, value]
    );
    
    return result.rows[0];
  }

  static async getPropertyValues(ticketId) {
    const result = await query(
      `SELECT pv.*, p.name, p.label, p.type, p.data_type, p.options
       FROM ticket_property_values pv
       JOIN ticket_properties p ON pv.property_id = p.id
       WHERE pv.ticket_id = $1`,
      [ticketId]
    );
    
    return result.rows;
  }

  static async deletePropertyValues(ticketId) {
    await query(
      'DELETE FROM ticket_property_values WHERE ticket_id = $1',
      [ticketId]
    );
  }

  static async addConversation({ ticketId, userId, message, isInternalNote = false }) {
    const result = await query(
      `INSERT INTO ticket_conversations (ticket_id, user_id, message, is_internal_note)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [ticketId, userId, message, isInternalNote]
    );
    
    return result.rows[0];
  }

  static async getConversations(ticketId) {
    const result = await query(
      `SELECT tc.*, u.email, u.first_name, u.last_name
       FROM ticket_conversations tc
       LEFT JOIN users u ON tc.user_id = u.id
       WHERE tc.ticket_id = $1
       ORDER BY tc.created_at ASC`,
      [ticketId]
    );
    
    return result.rows;
  }
}

module.exports = Ticket;