import { Routes, Route } from 'react-router-dom';
import Navbar          from './components/Navbar.jsx';
import Footer          from './components/Footer.jsx';
import ProtectedRoute  from './components/ProtectedRoute.jsx';
import ErrorBoundary   from './components/ErrorBoundary.jsx';

import Home              from './pages/Home.jsx';
import Login             from './pages/Login.jsx';
import Signup            from './pages/Signup.jsx';
import Profile           from './pages/Profile.jsx';
import DestinationDetail from './pages/DestinationDetail.jsx';
import MyItineraries     from './pages/MyItineraries.jsx';
import ItineraryBuilder  from './pages/ItineraryBuilder.jsx';
import ItineraryView     from './pages/ItineraryView.jsx';
import ChatRooms         from './pages/ChatRooms.jsx';
import ChatRoom          from './pages/ChatRoom.jsx';
import MyBookings        from './pages/MyBookings.jsx';
import AdminDashboard    from './pages/AdminDashboard.jsx';
import NotFound          from './pages/NotFound.jsx';

const P = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;
const Shell = ({ children }) => <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>;

export default function App() {
  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-sand-50 text-slate-900">
        <Navbar />
        <main id="main-content" className="w-full flex-1">
          <Routes>
            {/* Full-width Home */}
            <Route path="/" element={<Home />} />

            {/* Standard-width Public Pages */}
            <Route path="/login"            element={<Shell><Login /></Shell>} />
            <Route path="/signup"           element={<Shell><Signup /></Shell>} />
            <Route path="/destinations/:id" element={<Shell><DestinationDetail /></Shell>} />
            <Route path="/itineraries/new"  element={<Shell><ItineraryBuilder /></Shell>} />
            <Route path="/itineraries/:id"  element={<Shell><ItineraryView /></Shell>} />
            <Route path="/chat"             element={<Shell><ChatRooms /></Shell>} />

            {/* Protected (Registered Users) */}
            <Route path="/profile"              element={<Shell><P><Profile /></P></Shell>} />
            <Route path="/itineraries"          element={<Shell><P><MyItineraries /></P></Shell>} />
            <Route path="/itineraries/:id/edit" element={<Shell><P><ItineraryBuilder /></P></Shell>} />
            <Route path="/chat/:roomId"         element={<Shell><P><ChatRoom /></P></Shell>} />
            <Route path="/bookings"             element={<Shell><P><MyBookings /></P></Shell>} />

            {/* Admin (also enforced server-side with 403 Permission denied) */}
            <Route path="/admin" element={<Shell><AdminDashboard /></Shell>} />

            <Route path="*" element={<Shell><NotFound /></Shell>} />
          </Routes>
        </main>
        <Footer />
      </div>
    </ErrorBoundary>
  );
}
