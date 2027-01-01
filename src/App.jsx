import React, { useEffect, useState } from "react";
import {
  analyzeRequest,
  checkLoopholes,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  loginUser,
  registerUser,
  resolvePoint,
  runDeliveryCheck,
  updateProject
} from "./api/client.js";
import {
  buildInitialChecklist,
  makeLocalId,
  syncBriefFromPoints
} from "./utils/briefHelpers.js";
import Navbar from "./components/Navbar.jsx";
import RequestInput from "./components/RequestInput.jsx";
import ReviewSplitView from "./components/ReviewSplitView.jsx";
import EditableBriefView from "./components/EditableBriefView.jsx";
import QuestionsView from "./components/QuestionsView.jsx";
import LoopholeView from "./components/LoopholeView.jsx";
import AnswersView from "./components/AnswersView.jsx";
import AuthModal from "./components/AuthModal.jsx";
import ProjectsDrawer from "./components/ProjectsDrawer.jsx";
import DeliveryCheckView from "./components/DeliveryCheckView.jsx";

const TOKEN_STORAGE_KEY = "briefready_token";
const EMAIL_STORAGE_KEY = "briefready_email";

const TABS = [
  { id: "review", label: "1. Review" },
  { id: "brief", label: "2. Editable Brief" },
  { id: "questions", label: "3. Questions" },
  { id: "loopholes", label: "4. Test This Brief" },
  { id: "answers", label: "5. Answers" },
  { id: "delivery", label: "6. Delivery Check" }
];

export default function App() {
  // Auth state
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ""
  );
  const [userEmail, setUserEmail] = useState(
    () => localStorage.getItem(EMAIL_STORAGE_KEY) || ""
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState("");

  // Projects state
  const [projectsDrawerOpen, setProjectsDrawerOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [currentProjectTitle, setCurrentProjectTitle] = useState("");
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [projectError, setProjectError] = useState("");

  // Core workspace state (stored in project.data)
  const [requestText, setRequestText] = useState("");
  const [points, setPoints] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loopholes, setLoopholes] = useState([]);
  const [answers, setAnswers] = useState({});
  const [brief, setBrief] = useState({ sections: [], additionalNotes: "" });
  const [checklist, setChecklist] = useState([]);
  const [delivery, setDelivery] = useState({
    items: [],
    notes: "",
    images: [],
    results: []
  });

  // UI & async state
  const [activeTab, setActiveTab] = useState("review");
  const [selectedPointId, setSelectedPointId] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTestingLoopholes, setIsTestingLoopholes] = useState(false);
  const [resolvingPointId, setResolvingPointId] = useState(null);
  const [isCheckingDelivery, setIsCheckingDelivery] = useState(false);
  const [globalError, setGlobalError] = useState("");

  const isLoggedIn = Boolean(token);
  const hasWorkspaceData =
    points.length > 0 ||
    questions.length > 0 ||
    Boolean(currentProjectId);

  useEffect(() => {
    if (!token) {
      setProjects([]);
      return;
    }
    refreshProjectsList(token);
  }, [token]);

  async function refreshProjectsList(activeToken) {
    setIsLoadingProjects(true);
    setProjectError("");
    try {
      const list = await listProjects(activeToken);
      setProjects(Array.isArray(list) ? list : []);
    } catch (err) {
      setProjectError(err.message || "Failed to load projects.");
    } finally {
      setIsLoadingProjects(false);
    }
  }

  function buildProjectDataPayload() {
    return {
      request: requestText,
      points,
      questions,
      loopholes,
      answers,
      brief,
      checklist,
      delivery: { ...delivery, images: [] }
    };
  }

  // Screen 1: POST /analyze
  async function handleAnalyze() {
    setGlobalError("");
    setIsAnalyzing(true);
    try {
      const res = await analyzeRequest(requestText);
      const nextPoints = Array.isArray(res?.points) ? res.points : [];
      const nextQuestions = (Array.isArray(res?.questions) ? res.questions : [])
        .map((q) => ({ ...q, selected: true }))
        .sort((a, b) => Number(a.priority || 999) - Number(b.priority || 999));

      const nextChecklist = buildInitialChecklist(nextPoints);
      const nextBrief = syncBriefFromPoints(nextPoints, {}, null);

      setCurrentProjectId(null);
      setCurrentProjectTitle("");
      setPoints(nextPoints);
      setQuestions(nextQuestions);
      setLoopholes([]);
      setAnswers({});
      setChecklist(nextChecklist);
      setBrief(nextBrief);
      setDelivery({
        items: [],
        notes: "",
        images: [],
        results: []
      });
      setSelectedPointId(nextPoints[0]?.id || null);
      setActiveTab("review");
    } catch (err) {
      setGlobalError(err.message || "Analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  // Screen 5: POST /loophole
  async function handleTestBrief() {
    setGlobalError("");
    setIsTestingLoopholes(true);
    try {
      const res = await checkLoopholes(requestText, points);
      setLoopholes(Array.isArray(res?.loopholes) ? res.loopholes : []);
    } catch (err) {
      setGlobalError(err.message || "Loophole check failed.");
    } finally {
      setIsTestingLoopholes(false);
    }
  }

  // Screen 6: POST /resolve
  async function handleResolvePoint(point, answerText) {
    setGlobalError("");
    setResolvingPointId(point.id);
    try {
      const res = await resolvePoint(point, answerText);
      const doneWhenLine = res?.done_when || `${point.area}: ${answerText}`;

      const updatedPoints = points.map((p) =>
        p.id === point.id
          ? { ...p, label: "Confirmed", statement: `${p.area}: ${answerText}` }
          : p
      );
      const updatedAnswers = {
        ...answers,
        [point.id]: answerText
      };
      const updatedChecklist = [
        ...checklist,
        {
          id: makeLocalId("chk"),
          text: doneWhenLine,
          done: false,
          pointId: point.id
        }
      ];
      const updatedBrief = syncBriefFromPoints(
        updatedPoints,
        updatedAnswers,
        brief
      );

      setQuestions((prev) =>
        prev.map((q) => (q.point_id === point.id ? { ...q, selected: false } : q))
      );
      setPoints(updatedPoints);
      setAnswers(updatedAnswers);
      setChecklist(updatedChecklist);
      setBrief(updatedBrief);
    } catch (err) {
      setGlobalError(err.message || "Could not resolve point.");
    } finally {
      setResolvingPointId(null);
    }
  }

  function handleUpdateKeptAnswer(pointId, nextAnswer) {
    const updatedAnswers = {
      ...answers,
      [pointId]: nextAnswer
    };
    const updatedPoints = points.map((p) =>
      p.id === pointId ? { ...p, statement: `${p.area}: ${nextAnswer}` } : p
    );
    setPoints(updatedPoints);
    setAnswers(updatedAnswers);
    setBrief(syncBriefFromPoints(updatedPoints, updatedAnswers, brief));
  }

  function handleEditChecklistItem(itemId, nextText) {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, text: nextText } : item
      )
    );
  }

  function handleResetBriefFromConfirmed() {
    const clearedEdits = {
      ...brief,
      sections: (brief.sections || []).map((s) => ({ ...s, userEdited: false }))
    };
    setBrief(syncBriefFromPoints(points, answers, clearedEdits));
  }

  // Screen 7: Auth handlers
  async function handleAuthenticate(mode, email, password) {
    setAuthError("");
    setIsAuthenticating(true);
    try {
      const res =
        mode === "register"
          ? await registerUser(email, password)
          : await loginUser(email, password);

      if (!res?.token) {
        throw new Error("No authentication token returned.");
      }

      localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
      localStorage.setItem(EMAIL_STORAGE_KEY, email);
      setToken(res.token);
      setUserEmail(email);
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err.message || "Authentication failed.");
    } finally {
      setIsAuthenticating(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(EMAIL_STORAGE_KEY);
    setToken("");
    setUserEmail("");
    setCurrentProjectId(null);
    setCurrentProjectTitle("");
  }

  // Screen 7: Projects CRUD
  async function handleCreateNewSave(title) {
    if (!token) return;
    setProjectError("");
    setIsLoadingProjects(true);
    try {
      const created = await createProject(
        token,
        title,
        buildProjectDataPayload()
      );
      setCurrentProjectId(created.id);
      setCurrentProjectTitle(created.title);
      await refreshProjectsList(token);
    } catch (err) {
      setProjectError(err.message || "Failed to save project.");
    } finally {
      setIsLoadingProjects(false);
    }
  }

  async function handleOverwriteSave() {
    if (!token || !currentProjectId) return;
    setProjectError("");
    setGlobalError("");
    setIsLoadingProjects(true);
    try {
      const updated = await updateProject(
        token,
        currentProjectId,
        currentProjectTitle,
        buildProjectDataPayload()
      );
      setCurrentProjectTitle(updated.title);
      await refreshProjectsList(token);
    } catch (err) {
      const msg = err.message || "Failed to save project.";
      setProjectError(msg);
      setGlobalError(msg);
    } finally {
      setIsLoadingProjects(false);
    }
  }

  async function handleOpenProject(id) {
    if (!token) return;
    setProjectError("");
    setGlobalError("");
    setIsLoadingProjects(true);
    try {
      const loaded = await getProject(token, id);
      const d = loaded?.data || {};
      const loadedPoints = Array.isArray(d.points) ? d.points : [];
      const loadedAnswers =
        d.answers && typeof d.answers === "object" ? d.answers : {};
      const loadedChecklist = Array.isArray(d.checklist) ? d.checklist : [];

      setCurrentProjectId(loaded.id);
      setCurrentProjectTitle(loaded.title);
      setRequestText(typeof d.request === "string" ? d.request : "");
      setPoints(loadedPoints);
      setQuestions(Array.isArray(d.questions) ? d.questions : []);
      setLoopholes(Array.isArray(d.loopholes) ? d.loopholes : []);
      setAnswers(loadedAnswers);
      setChecklist(loadedChecklist);
      setBrief(
        d.brief && Array.isArray(d.brief.sections)
          ? d.brief
          : syncBriefFromPoints(loadedPoints, loadedAnswers, null)
      );
      setDelivery(
        d.delivery && typeof d.delivery === "object"
          ? {
              items: Array.isArray(d.delivery.items) ? d.delivery.items : [],
              notes: d.delivery.notes || "",
              images: Array.isArray(d.delivery.images) ? d.delivery.images : [],
              results: Array.isArray(d.delivery.results)
                ? d.delivery.results
                : []
            }
          : { items: [], notes: "", images: [], results: [] }
      );
      setSelectedPointId(loadedPoints[0]?.id || null);
      setProjectsDrawerOpen(false);
      setActiveTab("review");
    } catch (err) {
      setProjectError(err.message || "Failed to open project.");
    } finally {
      setIsLoadingProjects(false);
    }
  }

  async function handleRenameProject(id, newTitle) {
    if (!token) return;
    setProjectError("");
    setIsLoadingProjects(true);
    try {
      const existing = await getProject(token, id);
      const updated = await updateProject(
        token,
        id,
        newTitle,
        existing?.data || {}
      );
      if (id === currentProjectId) {
        setCurrentProjectTitle(updated.title);
      }
      await refreshProjectsList(token);
    } catch (err) {
      setProjectError(err.message || "Failed to rename project.");
    } finally {
      setIsLoadingProjects(false);
    }
  }

  async function handleDeleteProject(id) {
    if (!token) return;
    setProjectError("");
    setIsLoadingProjects(true);
    try {
      await deleteProject(token, id);
      if (id === currentProjectId) {
        setCurrentProjectId(null);
        setCurrentProjectTitle("");
      }
      await refreshProjectsList(token);
    } catch (err) {
      setProjectError(err.message || "Failed to delete project.");
    } finally {
      setIsLoadingProjects(false);
    }
  }

  // Screen 8: POST /delivery-check
  async function handleRunDeliveryCheck(items, notes, images) {
    if (!token) return;
    setGlobalError("");
    setIsCheckingDelivery(true);
    try {
      const res = await runDeliveryCheck(token, items, notes, images);
      setDelivery({
        items,
        notes,
        images,
        results: Array.isArray(res?.results) ? res.results : []
      });
    } catch (err) {
      setGlobalError(err.message || "Delivery check failed.");
    } finally {
      setIsCheckingDelivery(false);
    }
  }

  return (
    <div className="app-shell">
      <Navbar
        userEmail={userEmail}
        isLoggedIn={isLoggedIn}
        currentProjectTitle={currentProjectTitle}
        isSavingProject={isLoadingProjects}
        onOpenProjects={() => {
          setProjectError("");
          setProjectsDrawerOpen(true);
          if (token) refreshProjectsList(token);
        }}
        onQuickSave={handleOverwriteSave}
        onOpenAuth={() => {
          setAuthError("");
          setAuthModalOpen(true);
        }}
        onLogout={handleLogout}
      />

      <main className="main-container">
        {globalError && (
          <div className="alert-error" role="alert">
            <span>{globalError}</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setGlobalError("")}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Screen 1: Main Request Input */}
        <RequestInput
          requestText={requestText}
          onChangeRequest={setRequestText}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          hasAnalysis={hasWorkspaceData}
        />

        {/* Shimmering Grey Skeleton Placeholder while Analysing */}
        {isAnalyzing && (
          <div className="analysis-skeleton" aria-busy="true" aria-label="Analysing request">
            <div className="tabs-bar">
              {TABS.map((tab) => (
                <span key={tab.id} className="skeleton-tab" />
              ))}
            </div>

            <div className="split-grid">
              <section className="card">
                <div className="section-header">
                  <div style={{ width: "100%" }}>
                    <div className="skeleton-line short" style={{ height: "18px" }} />
                    <div className="skeleton-line medium" />
                  </div>
                </div>
                <div className="source-box">
                  <div className="skeleton-line full" />
                  <div className="skeleton-line wide" />
                  <div className="skeleton-line medium" />
                  <div className="skeleton-line full" />
                  <div className="skeleton-line short" />
                  <div className="skeleton-line wide" />
                  <div className="skeleton-line medium" />
                </div>
              </section>

              <section className="card">
                <div className="section-header">
                  <div style={{ width: "100%" }}>
                    <div className="skeleton-line short" style={{ height: "18px" }} />
                    <div className="skeleton-line medium" />
                  </div>
                </div>
                <div className="points-column">
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className="skeleton-card">
                      <div className="skeleton-header-row">
                        <span className="skeleton-pill" />
                        <span className="skeleton-pill" style={{ width: "68px" }} />
                      </div>
                      <div className="skeleton-line wide" />
                      <div className="skeleton-line medium" style={{ marginBottom: 0 }} />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Workspace Navigation & Screens 2–6, 8 */}
        {!isAnalyzing && hasWorkspaceData && (
          <div className="analysis-reveal">
            <nav className="tabs-bar" aria-label="Workspace views">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`tab-btn${activeTab === tab.id ? " active" : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {activeTab === "review" && (
              <ReviewSplitView
                requestText={requestText}
                points={points}
                selectedPointId={selectedPointId}
                onSelectPoint={setSelectedPointId}
              />
            )}

            {activeTab === "brief" && (
              <EditableBriefView
                brief={brief}
                checklist={checklist}
                onChangeBrief={setBrief}
                onResetBriefFromConfirmed={handleResetBriefFromConfirmed}
                onChangeChecklist={setChecklist}
              />
            )}

            {activeTab === "questions" && (
              <QuestionsView
                questions={questions}
                points={points}
                onChangeQuestions={setQuestions}
              />
            )}

            {activeTab === "loopholes" && (
              <LoopholeView
                loopholes={loopholes}
                isTestingLoopholes={isTestingLoopholes}
                onTestBrief={handleTestBrief}
              />
            )}

            {activeTab === "answers" && (
              <AnswersView
                points={points}
                answers={answers}
                checklist={checklist}
                resolvingPointId={resolvingPointId}
                onResolvePoint={handleResolvePoint}
                onUpdateKeptAnswer={handleUpdateKeptAnswer}
                onEditChecklistItem={handleEditChecklistItem}
              />
            )}

            {activeTab === "delivery" && (
              <DeliveryCheckView
                isLoggedIn={isLoggedIn}
                currentProjectId={currentProjectId}
                checklist={checklist}
                delivery={delivery}
                isCheckingDelivery={isCheckingDelivery}
                onOpenAuth={() => setAuthModalOpen(true)}
                onOpenProjects={() => setProjectsDrawerOpen(true)}
                onChangeDelivery={setDelivery}
                onRunDeliveryCheck={handleRunDeliveryCheck}
              />
            )}
          </div>
        )}
      </main>

      {/* Screen 7: Login / Register & My Projects */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticate={handleAuthenticate}
        isSubmitting={isAuthenticating}
        authError={authError}
      />

      <ProjectsDrawer
        isOpen={projectsDrawerOpen}
        isLoggedIn={isLoggedIn}
        projects={projects}
        currentProjectId={currentProjectId}
        currentProjectTitle={currentProjectTitle}
        isLoadingProjects={isLoadingProjects}
        projectError={projectError}
        onClose={() => setProjectsDrawerOpen(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onCreateNewSave={handleCreateNewSave}
        onOverwriteSave={handleOverwriteSave}
        onOpenProject={handleOpenProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
      />
    </div>
  );
}
