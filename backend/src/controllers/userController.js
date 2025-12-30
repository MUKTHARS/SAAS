const { query } = require('../config/database');

const getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let queryStr = `
      SELECT id, email, first_name, last_name, role, created_at, is_active
      FROM users
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 1;

    if (role) {
      queryStr += ` AND role = $${paramCount}`;
      queryParams.push(role);
      paramCount++;
    }

    if (search) {
      queryStr += ` AND (
        email ILIKE $${paramCount} OR 
        first_name ILIKE $${paramCount} OR 
        last_name ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search}%`);
      paramCount++;
    }

    // Count total
    const countResult = await query(
      queryStr.replace(/SELECT.*FROM/, 'SELECT COUNT(*) FROM'),
      queryParams
    );
    const total = parseInt(countResult.rows[0].count);

    // Add pagination
    queryStr += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    queryParams.push(limit, offset);

    const result = await query(queryStr, queryParams);

    res.json({
      success: true,
      users: result.rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
};

const createUser = async (req, res) => {
  try {
    const { email, first_name, last_name, role = 'user', password = 'password' } = req.body;

    // Check if user already exists
    const existingResult = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // In production, hash the password
    // const hashedPassword = await bcrypt.hash(password, 10);
    const hashedPassword = password; // Temporary for development

    const result = await query(
      `INSERT INTO users (email, first_name, last_name, role, password)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, role, created_at`,
      [email, first_name, last_name, role, hashedPassword]
    );

    res.status(201).json({
      success: true,
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
};

module.exports = { getUsers, createUser };