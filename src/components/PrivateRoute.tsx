import React, { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface PrivateRouteProps {
  children: ReactNode;
  requireCompleteProfile?: boolean;
  requireTeamSelected?: boolean;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({
  children,
  requireCompleteProfile = false,
  requireTeamSelected = true
}) => {
  const { isAuthenticated, isLoading, profileComplete, teamSelected } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireTeamSelected && !teamSelected) {
    return <Navigate to="/team-select" replace />;
  }

  if (requireCompleteProfile && !profileComplete) {
    return <Navigate to="/complete-profile" replace />;
  }

  return <>{children}</>;
};

export default PrivateRoute;