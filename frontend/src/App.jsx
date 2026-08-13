import { Routes, Route } from 'react-router-dom';
import Navbar          from './components/Navbar.jsx';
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
import NotFound          from './pages/NotFound.jsx';

const P = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;

export default function App() {
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-sand-50 text-slate-900">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-8">
          <Routes>
            {/* Public */}
            <Route path="/"                    element={<Home />} />
            <Route path="/login"               element={<Login />} />
            <Route path="/signup"              element={<Signup />} />
            <Route path="/destinations/:id"    element={<DestinationDetail />} />
            <Route path="/itineraries/:id"     element={<ItineraryView />} />

            {/* Protected */}
            <Route path="/profile"              element={<P><Profile /></P>} />
            <Route path="/itineraries"          element={<P><MyItineraries /></P>} />
            <Route path="/itineraries/new"      element={<P><ItineraryBuilder /></P>} />
            <Route path="/itineraries/:id/edit" element={<P><ItineraryBuilder /></P>} />
            <Route path="/chat"                 element={<P><ChatRooms /></P>} />
            <Route path="/chat/:roomId"         element={<P><ChatRoom /></P>} />
            <Route path="/bookings"             element={<P><MyBookings /></P>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </ErrorBoundary>
  );
}
