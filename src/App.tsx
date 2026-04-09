import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { LandingPage } from './pages/LandingPage'
import { NL2VISPage } from './pages/NL2VISPage'
import { ReportGenPage } from './pages/ReportGenPage'
import { PBIRGenPage } from './pages/PBIRGenPage'
import { DashboardPage } from './pages/DashboardPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/nl2vis" element={<NL2VISPage />} />
        <Route path="/report-gen" element={<ReportGenPage />} />
        <Route path="/pbi-export" element={<PBIRGenPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Route>
    </Routes>
  )
}
