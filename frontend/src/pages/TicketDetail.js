import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Chip,
  Button,
  TextField,
  Divider,
  Card,
  CardContent,
  Avatar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  PriorityHigh as PriorityIcon,
  Label as LabelIcon,
} from '@mui/icons-material';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { ticketApi,userApi  } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const TicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();
useEffect(() => {
  if (isAdmin()) {
    fetchUsers();
  }
}, [isAdmin]);

const fetchUsers = async () => {
  try {
    const response = await userApi.getAll();
    setUsers(response.data.users);
  } catch (error) {
    console.error('Failed to load users');
  }
};
  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    try {
      setLoading(true);
      const response = await ticketApi.getById(id);
      setTicket(response.data.ticket);
      setConversations(response.data.ticket.conversations || []);
      
      // Reset form with ticket data
      reset({
        subject: response.data.ticket.subject,
        description: response.data.ticket.description,
        status: response.data.ticket.status,
        priority: response.data.ticket.priority,
        category: response.data.ticket.category || '',
        assigned_to: response.data.ticket.assigned_to || '',
        due_date: response.data.ticket.due_date || '',
      });
    } catch (error) {
      toast.error('Failed to load ticket');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    reset({
      subject: ticket.subject,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.category || '',
      assigned_to: ticket.assigned_to || '',
      due_date: ticket.due_date || '',
    });
  };

  const handleSave = async (data) => {
    try {
      await ticketApi.update(id, data);
      setEditing(false);
      toast.success('Ticket updated successfully');
      fetchTicket();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update ticket');
    }
  };

const handleAddComment = async () => {
  if (!comment.trim()) {
    toast.error('Please enter a comment');
    return;
  }

  try {
    setAddingComment(true);
    
    // Use the new conversation endpoint
    const response = await ticketApi.addConversation(id, {
      message: comment.trim()
    });
    
    // Add the new conversation to the list
    setConversations(prev => [...prev, response.data.conversation]);
    
    setComment('');
    toast.success('Comment added successfully');
    
  } catch (error) {
    console.error('Failed to add comment:', error);
    toast.error(error.response?.data?.message || 'Failed to add comment');
  } finally {
    setAddingComment(false);
  }
};

  const getStatusColor = (status) => {
    switch (status) {
      case 'open': return 'primary';
      case 'pending': return 'warning';
      case 'resolved': return 'success';
      case 'closed': return 'default';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'error';
      case 'urgent': return 'error';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Paper sx={{ p: 3, mt: 2, textAlign: 'center' }}>
          <CircularProgress />
          <Typography mt={2}>Loading ticket...</Typography>
        </Paper>
      </Container>
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <Container maxWidth="lg">
      <Box mb={3}>
        <Button
          startIcon={<BackIcon />}
          component={Link}
          to="/tickets"
          sx={{ mb: 2 }}
        >
          Back to Tickets
        </Button>
        
        <Paper sx={{ p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Box>
              <Typography variant="h4" gutterBottom>
                {ticket.ticket_number}
              </Typography>
              {!editing ? (
                <Typography variant="h5">
                  {ticket.subject}
                </Typography>
              ) : (
                <Controller
                  name="subject"
                  control={control}
                  rules={{ required: 'Subject is required' }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      size="small"
                      error={!!errors.subject}
                      helperText={errors.subject?.message}
                    />
                  )}
                />
              )}
            </Box>
            
            <Box display="flex" gap={2}>
              {!editing ? (
                <Button
                  startIcon={<EditIcon />}
                  variant="outlined"
                  onClick={handleEdit}
                >
                  Edit
                </Button>
              ) : (
                <>
                  <Button
                    startIcon={<SaveIcon />}
                    variant="contained"
                    onClick={handleSubmit(handleSave)}
                  >
                    Save
                  </Button>
                  <Button
                    startIcon={<CancelIcon />}
                    variant="outlined"
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </Box>
          </Box>

          <Grid container spacing={3}>
            {/* Left Column - Ticket Details */}
            <Grid item xs={12} md={8}>
              <Card sx={{ mb: 3 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Description
                  </Typography>
                  {!editing ? (
                    <Typography color="textSecondary">
                      {ticket.description}
                    </Typography>
                  ) : (
                    <Controller
                      name="description"
                      control={control}
                      rules={{ required: 'Description is required' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          multiline
                          rows={4}
                          fullWidth
                          error={!!errors.description}
                          helperText={errors.description?.message}
                        />
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Custom Properties */}
              {ticket.properties && ticket.properties.length > 0 && (
                <Card sx={{ mb: 3 }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Additional Properties
                    </Typography>
                    <Grid container spacing={2}>
                      {ticket.properties.map((prop) => (
                        <Grid item xs={12} sm={6} key={prop.id}>
                          <Typography variant="body2" color="textSecondary">
                            {prop.label}
                          </Typography>
                          <Typography variant="body1">
                            {prop.value || 'Not set'}
                          </Typography>
                        </Grid>
                      ))}
                    </Grid>
                  </CardContent>
                </Card>
              )}

              {/* Conversations */}
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Conversation
                  </Typography>
                  
                  {/* Add Comment */}
                  <Box mb={3}>
                    <TextField
                      multiline
                      rows={3}
                      fullWidth
                      placeholder="Add a comment..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      disabled={addingComment}
                    />
                    <Box display="flex" justifyContent="flex-end" mt={1}>
                      <Button
                        variant="contained"
                        onClick={handleAddComment}
                        disabled={addingComment || !comment.trim()}
                      >
                        {addingComment ? 'Adding...' : 'Add Comment'}
                      </Button>
                    </Box>
                  </Box>

                  {/* Conversation Thread */}
                  <Divider sx={{ my: 2 }} />
                  
                  {conversations.length > 0 ? (
                    conversations.map((conv) => (
                      <Box key={conv.id} mb={2}>
                        <Box display="flex" alignItems="center" mb={1}>
                          <Avatar sx={{ width: 32, height: 32, mr: 1 }}>
                            {conv.first_name?.[0]}{conv.last_name?.[0]}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="medium">
                              {conv.first_name} {conv.last_name}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {new Date(conv.created_at).toLocaleString()}
                            </Typography>
                          </Box>
                        </Box>
                        <Typography variant="body1" sx={{ pl: 5 }}>
                          {conv.message}
                        </Typography>
                        <Divider sx={{ mt: 2 }} />
                      </Box>
                    ))
                  ) : (
                    <Typography color="textSecondary" align="center" py={2}>
                      No conversations yet
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Right Column - Ticket Info */}
            <Grid item xs={12} md={4}>
              <Card sx={{ mb: 3 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Ticket Information
                  </Typography>
                  
                  <Box mb={2}>
                    <Typography variant="body2" color="textSecondary" display="flex" alignItems="center" gap={1}>
                      <PriorityIcon fontSize="small" />
                      Status
                    </Typography>
                    {!editing ? (
                      <Chip
                        label={ticket.status}
                        color={getStatusColor(ticket.status)}
                        size="small"
                      />
                    ) : (
                      <Controller
                        name="status"
                        control={control}
                        render={({ field }) => (
                          <FormControl fullWidth size="small">
                            <Select {...field}>
                              <MenuItem value="open">Open</MenuItem>
                              <MenuItem value="pending">Pending</MenuItem>
                              <MenuItem value="resolved">Resolved</MenuItem>
                              <MenuItem value="closed">Closed</MenuItem>
                            </Select>
                          </FormControl>
                        )}
                      />
                    )}
                  </Box>

                  <Box mb={2}>
                    <Typography variant="body2" color="textSecondary" display="flex" alignItems="center" gap={1}>
                      <LabelIcon fontSize="small" />
                      Priority
                    </Typography>
                    {!editing ? (
                      <Chip
                        label={ticket.priority}
                        color={getPriorityColor(ticket.priority)}
                        size="small"
                      />
                    ) : (
                      <Controller
                        name="priority"
                        control={control}
                        render={({ field }) => (
                          <FormControl fullWidth size="small">
                            <Select {...field}>
                              <MenuItem value="low">Low</MenuItem>
                              <MenuItem value="medium">Medium</MenuItem>
                              <MenuItem value="high">High</MenuItem>
                              <MenuItem value="urgent">Urgent</MenuItem>
                            </Select>
                          </FormControl>
                        )}
                      />
                    )}
                  </Box>

                  <Box mb={2}>
                    <Typography variant="body2" color="textSecondary">
                      Category
                    </Typography>
                    {!editing ? (
                      <Typography variant="body1">
                        {ticket.category || 'Not specified'}
                      </Typography>
                    ) : (
                      <Controller
                        name="category"
                        control={control}
                        render={({ field }) => (
                          <TextField {...field} fullWidth size="small" />
                        )}
                      />
                    )}
                  </Box>

                  <Box mb={2}>
                    <Typography variant="body2" color="textSecondary" display="flex" alignItems="center" gap={1}>
                      <ScheduleIcon fontSize="small" />
                      Due Date
                    </Typography>
                    {!editing ? (
                      <Typography variant="body1">
                        {ticket.due_date ? new Date(ticket.due_date).toLocaleDateString() : 'Not set'}
                      </Typography>
                    ) : (
                      <Controller
                        name="due_date"
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            type="date"
                            fullWidth
                            size="small"
                            InputLabelProps={{ shrink: true }}
                          />
                        )}
                      />
                    )}
                  </Box>

                  {isAdmin() && (
  <Box mb={2}>
    <Typography variant="body2" color="textSecondary">
      Assigned To
    </Typography>
    {!editing ? (
      <Typography variant="body1">
        {ticket.assignee_email || 'Unassigned'}
      </Typography>
    ) : (
     <Controller
  name="assigned_to"
  control={control}
  render={({ field }) => (
    <FormControl fullWidth size="small">
      <InputLabel>Assigned To</InputLabel>
      <Select
        {...field}
        label="Assigned To"
        onChange={(e) => {
          // Convert empty string to null for backend
          const value = e.target.value === '' ? null : e.target.value;
          field.onChange(value);
        }}
      >
        <MenuItem value={null}>Unassigned</MenuItem>
        {/* Add user options here */}
      </Select>
    </FormControl>
  )}
/>
    )}
  </Box>
)}

                  <Divider sx={{ my: 2 }} />

                  <Box mb={2}>
                    <Typography variant="body2" color="textSecondary" display="flex" alignItems="center" gap={1}>
                      <PersonIcon fontSize="small" />
                      Created By
                    </Typography>
                    <Typography variant="body1">
                      {ticket.creator_email}
                    </Typography>
                  </Box>

                  <Box mb={2}>
                    <Typography variant="body2" color="textSecondary">
                      Created For
                    </Typography>
                    <Typography variant="body1">
                      {ticket.customer_email}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant="body2" color="textSecondary">
                      Created Date
                    </Typography>
                    <Typography variant="body1">
                      {new Date(ticket.created_at).toLocaleString()}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Paper>
      </Box>
    </Container>
  );
};

export default TicketDetail;