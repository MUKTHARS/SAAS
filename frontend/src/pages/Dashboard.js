import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Button
} from '@mui/material';
import {
  Assignment as TicketIcon,
  CheckCircle as ResolvedIcon,
  PendingActions as PendingIcon,
  Error as UrgentIcon,
  AccessTime as RecentIcon
} from '@mui/icons-material';
import { ticketApi  } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalTickets: 0,
    openTickets: 0,
    resolvedTickets: 0,
    urgentTickets: 0
  });
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

const fetchDashboardData = async () => {
  try {
    setLoading(true);
    
    // Fetch all tickets for stats - FIXED: Use proper API structure
    const [allRes, openRes, resolvedRes, urgentRes, recentRes] = await Promise.all([
      ticketApi.getAll({ limit: 1 }),
      ticketApi.getAll({ status: 'open', limit: 1 }),
      ticketApi.getAll({ status: 'resolved', limit: 1 }),
      ticketApi.getAll({ priority: 'urgent', limit: 1 }),
      ticketApi.getAll({ limit: 5 })
    ]);

    setStats({
      totalTickets: allRes.data.pagination?.total || 0,
      openTickets: openRes.data.pagination?.total || 0,
      resolvedTickets: resolvedRes.data.pagination?.total || 0,
      urgentTickets: urgentRes.data.pagination?.total || 0
    });

    setRecentTickets(recentRes.data.tickets?.slice(0, 5) || []);
  } catch (error) {
    console.error('Failed to fetch dashboard data:', error);
  } finally {
    setLoading(false);
  }
};

  // const fetchDashboardData = async () => {
  //   try {
  //     setLoading(true);
      
  //     // Fetch all tickets for stats
  //     const [allTickets, openTickets, resolvedTickets, urgentTickets, recentTicketsRes] = await Promise.all([
  //       ticketApi.getAll({ limit: 1 }),
  //       ticketApi.getAll({ status: 'open', limit: 1 }),
  //       ticketApi.getAll({ status: 'resolved', limit: 1 }),
  //       ticketApi.getAll({ priority: 'urgent', limit: 1 }),
  //       ticketApi.getAll({ limit: 5 })
  //     ]);

  //     setStats({
  //       totalTickets: allTickets.data.pagination.total || 0,
  //       openTickets: openTickets.data.pagination.total || 0,
  //       resolvedTickets: resolvedTickets.data.pagination.total || 0,
  //       urgentTickets: urgentTickets.data.pagination.total || 0
  //     });

  //     setRecentTickets(recentTicketsRes.data.tickets.slice(0, 5));
  //   } catch (error) {
  //     console.error('Failed to fetch dashboard data:', error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const StatCard = ({ title, value, icon, color }) => (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4">
              {loading ? '...' : value}
            </Typography>
          </Box>
          <Box
            sx={{
              backgroundColor: `${color}20`,
              borderRadius: '50%',
              padding: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {React.cloneElement(icon, { 
              style: { color: color, fontSize: 30 } 
            })}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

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

  return (
    <Container maxWidth="lg">
      <Box mb={4}>
        <Typography variant="h4" gutterBottom>
          Welcome back, {user?.firstName}!
        </Typography>
        <Typography color="textSecondary">
          Here's what's happening with your tickets today.
        </Typography>
      </Box>

      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Tickets"
            value={stats.totalTickets}
            icon={<TicketIcon />}
            color="#3498db"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Open Tickets"
            value={stats.openTickets}
            icon={<PendingIcon />}
            color="#e74c3c"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Resolved"
            value={stats.resolvedTickets}
            icon={<ResolvedIcon />}
            color="#2ecc71"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Urgent"
            value={stats.urgentTickets}
            icon={<UrgentIcon />}
            color="#f39c12"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h6">
                Recent Tickets
              </Typography>
              <Button
                component={Link}
                to="/tickets"
                variant="outlined"
                size="small"
              >
                View All
              </Button>
            </Box>
            
            {loading ? (
              <LinearProgress />
            ) : recentTickets.length > 0 ? (
              <List>
                {recentTickets.map((ticket) => (
                  <ListItem
                    key={ticket.id}
                    divider
                    button
                    component={Link}
                    to={`/tickets/${ticket.id}`}
                  >
                    <ListItemIcon>
                      <RecentIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography variant="body1" fontWeight="medium">
                            {ticket.ticket_number}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {ticket.subject}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Box display="flex" gap={2} mt={1}>
                          <Chip
                            label={ticket.status}
                            size="small"
                            color={getStatusColor(ticket.status)}
                          />
                          <Chip
                            label={ticket.priority}
                            size="small"
                            color={getPriorityColor(ticket.priority)}
                          />
                          <Typography variant="caption" color="textSecondary">
                            {new Date(ticket.created_at).toLocaleDateString()}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography color="textSecondary" align="center" py={3}>
                No recent tickets found
              </Typography>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <List>
              <ListItem button component={Link} to="/tickets/create">
                <ListItemText primary="Create New Ticket" />
              </ListItem>
              <ListItem button component={Link} to="/tickets">
                <ListItemText primary="View All Tickets" />
              </ListItem>
              {user?.role === 'admin' && (
                <>
                  <ListItem button component={Link} to="/properties">
                    <ListItemText primary="Manage Properties" />
                  </ListItem>
                  <ListItem button component={Link} to="/users">
                    <ListItemText primary="Manage Users" />
                  </ListItem>
                </>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard;