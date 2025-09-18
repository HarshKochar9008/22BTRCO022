import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  Chip,
  IconButton,
  Tooltip,
  Divider,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Snackbar
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  Link as LinkIcon
} from '@mui/icons-material';

const UrlShortener = () => {
  const [urls, setUrls] = useState([
    { id: 1, originalUrl: '', validityPeriod: '', shortcode: '', errors: {} }
  ]);
  const [shortenedUrls, setShortenedUrls] = useState([]);
  const [snackbar, setSnackbar] = useState({ open: false, message: '' });

	
  const validateUrl = (url) => {
    if (!url) return 'URL is required';
    try {
      new URL(url);
      return '';
    } catch {
      return 'Please enter a valid URL';
    }
  };

  const validateValidityPeriod = (period) => {
    if (!period) return '';
    const num = parseInt(period);
    if (isNaN(num) || num <= 0) return 'Validity period must be a positive integer';
    if (num > 525600) return 'Validity period cannot exceed 525600 minutes (1 year)';
    return '';
  };

  const validateShortcode = (shortcode) => {
    if (!shortcode) return '';
    if (shortcode.length < 3) return 'Shortcode must be at least 3 characters';
    if (shortcode.length > 20) return 'Shortcode must not exceed 20 characters';
    if (!/^[a-zA-Z0-9_-]+$/.test(shortcode)) {
      return 'Shortcode can only contain letters, numbers, hyphens, and underscores';
    }
    return '';
  };

  const validateUrlEntry = (urlData) => {
    const errors = {};
    errors.originalUrl = validateUrl(urlData.originalUrl);
    errors.validityPeriod = validateValidityPeriod(urlData.validityPeriod);
    errors.shortcode = validateShortcode(urlData.shortcode);
    return errors;
  };

  const handleInputChange = (id, field, value) => {
    setUrls(prev => prev.map(url => {
      if (url.id === id) {
        const updatedUrl = { ...url, [field]: value };
        const errors = validateUrlEntry(updatedUrl);
        return { ...updatedUrl, errors };
      }
      return url;
    }));
  };

  const addUrlField = () => {
    if (urls.length < 5) {
      const newId = Math.max(...urls.map(u => u.id)) + 1;
      setUrls([...urls, { id: newId, originalUrl: '', validityPeriod: '', shortcode: '', errors: {} }]);
    }
  };

  const removeUrlField = (id) => {
    if (urls.length > 1) {
      setUrls(prev => prev.filter(url => url.id !== id));
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setSnackbar({ open: true, message: 'Copied to clipboard!' });
  };

  const handleSubmit = async () => {
		
    const validatedUrls = urls.map(url => ({
      ...url,
      errors: validateUrlEntry(url)
    }));

    setUrls(validatedUrls);

		
    const hasErrors = validatedUrls.some(url => 
      Object.values(url.errors).some(error => error !== '')
    );

    if (hasErrors) {
      setSnackbar({ open: true, message: 'Please fix validation errors before submitting' });
      return;
    }

		
    const validUrls = validatedUrls.filter(url => url.originalUrl.trim() !== '');
    if (validUrls.length === 0) {
      setSnackbar({ open: true, message: 'Please provide at least one URL to shorten' });
      return;
    }

    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          urls: validUrls.map(u => ({
            originalUrl: u.originalUrl,
            validityPeriod: u.validityPeriod,
            shortcode: u.shortcode
          }))
        })
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Request failed');
      }
      const data = await response.json();
      const items = (data.items || []).map(item => ({
        ...item,
        shortenedUrl: `${window.location.origin}/r/${item.shortcode}`,
        expiryDate: new Date(item.expiryDate)
      }));

      setShortenedUrls(prev => [...prev, ...items]);

      const existing = JSON.parse(localStorage.getItem('shortenedUrls') || '[]');
      localStorage.setItem('shortenedUrls', JSON.stringify([...existing, ...items]));

      setSnackbar({ open: true, message: `Successfully shortened ${items.length} URL(s)!` });
      setUrls([{ id: 1, originalUrl: '', validityPeriod: '', shortcode: '', errors: {} }]);
    } catch (error) {
      setSnackbar({ open: true, message: error.message || 'Error shortening URLs. Please try again.' });
    }
  };

  const generateRandomCode = () => {
    return Math.random().toString(36).substring(2, 8);
  };

  const hasValidUrls = urls.some(url => url.originalUrl.trim() !== '');

  return (
    <Box>
      <Card elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: '1px solid', borderColor: 'divider' }}>
        <CardContent sx={{ p: 0 }}>
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 700 }}>
            Create short links
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>

          </Typography>
          {urls.map((url, index) => (
            <Box key={url.id} sx={{ mb: 2 }}>
              <Grid container spacing={1.5} alignItems="center">
                <Grid item xs={12} md={7}>
                  <TextField
                    fullWidth
                    label={`Original URL ${urls.length > 1 ? `#${index + 1}` : ''}`}
                    value={url.originalUrl}
                    onChange={(e) => handleInputChange(url.id, 'originalUrl', e.target.value)}
                    error={!!url.errors.originalUrl}
                    helperText={url.errors.originalUrl || ''}
                    placeholder="https://example.com/very-long-url"
                  />
                </Grid>
                <Grid item xs={6} md={3}>
                  <TextField
                    fullWidth
                    label="Validity (min)"
                    type="number"
                    value={url.validityPeriod}
                    onChange={(e) => handleInputChange(url.id, 'validityPeriod', e.target.value)}
                    error={!!url.errors.validityPeriod}
                    helperText={url.errors.validityPeriod || ''}
                    placeholder="1440"
                    inputProps={{ min: 1, max: 525600 }}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    label="Shortcode"
                    value={url.shortcode}
                    onChange={(e) => handleInputChange(url.id, 'shortcode', e.target.value)}
                    error={!!url.errors.shortcode}
                    helperText={url.errors.shortcode || ''}
                    placeholder="mycode"
                    inputProps={{ maxLength: 20 }}
                  />
                </Grid>
                {urls.length > 1 && (
                  <Grid item xs={12} md={12}>
                    <Box display="flex" justifyContent="flex-end">
                      <IconButton size="small" color="error" onClick={() => removeUrlField(url.id)}>
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                  </Grid>
                )}
              </Grid>
            </Box>
          ))}
          <Box display="flex" gap={1.5} justifyContent="space-between" flexWrap="wrap">
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={addUrlField}
              disabled={!hasValidUrls || urls.length >= 5}
            >
              Add URL
            </Button>
            <Box sx={{ flexGrow: 1 }} />
            <Button
              variant="contained"
              size="medium"
              onClick={handleSubmit}
              disabled={!hasValidUrls}
            >
              Shorten
            </Button>
          </Box>
        </CardContent>
      </Card>

      {shortenedUrls.length > 0 && (
        <Card elevation={0} sx={{ mt: 4, border: '1px solid', borderColor: 'divider' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
              Results
            </Typography>
            <List>
              {shortenedUrls.map((url) => (
                <React.Fragment key={url.id}>
                  <ListItem secondaryAction={
                    <Tooltip title="Copy">
                      <IconButton edge="end" onClick={() => copyToClipboard(url.shortenedUrl)}>
                        <CopyIcon />
                      </IconButton>
                    </Tooltip>
                  }>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <LinkIcon color="primary" />
                        <Typography variant="body2" component="span" sx={{ fontWeight: 600 }}>
                          <a href={url.shortenedUrl} target="_blank" rel="noopener noreferrer">{url.shortenedUrl}</a>
                        </Typography>
                      </Box>
                    }
                      secondary={
                        <Box>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {url.originalUrl}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Expires {url.expiryDate.toLocaleString()}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Box>
  );
};

export default UrlShortener;



