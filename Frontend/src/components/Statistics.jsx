import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  Collapse,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Grid,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  ContentCopy as CopyIcon,
  Link as LinkIcon,
  Computer as ComputerIcon,
  Smartphone as MobileIcon,
  Tablet as TabletIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';

const Statistics = () => {
  const [shortenedUrls, setShortenedUrls] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    loadShortenedUrls();
  }, []);

  const loadShortenedUrls = async () => {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      const urls = (data.items || []).map(url => ({
        ...url,
        shortenedUrl: `${window.location.origin}/r/${url.shortcode}`,
        expiryDate: new Date(url.expiryDate),
        clickData: (url.clickData || []).map((c, idx) => ({
          id: idx + 1,
          timestamp: new Date(c.ts),
          source: c.referer || 'Direct',
          location: 'Unknown',
          device: /mobile/i.test(c.userAgent || '') ? 'Mobile' : 'Desktop',
          ipAddress: c.ip || '0.0.0.0'
        }))
      }));
      setShortenedUrls(urls);
      localStorage.setItem('shortenedUrls', JSON.stringify(urls));
    } catch (e) {
      const stored = localStorage.getItem('shortenedUrls');
      if (stored) {
        const urls = JSON.parse(stored).map(url => ({
          ...url,
          expiryDate: new Date(url.expiryDate),
          clickData: url.clickData || []
        }));
        setShortenedUrls(urls);
      }
    }
  };

  

  const toggleRowExpansion = (urlId) => {
    setExpandedRows(prev => ({
      ...prev,
      [urlId]: !prev[urlId]
    }));
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const getDeviceIcon = (device) => {
    switch (device) {
      case 'Desktop': return <ComputerIcon />;
      case 'Mobile': return <MobileIcon />;
      case 'Tablet': return <TabletIcon />;
      default: return <ComputerIcon />;
    }
  };

  const getStatusChip = (url) => {
    const now = new Date();
    if (url.expiryDate < now) {
      return <Chip label="Expired" color="error" size="small" />;
    } else if (url.expiryDate < new Date(now.getTime() + 24 * 60 * 60 * 1000)) {
      return <Chip label="Expires Soon" color="warning" size="small" />;
    } else {
      return <Chip label="Active" color="success" size="small" />;
    }
  };

  const filteredAndSortedUrls = shortenedUrls
    .filter(url => {
      if (filter === 'active') return url.expiryDate > new Date();
      if (filter === 'expired') return url.expiryDate <= new Date();
      return true;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'created':
          comparison = a.id - b.id;
          break;
        case 'expiry':
          comparison = a.expiryDate - b.expiryDate;
          break;
        case 'clicks':
          comparison = a.clickData.length - b.clickData.length;
          break;
        default:
          comparison = 0;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

  const totalClicks = shortenedUrls.reduce((sum, url) => sum + (url.clickData?.length || 0), 0);
  const activeUrls = shortenedUrls.filter(url => url.expiryDate > new Date()).length;

  return (
    <Box>
      <Typography variant="h5" component="h1" gutterBottom sx={{ fontWeight: 700 }}>
        Analytics
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Key metrics for your short links
      </Typography>
      
      
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total URLs
              </Typography>
              <Typography variant="h4">
                {shortenedUrls.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Active URLs
              </Typography>
              <Typography variant="h4" color="success.main">
                {activeUrls}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Clicks
              </Typography>
              <Typography variant="h4" color="primary.main">
                {totalClicks}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Avg. Clicks/URL
              </Typography>
              <Typography variant="h4">
                {shortenedUrls.length > 0 ? Math.round(totalClicks / shortenedUrls.length) : 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      
      <Card elevation={0} sx={{ mb: 3, border: '1px solid', borderColor: 'divider' }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel>Filter</InputLabel>
                <Select
                  value={filter}
                  label="Filter"
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <MenuItem value="all">All URLs</MenuItem>
                  <MenuItem value="active">Active Only</MenuItem>
                  <MenuItem value="expired">Expired Only</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel>Sort By</InputLabel>
                <Select
                  value={sortBy}
                  label="Sort By"
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <MenuItem value="created">Creation Date</MenuItem>
                  <MenuItem value="expiry">Expiry Date</MenuItem>
                  <MenuItem value="clicks">Click Count</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadShortenedUrls}
                fullWidth
              >
                Refresh Data
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      
      {filteredAndSortedUrls.length === 0 ? (
        <Alert severity="info">
          No shortened URLs found. Create some URLs first!
        </Alert>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Shortened URL</TableCell>
                <TableCell>Original URL</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Expires</TableCell>
                <TableCell>Clicks</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredAndSortedUrls.map((url) => (
                <React.Fragment key={url.id}>
                  <TableRow>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        <LinkIcon color="primary" />
                        <Typography variant="body2" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          <a href={url.shortenedUrl} target="_blank" rel="noopener noreferrer">{url.shortenedUrl}</a>
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {url.originalUrl}
                      </Typography>
                    </TableCell>
                    <TableCell>{getStatusChip(url)}</TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(url.id).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {url.expiryDate.toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="primary">
                        {url.clickData.length}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" gap={1}>
                        <Tooltip title="Copy URL">
                          <IconButton
                            size="small"
                            onClick={() => copyToClipboard(url.shortenedUrl)}
                          >
                            <CopyIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => toggleRowExpansion(url.id)}
                          >
                            {expandedRows[url.id] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={7} sx={{ py: 0 }}>
                      <Collapse in={expandedRows[url.id]} timeout="auto" unmountOnExit>
                        <Box sx={{ p: 2 }}>
                          <Typography variant="h6" gutterBottom>
                            Click Analytics
                          </Typography>
                          {url.clickData.length === 0 ? (
                            <Alert severity="info">No clicks recorded yet</Alert>
                          ) : (
                            <List dense>
                              {url.clickData
                                .sort((a, b) => b.timestamp - a.timestamp)
                                .map((click) => (
                                  <React.Fragment key={click.id}>
                                    <ListItem>
                                      <ListItemIcon>
                                        {getDeviceIcon(click.device)}
                                      </ListItemIcon>
                                      <ListItemText
                                        primary={
                                          <Box display="flex" alignItems="center" gap={2}>
                                            <Typography variant="body2">
                                              {click.timestamp.toLocaleString()}
                                            </Typography>
                                            <Chip label={click.source} size="small" color="primary" />
                                            <Chip label={click.location} size="small" color="secondary" />
                                            <Chip label={click.device} size="small" variant="outlined" />
                                          </Box>
                                        }
                                        secondary={`IP: ${click.ipAddress}`}
                                      />
                                    </ListItem>
                                    <Divider />
                                  </React.Fragment>
                                ))}
                            </List>
                          )}
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default Statistics;



