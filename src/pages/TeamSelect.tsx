import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TeamSelect: React.FC = () => {
  const { user, setTeam } = useAuth();
  const navigate = useNavigate();
  const [team, setTeamState] = useState<'ROS' | 'CAD' | 'PCB' | 'WEB DEVELOPMENT' | 'GRAPHIC DESIGNING'>(user?.team as 'ROS' | 'CAD' | 'PCB' | 'WEB DEVELOPMENT' | 'GRAPHIC DESIGNING' || 'ROS');
  const [isLoading, setIsLoading] = useState(false);

  const handleContinue = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault(); // Prevent any default behavior
    setIsLoading(true);

    try {
      console.log('Attempting to set team:', team);
      await setTeam(team);
      console.log('Team set successfully, navigating to dashboard');
      // Small delay to ensure state updates propagate
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 100);
    } catch (error: any) {
      console.error('Team update error:', error);
      alert(`Failed to update team: ${error.message || 'Unknown error'}`);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="h-6 w-6 text-blue-600" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Select Your Team
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Choose the team you belong to
          </p>
        </div>

        <div className="mt-8 space-y-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="team" className="block text-sm font-medium text-gray-700">
                Team
              </label>
              <div className="mt-1 relative">
                <select
                  id="team"
                  name="team"
                  value={team}
                  onChange={(e) => setTeamState(e.target.value as typeof team)}
                  className="relative block w-full px-3 py-3 border border-gray-300 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10"
                >
                  <option value="ROS">ROS</option>
                  <option value="CAD">CAD</option>
                  <option value="PCB">PCB</option>
                  <option value="WEB DEVELOPMENT">WEB DEVELOPMENT</option>
                  <option value="GRAPHIC DESIGNING">GRAPHIC DESIGNING</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={handleContinue}
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? 'Updating...' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamSelect;