import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { AppShell } from "./components/layout/AppShell.jsx";
import { PlaceholderPage } from "./pages/PlaceholderPage.jsx";

import { LandingPage } from "./pages/marketing/LandingPage.jsx";
import { LoginPage } from "./pages/auth/LoginPage.jsx";
import { RegisterPage } from "./pages/auth/RegisterPage.jsx";
import { PatientDashboardPlaceholder } from "./pages/patient/PatientDashboardPlaceholder.jsx";
import { PatientGlucoseTrendsPage } from "./pages/patient/PatientGlucoseTrendsPage.jsx";
import { InsulinRecordsPage } from "./pages/patient/InsulinRecordsPage.jsx";
import { ActivityPage } from "./pages/patient/ActivityPage.jsx";
import { PatientAppointmentsPage } from "./pages/patient/PatientAppointmentsPage.jsx";
import { PatientSettingsPage } from "./pages/patient/PatientSettingsPage.jsx";
import { AiAgentPage } from "./pages/patient/AiAgentPage.jsx";
import { CarbCalorieFinderPage } from "./pages/patient/CarbCalorieFinderPage.jsx";
import { MedicalDocumentsPage } from "./pages/patient/MedicalDocumentsPage.jsx";
import { InsulinAdvisorPage } from "./pages/patient/InsulinAdvisorPage.jsx";
import { MedicationReportsPage } from "./pages/patient/MedicationReportsPage.jsx";
import { DoctorDashboardPlaceholder } from "./pages/doctor/DoctorDashboardPlaceholder.jsx";
import { PatientsListPage } from "./pages/doctor/PatientsListPage.jsx";
import { GlucoseMonitorPage } from "./pages/doctor/GlucoseMonitorPage.jsx";
import { AlertsPage } from "./pages/doctor/AlertsPage.jsx";
import { SettingsPage } from "./pages/doctor/SettingsPage.jsx";
import { AppointmentsPage } from "./pages/doctor/AppointmentsPage.jsx";
import { HelpSupportPage } from "./pages/doctor/HelpSupportPage.jsx";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage.jsx";
import { AdminHospitalsPage } from "./pages/admin/AdminHospitalsPage.jsx";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage.jsx";
import { AdminSupportTicketsPage } from "./pages/admin/AdminSupportTicketsPage.jsx";

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AuthProvider>
        <Routes>
          {/* Public marketing page — visible whether logged in or not.
              Logged-in visitors get a "Go to Dashboard" CTA instead of a
              forced redirect, so a shared/bookmarked "/" link still works. */}
          <Route path="/" element={<LandingPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Patient dashboard group */}
          <Route
            path="/patient"
            element={
              <ProtectedRoute allowedRoles={["PATIENT"]}>
                <AppShell title="Dashboard" />
              </ProtectedRoute>
            }
          >
            <Route index element={<PatientDashboardPlaceholder />} />
            <Route path="daily-log" element={<PlaceholderPage />} />
            <Route path="glucose-trends" element={<PatientGlucoseTrendsPage />} />
            <Route path="insulin-records" element={<InsulinRecordsPage />} />
            <Route path="insulin-advisor" element={<InsulinAdvisorPage />} />
            <Route path="ai-assistant" element={<AiAgentPage />} />
            <Route path="carb-calorie" element={<CarbCalorieFinderPage />} />
            <Route path="documents" element={<MedicalDocumentsPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="medications" element={<PlaceholderPage />} />
            <Route path="medication-reports" element={<MedicationReportsPage />} />
            <Route path="appointments" element={<PatientAppointmentsPage />} />
            <Route path="badges" element={<PlaceholderPage />} />
            <Route path="settings" element={<PatientSettingsPage />} />
            {/* Daily Log / Glucose Trends / Medications / Badges — backend
                endpoints already exist and work, but the frontend screens
                for these were never actually built (only this Dashboard
                placeholder exists). Real gap, not in this round's scope
                (Insulin Records / Settings / Appointments / Activity) —
                worth doing next given the backend is just sitting ready. */}
          </Route>

          {/* Doctor dashboard group */}
          <Route
            path="/doctor"
            element={
              <ProtectedRoute allowedRoles={["DOCTOR", "HOSPITAL_ADMIN"]}>
                <AppShell title="Dashboard" />
              </ProtectedRoute>
            }
          >
            <Route index element={<DoctorDashboardPlaceholder />} />
            <Route path="patients" element={<PatientsListPage />} />
            <Route path="patients/:patientId" element={<GlucoseMonitorPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="help" element={<HelpSupportPage />} />
          </Route>

          {/* Admin dashboard group */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["HOSPITAL_ADMIN", "SUPER_ADMIN"]}>
                <AppShell title="Dashboard" />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="hospitals" element={<AdminHospitalsPage />} />
            <Route path="doctors" element={<PlaceholderPage />} />
            <Route path="patients" element={<PlaceholderPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="support-tickets" element={<AdminSupportTicketsPage />} />
            <Route path="settings" element={<PlaceholderPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
    </LanguageProvider>
  );
}
