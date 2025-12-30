const generateTicketNumber = () => {
  const prefix = 'TICKET';
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}-${random}`;
};

const validatePropertyValue = (property, value) => {
  if (property.required && (value === undefined || value === null || value === '')) {
    return { valid: false, message: `${property.label} is required` };
  }

  if (value === undefined || value === null || value === '') {
    return { valid: true };
  }

  console.log('Validating property:', {
    id: property.id,
    name: property.name,
    label: property.label,
    data_type: property.data_type,
    type: property.type, // Added type to debug
    value: value,
    isBoolean: property.data_type === 'boolean'
  });

  switch (property.data_type) {
    case 'number':
      if (isNaN(value)) {
        return { valid: false, message: `${property.label} must be a number` };
      }
      break;
    
    case 'boolean':
      // For textarea/select/radio fields with boolean data_type, we need to handle string values
      if (property.type === 'textarea' || property.type === 'select' || property.type === 'radio') {
        // These field types can't properly handle boolean values
        // Just accept any value and we'll handle conversion in controller
        return { valid: true };
      }
      
      // For checkbox fields, validate as boolean
      if (property.type === 'checkbox') {
        if (typeof value !== 'boolean' && value !== 'true' && value !== 'false' && value !== 1 && value !== 0) {
          return { valid: false, message: `${property.label} must be true or false` };
        }
      }
      break;
    
    case 'date':
      if (isNaN(Date.parse(value))) {
        return { valid: false, message: `${property.label} must be a valid date` };
      }
      break;
  }

  return { valid: true };
};

module.exports = { generateTicketNumber, validatePropertyValue };