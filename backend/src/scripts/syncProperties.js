const { query } = require('../config/database');

const syncProperties = async () => {
  try {
    console.log('Starting property synchronization...');
    
    // Get all properties from database
    const result = await query(
      'SELECT id, name, is_system_property, created_at FROM ticket_properties ORDER BY created_at'
    );
    
    console.log(`Found ${result.rows.length} properties in database:`);
    result.rows.forEach(prop => {
      console.log(`  - ${prop.name} (ID: ${prop.id}, System: ${prop.is_system_property})`);
    });
    
    // Check for any custom properties that might be incorrectly marked as system
    const customProps = result.rows.filter(p => !p.is_system_property);
    console.log(`\nCustom properties (${customProps.length}):`);
    customProps.forEach(prop => {
      console.log(`  - ${prop.name} (ID: ${prop.id})`);
    });
    
    return result.rows;
  } catch (error) {
    console.error('Error syncing properties:', error);
    throw error;
  }
};

// Run if called directly
if (require.main === module) {
  syncProperties().then(() => {
    console.log('Property sync completed');
    process.exit(0);
  }).catch(err => {
    console.error('Property sync failed:', err);
    process.exit(1);
  });
}

module.exports = { syncProperties };