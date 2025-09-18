import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Container, AppBar, Toolbar, Typography, Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@mui/material';
import UrlShortener from './components/UrlShortener.jsx';
import Statistics from './components/Statistics.jsx';

function App() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        position: 'relative',
        overflow: 'hidden',
        '&:before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(800px 400px at -100px -100px, rgba(25,118,210,0.12), rgba(25,118,210,0) 60%),\
             radial-gradient(700px 350px at 110% 120%, rgba(220,0,78,0.10), rgba(220,0,78,0) 60%),\
             linear-gradient(180deg, rgba(0,0,0,0.03), rgba(0,0,0,0) 30%)',
          backgroundRepeat: 'no-repeat',
          pointerEvents: 'none',
        },
        '&:after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(0,0,0,0.03) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          opacity: 0.4,
          pointerEvents: 'none',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.6), rgba(0,0,0,0.1))',
        },
      }}
    >
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 700 }}>
            Shortner
          </Typography>
          <Button component={RouterLink} to="/" variant="text" color="primary">
            Shorten
          </Button>
          <Button component={RouterLink} to="/statistics" variant="contained" color="primary">
            Statistics
          </Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Routes>
          <Route path="/" element={<UrlShortener />} />
          <Route path="/statistics" element={<Statistics />} />
        </Routes>
      </Container>
    </Box>
  );
}

export default App;



