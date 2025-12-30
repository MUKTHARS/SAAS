-- Create database
CREATE DATABASE ticket_system;

-- Connect to database
\c ticket_system;

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'user', -- 'admin', 'user'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Ticket property definitions (custom properties)
CREATE TABLE ticket_properties (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    label VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'text', 'textarea', 'number', 'date', 'select', 'checkbox', 'radio'
    data_type VARCHAR(50) DEFAULT 'string', -- 'string', 'number', 'boolean', 'date'
    options JSONB, -- For select, radio, checkbox options
    required BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    is_system_property BOOLEAN DEFAULT false,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tickets table
CREATE TABLE tickets (
    id SERIAL PRIMARY KEY,
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    subject VARCHAR(500) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'pending', 'resolved', 'closed'
    priority VARCHAR(50) DEFAULT 'medium', -- 'low', 'medium', 'high', 'urgent'
    category VARCHAR(100),
    assigned_to INTEGER REFERENCES users(id),
    created_by INTEGER REFERENCES users(id) NOT NULL,
    created_for INTEGER REFERENCES users(id) NOT NULL, -- The user for whom ticket is created
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    due_date TIMESTAMP
);

-- Ticket property values (custom properties values)
CREATE TABLE ticket_property_values (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
    property_id INTEGER REFERENCES ticket_properties(id) ON DELETE CASCADE,
    value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ticket_id, property_id)
);

-- Ticket conversations/comments
CREATE TABLE ticket_conversations (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id),
    message TEXT NOT NULL,
    is_internal_note BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ticket attachments
CREATE TABLE ticket_attachments (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,
    conversation_id INTEGER REFERENCES ticket_conversations(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(100),
    file_size INTEGER,
    uploaded_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default system properties
INSERT INTO ticket_properties (name, label, type, data_type, required, display_order, is_system_property) VALUES
    ('subject', 'Subject', 'text', 'string', true, 1, true),
    ('description', 'Description', 'textarea', 'string', true, 2, true),
    ('priority', 'Priority', 'select', 'string', true, 3, true),
    ('category', 'Category', 'text', 'string', false, 4, true),
    ('due_date', 'Due Date', 'date', 'date', false, 5, true);

-- Insert default admin user
INSERT INTO users (email, password, first_name, last_name, role) VALUES
    ('admin@example.com', '$2b$10$YourHashedPasswordHere', 'Admin', 'User', 'admin'),
    ('user@example.com', '$2b$10$YourHashedPasswordHere', 'Regular', 'User', 'user');