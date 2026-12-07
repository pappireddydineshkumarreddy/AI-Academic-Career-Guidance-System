import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { catalogApi, studentApi } from './api/http';
import AcademicGuidancePage from './components/AcademicGuidancePage';
import AdminPage from './components/AdminPage';
import ApplicationsPage from './components/ApplicationsPage';
import AuthView from './components/AuthView';
import CareerComparisonPage from './components/CareerComparisonPage';
import CareerDomainsPage from './components/CareerDomainsPage';
import CollegesPage from './components/CollegesPage';
import CounselorPage from './components/CounselorPage';
import CourseComparisonPage from './components/CourseComparisonPage';
import CoursesPage from './components/CoursesPage';
import DeadlineRemindersPage from './components/DeadlineRemindersPage';
import EntranceExamsPage from './components/EntranceExamsPage';
import Layout from './components/Layout';
import OverviewPage from './components/OverviewPage';
import PredictionWizardPage from './components/PredictionWizardPage';
import ProfilePage from './components/ProfilePage';
import ProjectsInternshipsPage from './components/ProjectsInternshipsPage';
import ResumeAndInterviewPage from './components/ResumeAndInterviewPage';
import RoadmapPage from './components/RoadmapPage';
import SavedItemsPage from './components/SavedItemsPage';
import ScholarshipsAndFinancePage from './components/ScholarshipsAndFinancePage';
import SkillGapPage from './components/SkillGapPage';
import SupportPage from './components/SupportPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import type {
  AcademicStreamInfo,
  CareerDomain,
  College,
  ModelMetadata,
  PredictionRecord,
  Roadmap,
  SavedItem,
  StudentProfile
} from './types';

function WorkspaceRoutes() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [collegeSearch, setCollegeSearch] = useState('');
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [careers, setCareers] = useState<CareerDomain[]>([]);
  const [streams, setStreams] = useState<Record<string, AcademicStreamInfo>>({});
  const [modelMeta, setModelMeta] = useState<ModelMetadata | null>(null);
  const [kareCollege, setKareCollege] = useState<College | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [careerRes, modelRes, colRes] = await Promise.all([
        catalogApi.careers(),
        catalogApi.modelInfo(),
        catalogApi.colleges({ q: 'Kalasalingam', limit: 1 })
      ]);
      setCareers(careerRes.careers);
      setStreams(careerRes.streams);
      setModelMeta(modelRes.model);
      setKareCollege(colRes.colleges[0] || null);

      if (user && user.role === 'student') {
        const [profRes, predRes, rmRes, savedRes] = await Promise.all([
          studentApi.getProfile(),
          studentApi.predictions(),
          studentApi.roadmaps(),
          studentApi.saved()
        ]);
        setProfile(profRes.profile);
        setPredictions(predRes.predictions);
        setRoadmaps(rmRes.roadmaps);
        setSavedItems(savedRes.saved);
      } else {
        setProfile(null);
        setPredictions([]);
        setRoadmaps([]);
        setSavedItems([]);
      }
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to CareerAI backend.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const latestPrediction = predictions[0] || null;

  const handleGenerateRoadmap = async (careerSlug: string) => {
    if (!user) {
      showToast('Please sign in to save and track your 7-stage roadmap.');
      navigate('/login');
      return;
    }
    const res = await studentApi.createRoadmap(careerSlug);
    setRoadmaps(res.roadmaps);
    showToast('7-Stage Career Roadmap created!');
    navigate('/roadmap');
  };

  const handleToggleStage = async (stageId: number, completed: boolean) => {
    const res = await studentApi.toggleStage(stageId, completed);
    setRoadmaps(res.roadmaps);
  };

  const handleDeleteRoadmap = async (roadmapId: number) => {
    const res = await studentApi.deleteRoadmap(roadmapId);
    setRoadmaps(res.roadmaps);
    showToast('Roadmap removed.');
  };

  const handleToggleSaved = async (itemType: 'career' | 'college' | 'course', itemId: string, notes = '') => {
    if (!user) {
      showToast('Please sign in to bookmark colleges and courses.');
      navigate('/login');
      return;
    }
    const res = await studentApi.toggleSaved(itemType, itemId, notes);
    setSavedItems(res.saved);
    showToast(res.action === 'saved' ? 'Saved to your guidance bookmarks.' : 'Removed from saved items.');
  };

  const handleSaveProfile = async (payload: Partial<StudentProfile>) => {
    const res = await studentApi.updateProfile(payload);
    setProfile(res.profile);
    showToast('Academic profile updated.');
  };

  return (
    <Layout collegeSearch={collegeSearch} onCollegeSearch={setCollegeSearch}>
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold shadow-2xl">
          {toast}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">Loading CareerAI intelligence workspace...</div>
      ) : loadError ? (
        <div className="p-8 max-w-xl mx-auto mt-10 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-200">{loadError}</p>
          <button
            type="button"
            onClick={loadWorkspace}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <Routes>
          <Route
            path="/overview"
            element={
              <OverviewPage
                profile={profile}
                latestPrediction={latestPrediction}
                careers={careers}
                streams={streams}
                modelMeta={modelMeta}
                roadmaps={roadmaps}
                savedItems={savedItems}
              />
            }
          />
          <Route
            path="/prediction"
            element={
              <PredictionWizardPage
                profile={profile}
                careers={careers}
                latestPrediction={latestPrediction}
                modelMeta={modelMeta}
                kareCollege={kareCollege}
                onPredictionComplete={(pred) => {
                  setPredictions((prev) => [pred, ...prev]);
                  showToast('Random Forest prediction complete!');
                }}
                onGenerateRoadmap={handleGenerateRoadmap}
              />
            }
          />
          <Route
            path="/guidance"
            element={
              <AcademicGuidancePage
                streams={streams}
                careers={careers}
                onGenerateRoadmap={handleGenerateRoadmap}
              />
            }
          />
          <Route
            path="/courses"
            element={
              <CoursesPage
                savedItems={savedItems}
                onToggleSaved={handleToggleSaved}
                onGenerateRoadmap={handleGenerateRoadmap}
              />
            }
          />
          <Route
            path="/course-comparison"
            element={
              <CourseComparisonPage
                savedItems={savedItems}
                onToggleSaved={handleToggleSaved}
                onGenerateRoadmap={handleGenerateRoadmap}
              />
            }
          />
          <Route
            path="/projects-internships"
            element={<ProjectsInternshipsPage onNotify={showToast} />}
          />
          <Route
            path="/exams"
            element={<EntranceExamsPage profile={profile} onNotify={showToast} />}
          />
          <Route
            path="/scholarships"
            element={<ScholarshipsAndFinancePage profile={profile} onNotify={showToast} />}
          />
          <Route
            path="/colleges"
            element={
              <CollegesPage
                initialSearch={collegeSearch}
                savedItems={savedItems}
                onToggleSaved={handleToggleSaved}
                onTrackNotice={showToast}
              />
            }
          />
          <Route path="/counselor" element={<CounselorPage />} />
          <Route
            path="/skillgap"
            element={<SkillGapPage latestPrediction={latestPrediction} onGenerateRoadmap={handleGenerateRoadmap} />}
          />
          <Route
            path="/roadmap"
            element={
              <RoadmapPage
                roadmaps={roadmaps}
                careers={careers}
                onCreateRoadmap={handleGenerateRoadmap}
                onToggleStage={handleToggleStage}
                onDeleteRoadmap={handleDeleteRoadmap}
              />
            }
          />
          <Route path="/comparison" element={<CareerComparisonPage careers={careers} />} />
          <Route path="/careers" element={<CareerDomainsPage careers={careers} onGenerateRoadmap={handleGenerateRoadmap} />} />
          <Route path="/careers/:slug" element={<CareerDomainsPage careers={careers} onGenerateRoadmap={handleGenerateRoadmap} />} />

          {/* Authenticated-only routes */}
          <Route
            path="/resume-interview"
            element={user ? <ResumeAndInterviewPage careers={careers} onNotify={showToast} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/applications"
            element={user ? <ApplicationsPage onNotify={showToast} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/deadlines"
            element={user ? <DeadlineRemindersPage onNotify={showToast} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/profile"
            element={user ? <ProfilePage profile={profile} onSaveProfile={handleSaveProfile} /> : <Navigate to="/login" replace />}
          />
          <Route
            path="/saved"
            element={
              user ? (
                <SavedItemsPage
                  savedItems={savedItems}
                  predictions={predictions}
                  onRemoveSaved={(t, id) => handleToggleSaved(t, id)}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="/support" element={user ? <SupportPage /> : <Navigate to="/login" replace />} />
          <Route
            path="/admin"
            element={
              user?.role === 'admin' ? (
                <AdminPage />
              ) : user ? (
                <Navigate to="/overview" replace />
              ) : (
                <Navigate to="/login?portal=admin" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      )}
    </Layout>
  );
}

function RootRouter() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#06081a] text-slate-400 flex items-center justify-center text-sm">
        Connecting to CareerAI...
      </div>
    );
  }
  return (
    <Routes>
      <Route
        path="/"
        element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/overview'} replace /> : <AuthView />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/overview'} replace /> : <AuthView />}
      />
      <Route path="/*" element={<WorkspaceRoutes />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RootRouter />
      </AuthProvider>
    </BrowserRouter>
  );
}
