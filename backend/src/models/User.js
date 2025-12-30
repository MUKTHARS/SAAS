const { query } = require('../config/database');

class User {
  static async findById(id) {
    const result = await query(
      'SELECT id, email, first_name, last_name, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByEmail(email) {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  static async create({ email, first_name, last_name, role = 'user', password }) {
    const result = await query(
      `INSERT INTO users (email, first_name, last_name, role, password)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, role, created_at`,
      [email, first_name, last_name, role, password]
    );
    return result.rows[0];
  }

  static async findAll({ page = 1, limit = 20, role, search } = {}) {
    const offset = (page - 1) * limit;
    
    let queryStr = `
      SELECT id, email, first_name, last_name, role, created_at, is_active
      FROM users
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (role) {
      queryStr += ` AND role = $${paramCount}`;
      params.push(role);
      paramCount++;
    }

    if (search) {
      queryStr += ` AND (
        email ILIKE $${paramCount} OR 
        first_name ILIKE $${paramCount} OR 
        last_name ILIKE $${paramCount}
      )`;
      params.push(`%${search}%`);
      paramCount++;
    }

    // Count total
    const countResult = await query(
      queryStr.replace(/SELECT.*FROM/, 'SELECT COUNT(*) FROM'),
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Add pagination
    queryStr += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await query(queryStr, params);

    return {
      users: result.rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / limit)
    };
  }

  static async update(id, updates) {
    const allowedFields = ['first_name', 'last_name', 'role', 'is_active'];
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

    updateValues.push(id);
    updateFields.push('updated_at = CURRENT_TIMESTAMP');

    const result = await query(
      `UPDATE users 
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, email, first_name, last_name, role, created_at, is_active`,
      updateValues
    );

    return result.rows[0];
  }

  static async delete(id) {
    const result = await query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows[0];
  }
}

module.exports = User;