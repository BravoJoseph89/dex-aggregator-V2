import React, { Suspense, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { Container, Spinner, Navbar, Nav, Alert } from 'react-bootstrap';
import { NavLink } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import WalletConnection from './components/WalletConnection';
import ErrorBoundary from './components/ErrorBoundary';

// Store
import { store, persistor } from './store/store';
import { loadProvider } from './store/actions/providerActions';

// Lazy load pages
const Home = React.lazy(() => import('./pages/Home'));
const Dex1 = React.lazy(() => import('./pages/Dex1'));
const Dex2 = React.lazy(() => import('./pages/Dex2'));
const Aggregator = React.lazy(() => import('./pages/Aggregator'));

// Loading component
const Loading = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
    <Spinner animation="border" role="status">
      <span className="visually-hidden">Loading...</span>
    </Spinner>
  </div>
);

// Navigation component
const Navigation = () => {
  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={NavLink} to="/">DEX Aggregator</Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link as={NavLink} to="/dex1">DEX 1</Nav.Link>
            <Nav.Link as={NavLink} to="/dex2">DEX 2</Nav.Link>
            <Nav.Link as={NavLink} to="/aggregator">Aggregator</Nav.Link>
          </Nav>
          <div className="d-flex">
            <WalletConnection />
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

// Main App Content
const AppContent = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isConnected } = useSelector(state => state.provider);

  useEffect(() => {
    // Load provider when component mounts
    try {
      dispatch(loadProvider());
    } catch (error) {
      console.error('Error loading provider:', error);
    }
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <Navigation />
      <Container>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/dex1" element={<Dex1 />} />
            <Route path="/dex2" element={<Dex2 />} />
            <Route path="/aggregator" element={<Aggregator />} />
          </Routes>
        </Suspense>
      </Container>
    </ErrorBoundary>
  );
};

// Root App Component
const App = () => {
  return (
    <Provider store={store}>
      <PersistGate loading={<Loading />} persistor={persistor}>
        <ErrorBoundary>
          <AppContent />
        </ErrorBoundary>
      </PersistGate>
    </Provider>
  );
};

export default App;
