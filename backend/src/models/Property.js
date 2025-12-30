const { query } = require('../config/database');

class Property {
  static async create({
    name,
    label,
    type,
    data_type = 'string',
    options = [],
    required = false,
    display_order = 0,
    created_by
  }) {
    const result = await query(
      `INSERT INTO ticket_properties 
       (name, label, type, data_type, options, required, display_order, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, label, type, data_type, JSON.stringify(options), required, display_order, created_by]
    );
    
    return result.rows[0];
  }

  static async findById(id) {
    const result = await query(
      'SELECT * FROM ticket_properties WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByName(name) {
    const result = await query(
      'SELECT * FROM ticket_properties WHERE name = $1',
      [name]
    );
    return result.rows[0];
  }

  static async findAll({ includeSystem = false } = {}) {
    let queryStr = 'SELECT * FROM ticket_properties WHERE 1=1';
    const params = [];

    if (!includeSystem) {
      queryStr += ' AND is_system_property = false';
    }

    queryStr += ' ORDER BY display_order, created_at';

    const result = await query(queryStr, params);
    return result.rows;
  }

  static async update(id, updates) {
    const allowedFields = ['label', 'type', 'data_type', 'options', 'required', 'display_order'];
    const updateFields = [];
    const updateValues = [];
    let paramCount = 1;

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        if (field === 'options') {
          updateFields.push(`${field} = $${paramCount}`);
          updateValues.push(JSON.stringify(updates[field]));
        } else {
          updateFields.push(`${field} = $${paramCount}`);
          updateValues.push(updates[field]);
        }
        paramCount++;
      }
    }

    if (updateFields.length === 0) {
      return null;
    }

    updateValues.push(id);
    updateFields.push('updated_at = CURRENT_TIMESTAMP');

    const result = await query(
      `UPDATE ticket_properties 
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      updateValues
    );

    return result.rows[0];
  }

  static async delete(id) {
    const result = await query(
      'DELETE FROM ticket_properties WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows[0];
  }

  static async checkUsage(id) {
    const result = await query(
      'SELECT COUNT(*) FROM ticket_property_values WHERE property_id = $1',
      [id]
    );
    return parseInt(result.rows[0].count);
  }
}

module.exports = Property;