import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Radio,
  RadioGroup,
  FormLabel,
  Alert,
  IconButton,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { useForm, Controller } from 'react-hook-form';
import { useAuth } from '../contexts/AuthContext';
import { ticketApi, propertyApi, userApi } from '../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import RefreshIcon from '@mui/icons-material/Refresh';
const TicketCreate = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [customProperties, setCustomProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [systemProperties, setSystemProperties] = useState([]);
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      subject: '',
      description: '',
      priority: 'medium',
      category: '',
      due_date: null,
      created_for: user?.id,
      properties: [],
    },
  });

  useEffect(() => {
    fetchProperties();
    fetchUsers();
  }, []);

const fetchProperties = async () => {
  try {
    // Don't set loading here as it might hide the form
    const response = await propertyApi.getAll({ include_system: false });
    
    // DEBUG: Log what we're getting from API
    console.log('API Response properties:', response.data.properties);
    
    // Make sure we have valid properties array
    const validProperties = response.data.properties || [];
    
    console.log('Valid properties count:', validProperties.length);
    validProperties.forEach((prop, index) => {
      console.log(`Property ${index + 1}:`, {
        id: prop.id,
        name: prop.name,
        label: prop.label,
        type: prop.type,
        is_system_property: prop.is_system_property
      });
    });
    
    setCustomProperties(validProperties);
    
  } catch (error) {
    console.error('Failed to load properties:', error);
    toast.error('Failed to load properties');
  }
};

  const fetchUsers = async () => {
    if (!isAdmin()) return;
    try {
      const response = await userApi.getAll({ role: 'user' });
      setUsers(response.data.users);
    } catch (error) {
      toast.error('Failed to load users');
    }
  };

  const steps = ['Basic Information', 'Custom Properties', 'Review'];

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Controller
                name="subject"
                control={control}
                rules={{ required: 'Subject is required' }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Subject"
                    fullWidth
                    error={!!errors.subject}
                    helperText={errors.subject?.message}
                  />
                )}
              />
            </Grid>

            <Grid item xs={12}>
              <Controller
                name="description"
                control={control}
                rules={{ required: 'Description is required' }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Description"
                    multiline
                    rows={4}
                    fullWidth
                    error={!!errors.description}
                    helperText={errors.description?.message}
                  />
                )}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth>
                    <InputLabel>Priority</InputLabel>
                    <Select {...field} label="Priority">
                      <MenuItem value="low">Low</MenuItem>
                      <MenuItem value="medium">Medium</MenuItem>
                      <MenuItem value="high">High</MenuItem>
                      <MenuItem value="urgent">Urgent</MenuItem>
                    </Select>
                  </FormControl>
                )}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Category" fullWidth />
                )}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <Controller
                name="due_date"
                control={control}
                render={({ field }) => (
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <DatePicker
                      label="Due Date"
                      value={field.value}
                      onChange={field.onChange}
                      renderInput={(params) => <TextField {...params} fullWidth />}
                    />
                  </LocalizationProvider>
                )}
              />
            </Grid>

            {isAdmin() && (
              <Grid item xs={12} sm={6}>
                <Controller
                  name="created_for"
                  control={control}
                  rules={{ required: 'Please select a user' }}
                  render={({ field }) => (
                    <FormControl fullWidth error={!!errors.created_for}>
                      <InputLabel>Create For</InputLabel>
                      <Select {...field} label="Create For">
                        {users.map((user) => (
                          <MenuItem key={user.id} value={user.id}>
                            {user.first_name} {user.last_name} ({user.email})
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>
            )}
          </Grid>
        );

     case 1:
  return (
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Custom Properties</Typography>
          <Button
            startIcon={<RefreshIcon />}
            onClick={fetchProperties}
            size="small"
            variant="outlined"
          >
            Refresh Properties
          </Button>
        </Box>
        
        {/* Always show properties section, even if empty */}
        {customProperties.length > 0 ? (
          customProperties.map((property) => {
            // Make sure property is valid
            if (!property || !property.id || !property.name) {
              console.warn('Invalid property skipped:', property);
              return null;
            }
            return (
              <Box key={property.id} sx={{ mb: 3 }}>
                <PropertyField
                  property={property}
                  control={control}
                  errors={errors}
                  setValue={setValue}
                  watch={watch}
                />
              </Box>
            );
          })
        ) : (
          <Alert severity="info">
            No custom properties defined. Admins can create properties in the Properties section.
          </Alert>
        )}
      </Grid>
    </Grid>
  );
case 2:
  const formValues = watch();
  return (
    <Box>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Basic Information
          </Typography>
          <Typography>Subject: {formValues.subject}</Typography>
          <Typography>Description: {formValues.description}</Typography>
          <Typography>Priority: {formValues.priority}</Typography>
          <Typography>Category: {formValues.category || 'Not specified'}</Typography>
          <Typography>
            Due Date: {formValues.due_date ? new Date(formValues.due_date).toLocaleDateString() : 'Not specified'}
          </Typography>
          {isAdmin() && (
            <Typography>
              Created For: {users.find(u => u.id === formValues.created_for)?.email}
            </Typography>
          )}
        </CardContent>
      </Card>

      {/* FIXED: Check if properties is an array and filter out undefined */}
      {(formValues.properties && Array.isArray(formValues.properties) && formValues.properties.filter(p => p).length > 0) && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Custom Properties
            </Typography>
            {formValues.properties
              .filter(prop => prop && prop.property_id) // Filter out undefined/null properties
              .map((prop, index) => {
                const property = customProperties.find(p => p && p.id === prop.property_id);
                return property ? (
                  <Typography key={index}>
                    {property.label}: {prop.value?.toString() || 'Not set'}
                  </Typography>
                ) : null;
              })}
          </CardContent>
        </Card>
      )}
    </Box>
  );

      default:
        return 'Unknown step';
    }
  };

  const handleNext = () => {
    setActiveStep((prevStep) => prevStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const onSubmit = async (data) => {
    try {
      // Format data for API
      const ticketData = {
        subject: data.subject,
        description: data.description,
        priority: data.priority,
        category: data.category,
        due_date: data.due_date,
        created_for: data.created_for,
        properties: data.properties || [],
      };

      const response = await ticketApi.create(ticketData);
      toast.success('Ticket created successfully');
      navigate(`/tickets/${response.data.ticket.id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create ticket');
    }
  };

  return (
    <Container maxWidth="lg">
      <Paper sx={{ p: 3, mt: 2 }}>
        <Typography variant="h4" gutterBottom>
          Create New Ticket
        </Typography>

        <Stepper activeStep={activeStep} sx={{ mt: 4, mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Box component="form" onSubmit={handleSubmit(onSubmit)}>
          {getStepContent(activeStep)}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
            >
              Back
            </Button>
            <Box>
              {activeStep < steps.length - 1 ? (
                <Button variant="contained" onClick={handleNext}>
                  Next
                </Button>
              ) : (
                <Button variant="contained" type="submit">
                  Create Ticket
                </Button>
              )}
            </Box>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

const PropertyField = ({ property, control, errors, setValue, watch }) => {
  const propertyValue = watch(`properties.${property.id}`);

  const renderField = () => {
    switch (property.type) {
      case 'text':
        return (
          <Controller
            name={`properties.${property.id}`}
            control={control}
            rules={{
              required: property.required ? `${property.label} is required` : false,
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label={property.label}
                fullWidth
                error={!!errors.properties?.[property.id]}
                helperText={errors.properties?.[property.id]?.message}
              />
            )}
          />
        );

      case 'textarea':
        return (
          <Controller
            name={`properties.${property.id}`}
            control={control}
            rules={{
              required: property.required ? `${property.label} is required` : false,
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label={property.label}
                multiline
                rows={3}
                fullWidth
                error={!!errors.properties?.[property.id]}
                helperText={errors.properties?.[property.id]?.message}
              />
            )}
          />
        );

      case 'number':
        return (
          <Controller
            name={`properties.${property.id}`}
            control={control}
            rules={{
              required: property.required ? `${property.label} is required` : false,
              validate: (value) => {
                if (!value && !property.required) return true;
                return !isNaN(value) || 'Must be a number';
              },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                type="number"
                label={property.label}
                fullWidth
                error={!!errors.properties?.[property.id]}
                helperText={errors.properties?.[property.id]?.message}
              />
            )}
          />
        );

      case 'date':
        return (
          <Controller
            name={`properties.${property.id}`}
            control={control}
            rules={{
              required: property.required ? `${property.label} is required` : false,
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label={property.label}
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                error={!!errors.properties?.[property.id]}
                helperText={errors.properties?.[property.id]?.message}
              />
            )}
          />
        );

      case 'select':
        const options = property.options || [];
        return (
          <Controller
            name={`properties.${property.id}`}
            control={control}
            rules={{
              required: property.required ? `${property.label} is required` : false,
            }}
            render={({ field }) => (
              <FormControl fullWidth error={!!errors.properties?.[property.id]}>
                <InputLabel>{property.label}</InputLabel>
                <Select {...field} label={property.label}>
                  {options.map((option, index) => (
                    <MenuItem key={index} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          />
        );

      case 'checkbox':
        return (
          <Controller
            name={`properties.${property.id}`}
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={field.value || false}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                }
                label={property.label}
              />
            )}
          />
        );

      case 'radio':
        const radioOptions = property.options || [];
        return (
          <FormControl component="fieldset">
            <FormLabel component="legend">{property.label}</FormLabel>
            <Controller
              name={`properties.${property.id}`}
              control={control}
              rules={{
                required: property.required ? `${property.label} is required` : false,
              }}
              render={({ field }) => (
                <RadioGroup {...field}>
                  {radioOptions.map((option, index) => (
                    <FormControlLabel
                      key={index}
                      value={option}
                      control={<Radio />}
                      label={option}
                    />
                  ))}
                </RadioGroup>
              )}
            />
          </FormControl>
        );

      default:
        return null;
    }
  };

  // Transform value for API submission - FIXED: Check if property is defined
useEffect(() => {
  const currentProperties = watch('properties') || [];
  
  // Check if property is defined and has an id
  if (!property || !property.id) {
    console.warn('Property is undefined or missing id');
    return;
  }
  
  const propertyIndex = currentProperties.findIndex(p => p && p.property_id === property.id);

  if (propertyValue !== undefined && propertyValue !== null && propertyValue !== '') {
    const newProperty = {
      property_id: property.id,
      value: propertyValue,
    };

    if (propertyIndex === -1) {
      setValue('properties', [...currentProperties.filter(p => p), newProperty]);
    } else {
      const updatedProperties = [...currentProperties];
      updatedProperties[propertyIndex] = newProperty;
      setValue('properties', updatedProperties.filter(p => p));
    }
  } else if (propertyIndex !== -1) {
    const updatedProperties = currentProperties.filter(p => p && p.property_id !== property.id);
    setValue('properties', updatedProperties);
  }
}, [propertyValue, property?.id, setValue, watch]);
  return renderField();
};

export default TicketCreate;