import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Overview from './pages/Overview';
import Employees from './pages/Employees';
import BrandsProcesses from './pages/BrandsProcesses';
import Pods from './pages/Pods';
import Rules from './pages/Rules';
import LeavesHolidays from './pages/LeavesHolidays';
import Roster from './pages/Roster';
import Conflicts from './pages/Conflicts';
import Settings from './pages/Settings';
import ErrorBoundary from './components/ui/ErrorBoundary';

export default function App() {
  return (
    <DashboardLayout>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/brands" element={<BrandsProcesses />} />
          <Route path="/pods" element={<Pods />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/leaves" element={<LeavesHolidays />} />
          <Route path="/roster" element={<Roster />} />
          <Route path="/conflicts" element={<Conflicts />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </DashboardLayout>
  );
}
