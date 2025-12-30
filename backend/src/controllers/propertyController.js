const { query } = require('../config/database');

const createProperty = async (req, res) => {
  try {
    const { name, label, type, data_type = 'string', options, required = false, display_order = 0 } = req.body;
    const created_by = req.user.id;

    // Validate property type
    const validTypes = ['text', 'textarea', 'number', 'date', 'select', 'checkbox', 'radio'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid property type'
      });
    }

    // Validate data type
    const validDataTypes = ['string', 'number', 'boolean', 'date'];
    if (!validDataTypes.includes(data_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid data type'
      });
    }

    // Check if property name already exists
    const existingResult = await query(
      'SELECT id FROM ticket_properties WHERE name = $1 AND is_system_property = false',
      [name]
    );

    if (existingResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Property name already exists'
      });
    }

    const result = await query(
      `INSERT INTO ticket_properties 
       (name, label, type, data_type, options, required, display_order, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, label, type, data_type, JSON.stringify(options), required, display_order, created_by]
    );

    res.status(201).json({
      success: true,
      property: result.rows[0]
    });

  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create property'
    });
  }
};

const getProperties = async (req, res) => {
  try {
    const { include_system = false } = req.query;

    let queryStr = 'SELECT * FROM ticket_properties WHERE 1=1';
    const params = [];

    if (!include_system) {
      queryStr += ' AND is_system_property = false';
    }

    queryStr += ' ORDER BY display_order, created_at';

    const result = await query(queryStr, params);

    res.json({
      success: true,
      properties: result.rows
    });

  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch properties'
    });
  }
};

const updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Check if property exists and is not system property
    const existingResult = await query(
      'SELECT * FROM ticket_properties WHERE id = $1 AND is_system_property = false',
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or cannot be modified'
      });
    }

    // Build update query
    const updateFields = [];
    const updateValues = [];
    let paramCount = 1;

    const allowedFields = ['label', 'type', 'data_type', 'options', 'required', 'display_order'];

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
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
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

    res.json({
      success: true,
      property: result.rows[0]
    });

  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update property'
    });
  }
};

const deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if property exists and is not system property
    const existingResult = await query(
      'SELECT * FROM ticket_properties WHERE id = $1 AND is_system_property = false',
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Property not found or cannot be deleted'
      });
    }

    // Check if property is used in any tickets
    const usageResult = await query(
      'SELECT COUNT(*) FROM ticket_property_values WHERE property_id = $1',
      [id]
    );

    const usageCount = parseInt(usageResult.rows[0].count);
    if (usageCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete property that is in use'
      });
    }

    await query('DELETE FROM ticket_properties WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Property deleted successfully'
    });

  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete property'
    });
  }
};

module.exports = {
  createProperty,
  getProperties,
  updateProperty,
  deleteProperty
};