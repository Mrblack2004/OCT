// App.tsx
import React from 'react';
import AppRouter from './AppRouter';
import Certificate from './pages/certificate';

const App: React.FC = () => {
  // Sample test data (can be removed when using real data via routes)
  const testIntern = {
    name: "Test Intern",
    domain: "ROS Development",
    gender: "female",
    certNumber: "KKR-INT-202522-001",
  };

  const testDates = {
    currentDate: new Date().toISOString().split('T')[0],
    startDate: "2024-04-05",
    endDate: "2025-01-25",
  };

  const showCertificateDemo = false; // ✅ toggle this for testing

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      {showCertificateDemo ? (
        <Certificate intern={testIntern} commonDates={testDates} />
      ) : (
        <AppRouter />
      )}
    </div>
  );
};

export default App;
