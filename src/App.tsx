// ─────────────────────────────────────────────────────────────────────────────
// App — root router
//
// For the mock development phase, the calendar route wires directly to
// MOCK_* data. Replace with real TanStack Query hooks once backend is live.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './features/auth/ProtectedRoute'
import { LoginPage } from './features/auth/LoginPage'
import { ProjectListPage } from './features/projects/ProjectListPage'
import { CalendarPageMock } from './features/calendar/CalendarPageMock'
import { NewProjectWizard } from './features/setup/NewProjectWizard'
import { ProjectSetupPage } from './features/setup/ProjectSetupPage'

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/projects" element={<ProjectListPage />} />
        <Route path="/projects/new" element={<NewProjectWizard />} />
        <Route path="/projects/:projectId/setup" element={<ProjectSetupPage />} />
        <Route
          path="/projects/:projectId/calendar"
          element={<CalendarPageMock />}
        />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/projects" replace />} />
    </Routes>
  )
}
