import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Switch,
  FormControlLabel,
  Grid,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { propertyApi } from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const PropertyManagement = () => {
  const [properties, setProperties] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const { isAdmin } = useAuth();

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      label: '',
      type: 'text',
      data_type: 'string',
      options: [],
      required: false,
      display_order: 0,
    },
  });

  const propertyType = watch('type');

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    try {
      const response = await propertyApi.getAll({ include_system: false });
      setProperties(response.data.properties);
    } catch (error) {
      toast.error('Failed to load properties');
    }
  };

  const handleOpenDialog = (property = null) => {
    setEditingProperty(property);
    if (property) {
      reset({
        name: property.name,
        label: property.label,
        type: property.type,
        data_type: property.data_type,
        options: property.options || [],
        required: property.required,
        display_order: property.display_order,
      });
    } else {
      reset();
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingProperty(null);
    reset();
  };

  const onSubmit = async (data) => {
    try {
      if (editingProperty) {
        await propertyApi.update(editingProperty.id, data);
        toast.success('Property updated successfully');
      } else {
        await propertyApi.create(data);
        toast.success('Property created successfully');
      }
      handleCloseDialog();
      fetchProperties();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save property');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this property?')) return;

    try {
      await propertyApi.delete(id);
      toast.success('Property deleted successfully');
      fetchProperties();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete property');
    }
  };

  if (!isAdmin()) {
    return (
      <Container maxWidth="lg">
        <Paper sx={{ p: 3, mt: 2 }}>
          <Typography color="error" align="center">
            Admin access required
          </Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Paper sx={{ p: 3, mt: 2 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4">Custom Properties</Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Add Property
          </Button>
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Label</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Data Type</TableCell>
                <TableCell>Required</TableCell>
                <TableCell>Order</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {properties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell>{property.name}</TableCell>
                  <TableCell>{property.label}</TableCell>
                  <TableCell>
                    <Chip label={property.type} size="small" />
                  </TableCell>
                  <TableCell>{property.data_type}</TableCell>
                  <TableCell>
                    <Chip
                      label={property.required ? 'Yes' : 'No'}
                      color={property.required ? 'primary' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{property.display_order}</TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(property)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(property.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingProperty ? 'Edit Property' : 'Add New Property'}
        </DialogTitle>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Controller
                  name="name"
                  control={control}
                  rules={{
                    required: 'Name is required',
                    pattern: {
                      value: /^[a-z_]+$/,
                      message: 'Name must be lowercase with underscores (e.g., custom_field)',
                    },
                  }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Property Name"
                      fullWidth
                      disabled={!!editingProperty}
                      error={!!errors.name}
                      helperText={errors.name?.message}
                    />
                  )}
                />
              </Grid>

              <Grid item xs={12}>
                <Controller
                  name="label"
                  control={control}
                  rules={{ required: 'Label is required' }}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Display Label"
                      fullWidth
                      error={!!errors.label}
                      helperText={errors.label?.message}
                    />
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="type"
                  control={control}
                  rules={{ required: 'Type is required' }}
                  render={({ field }) => (
                    <FormControl fullWidth error={!!errors.type}>
                      <InputLabel>Field Type</InputLabel>
                      <Select {...field} label="Field Type">
                        <MenuItem value="text">Text</MenuItem>
                        <MenuItem value="textarea">Text Area</MenuItem>
                        <MenuItem value="number">Number</MenuItem>
                        <MenuItem value="date">Date</MenuItem>
                        <MenuItem value="select">Dropdown</MenuItem>
                        <MenuItem value="checkbox">Checkbox</MenuItem>
                        <MenuItem value="radio">Radio Buttons</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="data_type"
                  control={control}
                  rules={{ required: 'Data type is required' }}
                  render={({ field }) => (
                    <FormControl fullWidth error={!!errors.data_type}>
                      <InputLabel>Data Type</InputLabel>
                      <Select {...field} label="Data Type">
                        <MenuItem value="string">String</MenuItem>
                        <MenuItem value="number">Number</MenuItem>
                        <MenuItem value="boolean">Boolean</MenuItem>
                        <MenuItem value="date">Date</MenuItem>
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              {(propertyType === 'select' || propertyType === 'radio') && (
                <Grid item xs={12}>
                  <Controller
                    name="options"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Options (comma-separated)"
                        fullWidth
                        placeholder="Option 1, Option 2, Option 3"
                        onChange={(e) => {
                          const options = e.target.value
                            .split(',')
                            .map(opt => opt.trim())
                            .filter(opt => opt);
                          field.onChange(options);
                        }}
                      />
                    )}
                  />
                </Grid>
              )}

              <Grid item xs={12} sm={6}>
                <Controller
                  name="display_order"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="number"
                      label="Display Order"
                      fullWidth
                    />
                  )}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Controller
                  name="required"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={
                        <Switch
                          checked={field.value}
                          onChange={field.onChange}
                        />
                      }
                      label="Required"
                    />
                  )}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingProperty ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Container>
  );
};

export default PropertyManagement;