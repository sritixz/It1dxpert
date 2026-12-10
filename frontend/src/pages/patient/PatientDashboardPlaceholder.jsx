import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Droplet, Syringe, UtensilsCrossed, Footprints, Flame, Award, 
  Plus, Check, X, Loader2, ChevronRight, AlertCircle, Sparkles, Upload, Calendar, FileText,
  TrendingUp, TrendingDown, Minus, Target
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../../components/ui/Card.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { 
  fetchDailyLog, 
  logGlucose, 
  logMeal, 
  logInsulin, 
  logActivity,
  fetchGamificationStatus,
  fetchPatient7DayReport
} from "../../api/patient.api.js";
import { extractLogsFromDocument, analyzeMealText } from "../../api/ai.api.js";
import { exportReportToPdf } from "../../utils/pdfExport.js";

export function PatientDashboardPlaceholder() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const [dailyLog, setDailyLog] = useState(null);
  const [gamification, setGamification] = useState(null);
  const [sevenDayReport, setSevenDayReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Quick Log Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeLogType, setActiveLogType] = useState("glucose"); // 'glucose' | 'insulin' | 'meal' | 'activity' | 'ai-scan'
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");

  // AI Document Scanner States
  const [aiFile, setAiFile] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedLogs, setScannedLogs] = useState([]);
  const [isManualGrid, setIsManualGrid] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPdf = async () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Could not open report window. Please allow popups for this website.");
      return;
    }
    setIsExporting(true);
    try {
      const data = await fetchPatient7DayReport();
      exportReportToPdf(data, printWindow);
    } catch (err) {
      printWindow.close();
      console.error("Failed to export PDF:", err);
      alert("Failed to generate PDF report. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // Form states
  const [glucoseValue, setGlucoseValue] = useState("");
  const [glucoseContext, setGlucoseContext] = useState("Pre-Meal");

  const [carbValue, setCarbValue] = useState("");
  const [mealType, setMealType] = useState("Breakfast");
  const [mealNotes, setMealNotes] = useState("");
  const [isEstimatingCarbs, setIsEstimatingCarbs] = useState(false);

  const handleDescriptionBlur = async () => {
    if (!mealNotes || mealNotes.trim().length < 3) return;
    setIsEstimatingCarbs(true);
    try {
      const result = await analyzeMealText(mealNotes);
      if (result && result.carbs !== undefined) {
        setCarbValue(result.carbs.toString());
      }
    } catch (err) {
      console.error("Auto carb calculation failed:", err);
    } finally {
      setIsEstimatingCarbs(false);
    }
  };

  const [insulinUnits, setInsulinUnits] = useState("");
  const [insulinType, setInsulinType] = useState("Lispro (Meal Time)");
  const [customInsulinType, setCustomInsulinType] = useState("");
  const [insulinReason, setInsulinReason] = useState("Meal Bolus");

  const [activityMins, setActivityMins] = useState("");
  const [activityType, setActivityType] = useState("Walking");

  const getTodayDateStr = () => {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - (offset * 60 * 1000));
    return local.toISOString().slice(0, 10);
  };

  const getTodayTimeStr = () => {
    const d = new Date();
    const hrs = String(d.getHours()).padStart(2, "0");
    const mins = String(d.getMinutes()).padStart(2, "0");
    return `${hrs}:${mins}`;
  };

  const [logDate, setLogDate] = useState(getTodayDateStr());
  const [logTimeMode, setLogTimeMode] = useState("current"); // 'current' | 'custom'
  const [customLogTime, setCustomLogTime] = useState(getTodayTimeStr());

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const todayStr = getTodayDateStr();
      const [logRes, gamRes, reportRes] = await Promise.all([
        fetchDailyLog(todayStr),
        fetchGamificationStatus(),
        fetchPatient7DayReport()
      ]);
      setDailyLog(logRes);
      setGamification(gamRes);
      setSevenDayReport(reportRes);
    } catch (err) {
      console.error("Error loading dashboard data:", err);
      setError("Failed to load today's dashboard metrics.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openLogModal = (type) => {
    setActiveLogType(type);
    setLogDate(getTodayDateStr());
    setLogTimeMode("current");
    setCustomLogTime(getTodayTimeStr());
    setSubmitError("");
    setSubmitSuccess("");
    setIsModalOpen(true);
  };

  const closeLogModal = () => {
    setIsModalOpen(false);
    // Reset values
    setGlucoseValue("");
    setCarbValue("");
    setMealNotes("");
    setInsulinUnits("");
    setActivityMins("");
    setLogDate(getTodayDateStr());
    setLogTimeMode("current");
    setCustomLogTime(getTodayTimeStr());

    // Reset AI Scanner values
    setAiFile(null);
    setIsScanning(false);
    setScannedLogs([]);
    setIsManualGrid(false);
    setCustomInsulinType("");
    setIsEstimatingCarbs(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");

    try {
      let finalDate;
      const [yr, mo, dy] = logDate.split("-").map(Number);
      if (logTimeMode === "current") {
        const d = new Date();
        finalDate = new Date(yr, mo - 1, dy, d.getHours(), d.getMinutes(), d.getSeconds());
      } else {
        const [hrs, mins] = customLogTime.split(":").map(Number);
        finalDate = new Date(yr, mo - 1, dy, hrs, mins, 0);
      }
      const loggedAt = finalDate.toISOString();

      if (activeLogType === "glucose") {
        const val = parseFloat(glucoseValue);
        if (isNaN(val) || val <= 0) throw new Error("Glucose value must be a positive number.");
        await logGlucose({ value: val, context: glucoseContext, loggedAt });
      } else if (activeLogType === "meal") {
        const carbs = parseFloat(carbValue);
        if (isNaN(carbs) || carbs < 0) throw new Error("Carb intake must be a positive number.");
        await logMeal({ carbs, mealType, notes: mealNotes || undefined, loggedAt });
      } else if (activeLogType === "insulin") {
        const units = parseFloat(insulinUnits);
        if (isNaN(units) || units <= 0) throw new Error("Insulin units must be a positive number.");
        const finalInsulinType = (insulinType === "Other Metals" || insulinType === "Other Meds")
          ? customInsulinType.trim() || insulinType
          : insulinType;
        await logInsulin({ units, insulinType: finalInsulinType, reason: insulinReason, loggedAt });
      } else if (activeLogType === "activity") {
        const duration = parseInt(activityMins);
        if (isNaN(duration) || duration <= 0) throw new Error("Activity duration must be a positive integer.");
        await logActivity({ durationMins: duration, activityType, loggedAt });
      }

      setSubmitSuccess("Logged successfully!");
      setTimeout(() => {
        closeLogModal();
        loadData();
      }, 1000);
    } catch (err) {
      console.error("Error logging entry:", err);
      setSubmitError(err.message || err.response?.data?.message || "Failed to log entry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiUploadChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAiFile(file);
    setIsScanning(true);
    setSubmitError("");
    setSubmitSuccess("");

    try {
      const data = await extractLogsFromDocument(file);
      if (data && data.extractedLogs && data.extractedLogs.length > 0) {
        const logsWithSelection = data.extractedLogs.map(log => ({
          ...log,
          selected: true
        }));
        setScannedLogs(logsWithSelection);
      } else {
        setScannedLogs([]);
        setSubmitError("We couldn't identify any logs in the document. Try a clearer image or use the manual grid.");
        setIsManualGrid(true);
      }
    } catch (err) {
      console.error("AI log extraction failed:", err);
      setSubmitError(err.response?.data?.message || "AI failed to scan this document. Try manual grid logging.");
      setIsManualGrid(true);
      setScannedLogs([
        {
          type: "glucose",
          value: 120,
          context: "Pre-Meal",
          selected: true,
          loggedAt: new Date().toISOString()
        }
      ]);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSaveExtractedLogs = async () => {
    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");

    const logsToSave = scannedLogs.filter(log => log.selected);
    try {
      for (const log of logsToSave) {
        if (log.type === "glucose") {
          await logGlucose({
            value: log.value,
            context: log.context || "Other",
            loggedAt: log.loggedAt || undefined
          });
        } else if (log.type === "insulin") {
          const finalType = (log.insulinType === "Other Metals" || log.insulinType === "Other Meds")
            ? (log.customInsulinType?.trim() || log.insulinType)
            : (log.insulinType || "Glargine (Long Acting)");
          await logInsulin({
            units: log.value,
            insulinType: finalType,
            reason: log.reason || "Meal Bolus",
            loggedAt: log.loggedAt || undefined
          });
        } else if (log.type === "meal") {
          await logMeal({
            carbs: log.value,
            mealType: log.mealType || "Breakfast",
            notes: log.notes || undefined,
            loggedAt: log.loggedAt || undefined
          });
        }
      }

      setSubmitSuccess(`Logged ${logsToSave.length} items successfully!`);
      setTimeout(() => {
        closeLogModal();
        loadData();
      }, 1500);
    } catch (err) {
      console.error("Failed to save AI extracted logs:", err);
      setSubmitError(err.response?.data?.message || err.message || "Failed to save logs to diary.");
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to determine if patient is "New" or "Older"
  const isNewPatient = () => {
    const profile = user?.patientProfile;
    if (!profile) return true;
    
    if (profile.diagnosisDate) {
      const diagDate = new Date(profile.diagnosisDate);
      const daysSinceDiag = (new Date() - diagDate) / (1000 * 60 * 60 * 24);
      if (daysSinceDiag <= 90) return true;
    }
    
    if (profile.createdAt) {
      const createdDate = new Date(profile.createdAt);
      const daysSinceCreated = (new Date() - createdDate) / (1000 * 60 * 60 * 24);
      if (daysSinceCreated <= 30) return true;
    }
    
    return false;
  };

  const newPatient = isNewPatient();
  const glucoseTarget = newPatient ? 7 : 4;

  // Compute log completion checklist
  const hasGlucose = (dailyLog?.glucose?.length || 0) >= glucoseTarget;
  const hasInsulin = (dailyLog?.insulin?.length || 0) >= 4;
  const hasMeals = (dailyLog?.meals?.length || 0) >= 4;
  const hasActivity = (dailyLog?.activity?.length || 0) >= 4;

  const checklist = [
    { id: "glucose", name: t("patient.glucoseReading"), status: hasGlucose, count: dailyLog?.glucose?.length || 0, target: glucoseTarget, icon: Droplet, color: "text-primary bg-primary-light" },
    { id: "insulin", name: t("patient.insulinAdministered"), status: hasInsulin, count: dailyLog?.insulin?.length || 0, target: 4, icon: Syringe, color: "text-critical bg-critical-light" },
    { id: "meal", name: t("patient.mealCarbs"), status: hasMeals, count: dailyLog?.meals?.length || 0, target: 4, icon: UtensilsCrossed, color: "text-warning bg-warning-light" },
    { id: "activity", name: t("patient.physicalActivity"), status: hasActivity, count: dailyLog?.activity?.length || 0, target: 4, icon: Footprints, color: "text-success bg-success-light" }
  ];

  const totalLogs = Math.min(glucoseTarget, dailyLog?.glucose?.length || 0) +
                    Math.min(4, dailyLog?.insulin?.length || 0) +
                    Math.min(4, dailyLog?.meals?.length || 0) +
                    Math.min(4, dailyLog?.activity?.length || 0);

  const maxTotalLogs = glucoseTarget + 12; // glucoseTarget + 4 + 4 + 4
  const progressPercent = Math.round((totalLogs / maxTotalLogs) * 100);
  const loggedCount = checklist.filter((item) => item.status).length;

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  // Format today's display date
  const displayDateStr = new Date().toLocaleDateString(locale, {
    weekday: "long",
    month: "short",
    day: "numeric"
  });

  // Latest glucose helper
  const latestGlucose = dailyLog?.glucose?.length > 0 
    ? dailyLog.glucose[dailyLog.glucose.length - 1]
    : null;

  // Status colors helper for glucose
  const getGlucoseStatusStyles = (val) => {
    if (!val) return { color: "text-muted", bg: "bg-surface" };
    if (val <= 54 || val >= 250) return { color: "text-critical", bg: "bg-critical-light" };
    if (val < 70) return { color: "text-warning", bg: "bg-warning-light" };
    if (val > 180) return { color: "text-critical", bg: "bg-critical-light" };
    return { color: "text-success", bg: "bg-success-light" };
  };

  const glucoseStyles = getGlucoseStatusStyles(latestGlucose?.value);

  // Trend vs the previous glucose reading today (or most recent prior one)
  const previousGlucose = dailyLog?.glucose?.length > 1
    ? dailyLog.glucose[dailyLog.glucose.length - 2]
    : null;
  const glucoseTrend = latestGlucose && previousGlucose
    ? latestGlucose.value - previousGlucose.value
    : null;

  // 7-day Time-in-Range % (70-180 mg/dL), computed client-side from data
  // already fetched for the logbook grid below — no extra API call needed.
  const allWeekGlucose = sevenDayReport?.logs?.glucose || [];
  const inRangeCount = allWeekGlucose.filter(g => g.value >= 70 && g.value <= 180).length;
  const timeInRangePercent = allWeekGlucose.length > 0
    ? Math.round((inRangeCount / allWeekGlucose.length) * 100)
    : null;

  // --- Digital Notebook Logbook Table Helpers ---
  const LOG_TYPE_COLUMNS = [
    { type: "glucose", label: "Glucose", icon: Droplet, colorClass: "text-primary bg-primary-light border-primary/20" },
    { type: "insulin", label: "Insulin", icon: Syringe, colorClass: "text-critical bg-critical-light border-critical/20" },
    { type: "meal", label: "Meals", icon: UtensilsCrossed, colorClass: "text-warning bg-warning-light border-warning/20" },
    { type: "activity", label: "Activity", icon: Footprints, colorClass: "text-success bg-success-light border-success/20" },
  ];

  const getLast7Dates = () => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }
    return dates;
  };

  const getLogsForDate = (dateStr) => {
    const dateGlucose = (sevenDayReport?.logs?.glucose || []).filter(g => g.loggedAt.startsWith(dateStr));
    const dateInsulin = (sevenDayReport?.logs?.insulin || []).filter(i => i.loggedAt.startsWith(dateStr));
    const dateMeals = (sevenDayReport?.logs?.meals || []).filter(m => m.loggedAt.startsWith(dateStr));
    const dateActivity = (sevenDayReport?.logs?.activity || []).filter(a => a.loggedAt.startsWith(dateStr));
    return { glucose: dateGlucose, insulin: dateInsulin, meals: dateMeals, activity: dateActivity };
  };

  // Each entry keeps its own real loggedAt — nothing is snapped to a fixed
  // clock-time slot. Multiple readings on the same day for the same type
  // just render as multiple chips, sorted chronologically, each showing the
  // actual time it was logged. New entries appear here automatically the
  // next time sevenDayReport reloads (see loadData / handleSubmit).
  const groupLogsByType = (dateLogs) => {
    const sortByTime = (arr) => [...arr].sort((a, b) => new Date(a.loggedAt) - new Date(b.loggedAt));
    return {
      glucose: sortByTime(dateLogs.glucose || []),
      insulin: sortByTime(dateLogs.insulin || []),
      meal: sortByTime(dateLogs.meals || []),
      activity: sortByTime(dateLogs.activity || []),
    };
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. At-a-Glance Hero Banner — dark cocoa surface, teal-to-coral gradient border stroke */}
      <div className="rounded-2xl bg-gradient-to-br from-primary to-accent p-[1.5px] shadow-float">
        <div className="relative overflow-hidden rounded-2xl bg-surfaceInset p-6 lg:p-7">
          <div className="relative z-10 flex flex-col gap-6">
            {/* Greeting row */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-2xl font-black text-ink tracking-tight">
                    {t("patient.welcome")}{user?.patientProfile?.fullName ? `, ${user.patientProfile.fullName.split(" ")[0]}` : ""} 👋
                  </h2>
                  <span className="px-2.5 py-0.5 text-[9px] font-black tracking-wider uppercase rounded-full bg-primary-light text-primary border border-primary/30">
                    {newPatient ? t("patient.newPlan") : t("patient.maintenancePlan")}
                  </span>
                </div>
                <p className="font-body text-sm text-muted mt-1">
                  {t("patient.summaryFor")} <span className="font-semibold text-ink">{displayDateStr}</span>
                  {user?.patientProfile?.assignedDoctor && (
                    <> · Dr. {user.patientProfile.assignedDoctor.fullName}</>
                  )}
                </p>
              </div>

              <button 
                onClick={handleExportPdf}
                disabled={isExporting}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-body text-xs font-bold transition-all cursor-pointer disabled:opacity-50 self-start lg:self-center"
              >
                {isExporting ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                {isExporting ? t("common.generating") : t("common.export7DayPdf")}
              </button>
            </div>

            {/* At-a-Glance stat strip — the actual "patient at a glance" view */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Latest Glucose + trend */}
              <div className="bg-surface border border-border rounded-xl p-3.5">
                <div className="flex items-center gap-1.5 text-muted text-[10px] font-bold uppercase tracking-wide">
                  <Droplet size={12} /> {t("patient.latestGlucose")}
                </div>
                <div className="flex items-end gap-1.5 mt-1.5">
                  <span className="numeral text-2xl font-black text-ink">
                    {latestGlucose ? latestGlucose.value : "—"}
                  </span>
                  {latestGlucose && <span className="text-[10px] text-muted font-semibold mb-1">mg/dL</span>}
                  {glucoseTrend !== null && (
                    <span className={`flex items-center gap-0.5 text-[10px] font-bold mb-1 ${glucoseTrend > 0 ? "text-warning" : glucoseTrend < 0 ? "text-success" : "text-muted"}`}>
                      {glucoseTrend > 0 ? <TrendingUp size={11} /> : glucoseTrend < 0 ? <TrendingDown size={11} /> : <Minus size={11} />}
                      {Math.abs(glucoseTrend)}
                    </span>
                  )}
                </div>
              </div>

              {/* 7-Day Time in Range */}
              <div className="bg-surface border border-border rounded-xl p-3.5">
                <div className="flex items-center gap-1.5 text-muted text-[10px] font-bold uppercase tracking-wide">
                  <Target size={12} /> {t("patient.tir7d")}
                </div>
                <div className="flex items-end gap-1.5 mt-1.5">
                  <span className="numeral text-2xl font-black text-ink">
                    {timeInRangePercent !== null ? `${timeInRangePercent}%` : "—"}
                  </span>
                  <span className="text-[10px] text-muted font-semibold mb-1">70–180 mg/dL</span>
                </div>
              </div>

              {/* Streak */}
              <div className="bg-surface border border-border rounded-xl p-3.5">
                <div className="flex items-center gap-1.5 text-muted text-[10px] font-bold uppercase tracking-wide">
                  <Flame size={12} /> {t("patient.currentStreak")}
                </div>
                <div className="flex items-end gap-1.5 mt-1.5">
                  <span className="numeral text-2xl font-black text-ink">
                    {gamification?.streak?.currentStreak || 0}
                  </span>
                  <span className="text-[10px] text-muted font-semibold mb-1">{t("common.days")}</span>
                </div>
              </div>

              {/* Today's Progress ring */}
              <div className="bg-surface border border-border rounded-xl p-3.5 flex items-center gap-3">
                <div className="relative flex items-center justify-center h-11 w-11 shrink-0">
                  <svg className="w-11 h-11 transform -rotate-90">
                    <circle cx="22" cy="22" r={radius} className="stroke-border" strokeWidth="3.5" fill="transparent" />
                    <motion.circle
                      cx="22" cy="22" r={radius}
                      className="stroke-primary"
                      strokeWidth="3.5"
                      fill="transparent"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute font-display text-[10px] font-black text-ink">{progressPercent}%</span>
                </div>
                <div>
                  <div className="text-muted text-[10px] font-bold uppercase tracking-wide">{t("patient.todaysProgress")}</div>
                  <div className="text-ink text-xs font-bold mt-0.5">{loggedCount}/4 {t("patient.metrics")}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <Card className="border-critical/30 bg-critical-light">
          <div className="flex items-center gap-2 text-critical">
            <AlertCircle size={16} />
            <p className="font-body text-sm">{error}</p>
          </div>
        </Card>
      )}

      {isLoading && !dailyLog ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={36} className="animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* 2. Top-Section Grid: Daily Progress & Streaks */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Logging Checklist Card */}
            <Card className="lg:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-display text-base font-bold text-ink">{t("patient.dailyChecklist")}</h3>
                    <p className="text-xs text-muted mt-0.5">{t("patient.dailyChecklistSub")}</p>
                  </div>
                  {progressPercent === 100 && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-light text-success font-body text-xs font-bold shadow-sm border border-success/20 animate-pulse">
                      <Sparkles size={12} /> {t("patient.dayComplete")}
                    </span>
                  )}
                </div>
              </div>

              {/* Progress Checklist Grid — at-a-glance status, not an entry point */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                {checklist.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div 
                      key={item.id}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                        item.status 
                          ? "bg-surface border-success/30 shadow-sm" 
                          : "bg-bg/40 border-border/50"
                      }`}
                    >
                      <div className={`p-2 rounded-lg mb-1.5 ${item.color}`}>
                        <Icon size={16} />
                      </div>
                      <span className="font-body text-[11px] font-semibold text-ink text-center">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-muted font-medium mt-0.5">
                        {item.count} / {item.target} {t("patient.logged")}
                      </span>
                      <div className="mt-2 flex items-center justify-center">
                        {item.status ? (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-white">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full border border-border text-[9px] font-bold text-muted bg-surface">
                            {t("common.pending")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Streak & Gamification Summary Card */}
            <Card className="flex flex-col justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-ink">{t("patient.streakAchievements")}</h3>
                <p className="text-xs text-muted mt-0.5">{t("patient.streakSub")}</p>
                
                {/* Flame display */}
                <div className="flex items-center gap-4 mt-6">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 shadow-inner">
                    <Flame size={32} className="fill-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted uppercase tracking-wider">{t("patient.currentStreak")}</p>
                    <p className="numeral text-3xl font-extrabold text-ink">
                      {gamification?.streak?.currentStreak || 0} <span className="text-sm font-semibold text-muted">{t("common.days")}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs font-body border-t border-border/60 pt-3">
                  <span className="text-muted">{t("patient.longestStreak")}</span>
                  <span className="font-bold text-ink">{gamification?.streak?.longestStreak || 0} {t("common.days")}</span>
                </div>
              </div>

              {/* Mini Badges List */}
              <div className="mt-6">
                <p className="text-xs font-bold text-ink mb-2">{t("patient.earnedBadges")} ({gamification?.badges?.length || 0})</p>
                {gamification?.badges?.length > 0 ? (
                  <div className="flex gap-2 overflow-x-auto pb-1 max-w-full">
                    {gamification.badges.slice(0, 3).map((item) => (
                      <div 
                        key={item.badge.code} 
                        className="flex flex-col items-center p-2 rounded-lg bg-bg border border-border/80 min-w-[70px] text-center"
                        title={item.badge.description}
                      >
                        <Award size={18} className="text-primary mb-1" />
                        <span className="text-[9px] font-bold text-ink leading-tight truncate w-14">
                          {item.badge.name}
                        </span>
                      </div>
                    ))}
                    {gamification.badges.length > 3 && (
                      <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-bg border border-dashed border-border min-w-[50px] text-center">
                        <span className="text-[10px] font-bold text-muted">
                          +{gamification.badges.length - 3} more
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted italic">{t("patient.completeLogsBadges")}</p>
                )}
              </div>
            </Card>

          </div>

          {/* 3. Daily Metrics Card Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            
            {/* Glucose Card */}
            <Card className="flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-medium text-muted">{t("patient.glucoseLatest")}</p>
                  <p className="numeral mt-1 text-2xl font-bold text-ink">
                    {latestGlucose ? `${latestGlucose.value} ` : "—"}
                    {latestGlucose && <span className="text-xs font-normal text-muted">mg/dL</span>}
                  </p>
                </div>
                <div className={`p-2.5 rounded-lg ${glucoseStyles.bg} ${glucoseStyles.color}`}>
                  <Droplet size={18} />
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-border/40 flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted">
                    {latestGlucose ? latestGlucose.context : t("patient.noRecordsToday")}
                  </span>
                  {latestGlucose && (
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                      latestGlucose.value >= 70 && latestGlucose.value <= 180
                        ? "bg-success-light text-success"
                        : "bg-critical-light text-critical"
                    }`}>
                      {latestGlucose.value >= 70 && latestGlucose.value <= 180 ? t("common.inRange") : t("common.outOfRange")}
                    </span>
                  )}
                </div>
                <Link to="/patient/glucose-trends" className="inline-flex items-center gap-1 font-body text-[11px] font-bold text-primary hover:underline self-end pt-1">
                  {t("patient.viewTrends")} <ChevronRight size={12} />
                </Link>
              </div>
            </Card>

            {/* Carbs Card */}
            <Card className="flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-medium text-muted">{t("patient.carbsToday")}</p>
                  <p className="numeral mt-1 text-2xl font-bold text-ink">
                    {dailyLog?.summary?.totalCarbs || 0} <span className="text-xs font-normal text-muted">g</span>
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-warning-light text-warning">
                  <UtensilsCrossed size={18} />
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-border/40 text-xs text-muted">
                {dailyLog?.meals?.length || 0} {t("patient.mealsRecorded")}
              </div>
            </Card>

            {/* Insulin Card */}
            <Card className="flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-medium text-muted">{t("patient.insulinToday")}</p>
                  <p className="numeral mt-1 text-2xl font-bold text-ink">
                    {dailyLog?.summary?.totalInsulin || 0} <span className="text-xs font-normal text-muted">u</span>
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-critical-light text-critical">
                  <Syringe size={18} />
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-border/40 text-xs text-muted">
                {dailyLog?.insulin?.length || 0} {t("patient.dosesLogged")}
              </div>
            </Card>

            {/* Activity Card */}
            <Card className="flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-medium text-muted">{t("patient.activityToday")}</p>
                  <p className="numeral mt-1 text-2xl font-bold text-ink">
                    {dailyLog?.summary?.totalActivityMins || 0} <span className="text-xs font-normal text-muted">min</span>
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-success-light text-success">
                  <Footprints size={18} />
                </div>
              </div>
              <div className="mt-4 pt-2 border-t border-border/40 text-xs text-muted">
                {dailyLog?.activity?.length || 0} sessions logged
              </div>
            </Card>

          </div>

          {/* 4. Digital Logbook Grid (Notebook style) */}
          <Card className="overflow-hidden border border-border/80 shadow-sm mt-6">
            <div className="p-5 border-b border-border/60 bg-bg/50 flex justify-between items-center flex-wrap gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink flex items-center gap-1.5">
                  <Calendar size={18} className="text-primary" /> Daily Logbook Grid
                </h3>
                <p className="text-xs text-muted mt-0.5">Every entry shows the real time it was logged — updates live as you log.</p>
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted bg-surface px-2.5 py-1 rounded-lg border border-border shadow-3xs">
                Past 7 Days
              </span>
            </div>

            <div className="overflow-x-auto max-w-full relative">
              <table className="w-full text-left border-collapse min-w-[900px] font-body text-xs relative z-0">
                <thead>
                  <tr className="bg-bg/40 border-b border-border/80">
                    <th className="p-3.5 pl-5 font-bold text-ink w-[120px] bg-surface sticky left-0 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.02)] border-r border-border/60">Date</th>
                    {LOG_TYPE_COLUMNS.map(col => {
                      const ColIcon = col.icon;
                      return (
                        <th key={col.type} className="p-3 font-semibold text-muted text-left border-r border-border/40 min-w-[180px] select-none">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                            <ColIcon size={13} /> {col.label}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {getLast7Dates().map((dateStr) => {
                    const dateLogs = getLogsForDate(dateStr);
                    const grouped = groupLogsByType(dateLogs);
                    const displayDate = new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      weekday: "short"
                    });

                    return (
                      <tr key={dateStr} className="hover:bg-bg/20 border-b border-border/30 transition-colors align-top">
                        {/* Sticky Date Column */}
                        <td className="p-3.5 pl-5 font-bold text-ink bg-surface sticky left-0 z-10 shadow-[2px_0_5px_rgba(0,0,0,0.02)] border-r border-border/60">
                          <div className="font-display font-bold text-ink">{displayDate}</div>
                          <div className="text-[9px] font-semibold text-muted mt-0.5">
                            {dateStr.split("-").reverse().join("/")}
                          </div>
                        </td>

                        {LOG_TYPE_COLUMNS.map(col => {
                          const entries = grouped[col.type];
                          if (!entries || entries.length === 0) {
                            return (
                              <td key={col.type} className="p-3 text-muted/30 font-medium border-r border-border/30 select-none">
                                —
                              </td>
                            );
                          }

                          return (
                            <td key={col.type} className="p-3 border-r border-border/30">
                              <div className="flex flex-col gap-1.5">
                                {entries.map((log) => {
                                  // Each chip's timestamp comes straight from
                                  // this log's own loggedAt — real, per-entry,
                                  // never a fixed/shared column time.
                                  const realTime = new Date(log.loggedAt).toLocaleTimeString("en-US", {
                                    hour: "2-digit",
                                    minute: "2-digit"
                                  });

                                  let content = "";
                                  let styleClass = col.colorClass;
                                  if (col.type === "glucose") {
                                    content = `${log.value} mg/dL`;
                                    const isNormal = log.value >= 70 && log.value <= 180;
                                    styleClass = isNormal
                                      ? "bg-success-light text-success border-success/30"
                                      : "bg-critical-light text-critical border-critical/30";
                                  } else if (col.type === "insulin") {
                                    content = `${log.units}u ${log.insulinType || ""}`.trim();
                                  } else if (col.type === "meal") {
                                    content = `${log.carbs}g ${log.mealType || ""}`.trim();
                                  } else if (col.type === "activity") {
                                    content = `${log.durationMins}min ${log.activityType || ""}`.trim();
                                  }

                                  return (
                                    <div
                                      key={log.id}
                                      className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[10px] font-semibold ${styleClass}`}
                                      title={`Logged at ${realTime}`}
                                    >
                                      <span className="truncate">{content}</span>
                                      <span className="numeral text-[9px] font-bold opacity-70 whitespace-nowrap">{realTime}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* 4. Quick Log Modal overlay */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`bg-surface rounded-card shadow-lg border border-border w-full transition-all duration-300 overflow-hidden ${
                activeLogType === "ai-scan" ? "max-w-3xl" : "max-w-md"
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 border-b border-border bg-bg">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${
                    activeLogType === "glucose" ? "bg-primary-light text-primary" :
                    activeLogType === "insulin" ? "bg-critical-light text-critical" :
                    activeLogType === "meal" ? "bg-warning-light text-warning" : 
                    activeLogType === "ai-scan" ? "bg-indigo-50 text-indigo-600" : "bg-success-light text-success"
                  }`}>
                    {activeLogType === "glucose" && <Droplet size={16} />}
                    {activeLogType === "insulin" && <Syringe size={16} />}
                    {activeLogType === "meal" && <UtensilsCrossed size={16} />}
                    {activeLogType === "activity" && <Footprints size={16} />}
                    {activeLogType === "ai-scan" && <Sparkles size={16} className="animate-pulse" />}
                  </div>
                  <h3 className="font-display text-sm font-bold text-ink capitalize">
                    {activeLogType === "ai-scan" ? "AI Smart Log Scan" : `Log ${activeLogType === "meal" ? "Meals/Carbs" : activeLogType}`}
                  </h3>
                </div>
                <button 
                  onClick={closeLogModal}
                  className="p-1 rounded-lg text-muted hover:bg-bg hover:text-ink transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Form */}
              {/* Standard Forms */}
              {activeLogType !== "ai-scan" ? (
                <form onSubmit={handleSubmit} className="p-4 space-y-4">
                  {/* Error Banner */}
                  {submitError && (
                    <div className="flex items-center gap-1.5 p-2.5 rounded-lg border border-critical/30 bg-critical-light text-critical text-xs">
                      <AlertCircle size={14} />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Success Banner */}
                  {submitSuccess && (
                    <div className="flex items-center gap-1.5 p-2.5 rounded-lg border border-success/30 bg-success-light text-success text-xs">
                      <Check size={14} strokeWidth={3} />
                      <span>{submitSuccess}</span>
                    </div>
                  )}

                  {/* --- Glucose Form Fields --- */}
                  {activeLogType === "glucose" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Glucose Level (mg/dL)
                        </label>
                        <input
                          type="number"
                          required
                          value={glucoseValue}
                          onChange={(e) => setGlucoseValue(e.target.value)}
                          placeholder="e.g. 120"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Context/Timing
                        </label>
                        <select
                          value={glucoseContext}
                          onChange={(e) => setGlucoseContext(e.target.value)}
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        >
                          <option value="Pre-Meal">Pre-Meal</option>
                          <option value="Post-Meal">Post-Meal</option>
                          <option value="Fasting">Fasting</option>
                          <option value="Bedtime">Bedtime</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* --- Insulin Form Fields --- */}
                  {activeLogType === "insulin" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Dose (units)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          required
                          value={insulinUnits}
                          onChange={(e) => setInsulinUnits(e.target.value)}
                          placeholder="e.g. 6.5"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Insulin Type
                        </label>
                        <select
                          value={insulinType}
                          onChange={(e) => setInsulinType(e.target.value)}
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        >
                          <option value="Lispro (Meal Time)">Lispro (Meal Time)</option>
                          <option value="Glargine (Long Acting)">Glargine (Long Acting)</option>
                          <option value="Aspart (Rapid)">Aspart (Rapid)</option>
                          <option value="Detemir (Basal)">Detemir (Basal)</option>
                          <option value="Other Metals">Other Metals</option>
                          <option value="Other Meds">Other Meds</option>
                        </select>
                      </div>
                      {(insulinType === "Other Metals" || insulinType === "Other Meds") && (
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Custom Medicine Name
                          </label>
                          <input
                            type="text"
                            required
                            value={customInsulinType}
                            onChange={(e) => setCustomInsulinType(e.target.value)}
                            placeholder="e.g. Gold Bhasma, Metformin"
                            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Reason
                        </label>
                        <select
                          value={insulinReason}
                          onChange={(e) => setInsulinReason(e.target.value)}
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        >
                          <option value="Meal Bolus">Meal Bolus</option>
                          <option value="Correction">Correction</option>
                          <option value="Basal Dose">Basal Dose</option>
                          <option value="Snack Bolus">Snack Bolus</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* --- Meal Form Fields --- */}
                  {activeLogType === "meal" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Carbohydrates (grams)
                        </label>
                        <input
                          type="number"
                          required
                          value={carbValue}
                          onChange={(e) => setCarbValue(e.target.value)}
                          placeholder="e.g. 45"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Meal Type
                        </label>
                        <select
                          value={mealType}
                          onChange={(e) => setMealType(e.target.value)}
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        >
                          <option value="Breakfast">Breakfast</option>
                          <option value="Lunch">Lunch</option>
                          <option value="Dinner">Dinner</option>
                          <option value="Snack">Snack</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Notes / Food Description
                        </label>
                        <input
                          type="text"
                          value={mealNotes}
                          onChange={(e) => setMealNotes(e.target.value)}
                          onBlur={handleDescriptionBlur}
                          placeholder="e.g. Chicken wrap & apple"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        />
                        {isEstimatingCarbs && (
                          <div className="text-[10px] text-primary flex items-center gap-1 mt-1 animate-pulse font-semibold">
                            <Loader2 size={10} className="animate-spin" /> Estimating carbohydrates via CareAI...
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* --- Activity Form Fields --- */}
                  {activeLogType === "activity" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Duration (minutes)
                        </label>
                        <input
                          type="number"
                          required
                          value={activityMins}
                          onChange={(e) => setActivityMins(e.target.value)}
                          placeholder="e.g. 30"
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Activity Type
                        </label>
                        <select
                          value={activityType}
                          onChange={(e) => setActivityType(e.target.value)}
                          className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                        >
                          <option value="Walking">Walking</option>
                          <option value="Running">Running</option>
                          <option value="Cycling">Cycling</option>
                          <option value="Swimming">Swimming</option>
                          <option value="Gym Training">Gym Training</option>
                          <option value="Yoga">Yoga</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Date & Time Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Date Input */}
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Log Date
                      </label>
                      <input
                        type="date"
                        required
                        max={getTodayDateStr()}
                        value={logDate}
                        onChange={(e) => setLogDate(e.target.value)}
                        className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                      />
                    </div>

                    {/* Time Mode Selector */}
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Log Time
                      </label>
                      <div className="flex gap-1 p-0.5 bg-bg border border-border rounded-lg h-[38px] items-center">
                        <button
                          type="button"
                          onClick={() => setLogTimeMode("current")}
                          className={`flex-1 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                            logTimeMode === "current"
                              ? "bg-surface text-ink font-bold shadow-2xs border border-border/80"
                              : "text-muted hover:text-ink"
                          }`}
                        >
                          Current
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogTimeMode("custom")}
                          className={`flex-1 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                            logTimeMode === "custom"
                              ? "bg-surface text-ink font-bold shadow-2xs border border-border/80"
                              : "text-muted hover:text-ink"
                          }`}
                        >
                          Custom
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Custom Time Input (Conditional) */}
                  {logTimeMode === "custom" && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Select Time
                      </label>
                      <input
                        type="time"
                        required
                        value={customLogTime}
                        onChange={(e) => setCustomLogTime(e.target.value)}
                        className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-primary text-ink"
                      />
                    </motion.div>
                  )}

                  {/* Submit button */}
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={closeLogModal}
                      className="flex-1 py-2 rounded-lg border border-border font-body text-xs font-semibold text-muted hover:bg-bg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 flex justify-center items-center gap-1.5 py-2 rounded-lg bg-primary text-white font-body text-xs font-semibold hover:bg-primary/95 transition-all shadow-sm cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        "Save Log"
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                /* --- AI Smart Log Scan modal UI --- */
                <div className="flex flex-col h-[520px]">
                  
                  {/* Phase 1: Upload Dropzone */}
                  {!aiFile && !isManualGrid && (
                    <div className="flex flex-col items-center justify-center flex-1 p-6 text-center gap-4">
                      <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 animate-bounce">
                        <Upload size={32} />
                      </div>
                      <div>
                        <h4 className="font-display text-sm font-bold text-ink">Scan Handwritten Log or Screen</h4>
                        <p className="font-body text-xs text-muted max-w-xs mt-1 leading-relaxed">
                          Take a photo or upload a document of your paper log notebook (in Punjabi or English) or your glucose meter.
                        </p>
                      </div>
                      
                      <div className="w-full max-w-xs">
                        <input
                          type="file"
                          id="doc-ocr-upload"
                          accept="image/*,application/pdf"
                          onChange={handleAiUploadChange}
                          className="bg-surfaceInset hidden"
                        />
                        <label
                          htmlFor="doc-ocr-upload"
                          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-border bg-bg/50 hover:bg-bg cursor-pointer text-xs font-semibold text-ink transition-colors shadow-2xs"
                        >
                          <Upload size={14} /> Select Document
                        </label>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-muted">Or skip scanning:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsManualGrid(true);
                            setScannedLogs([
                              {
                                type: "glucose",
                                value: 120,
                                context: "Pre-Meal",
                                selected: true,
                                loggedAt: new Date().toISOString()
                              }
                            ]);
                          }}
                          className="text-primary font-bold hover:underline cursor-pointer"
                        >
                          Start Manual Batch Grid
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Phase 2: Scanning Loader */}
                  {isScanning && (
                    <div className="flex flex-col items-center justify-center flex-1 p-6 text-center gap-3">
                      <Loader2 size={36} className="animate-spin text-indigo-600" />
                      <h4 className="font-display text-sm font-bold text-ink">CareAI is reading your document...</h4>
                      <p className="font-body text-xs text-muted max-w-xs mt-1 leading-relaxed">
                        Translating regional scripts, matching time column headers, and mapping logs. This will take a moment.
                      </p>
                    </div>
                  )}

                  {/* Phase 3: Split-View Checklist & Image Review */}
                  {((scannedLogs.length > 0 && !isScanning) || isManualGrid) && (
                    <div className="flex flex-1 min-h-0 overflow-hidden">
                      
                      {/* Left Pane: Image / Status Preview */}
                      <div className="w-2/5 border-r border-border bg-bg/25 flex flex-col justify-center items-center p-4 min-h-0 select-none">
                        <span className="text-[9px] font-extrabold text-muted uppercase tracking-wider mb-2">Logged Preview</span>
                        {aiFile ? (
                          <div className="border border-border rounded-lg bg-surface p-1.5 w-full h-full max-h-[380px] flex items-center justify-center overflow-hidden">
                            {aiFile.type.startsWith("image/") ? (
                              <img
                                src={URL.createObjectURL(aiFile)}
                                alt="Log sheet source"
                                className="w-full h-full object-contain max-h-[350px] rounded"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center p-6 text-muted text-center">
                                <FileText size={32} className="text-indigo-400 mb-2" />
                                <span className="text-xs font-semibold text-ink truncate max-w-[120px]">{aiFile.name}</span>
                                <span className="text-[8px] text-muted mt-1">(PDF View)</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center p-6 text-muted text-center">
                            <Sparkles size={32} className="text-indigo-400 mb-2" />
                            <span className="text-xs font-semibold text-ink">Manual Grid View</span>
                            <p className="text-[10px] text-muted mt-1 max-w-[150px]">Enter your logs side-by-side manually.</p>
                          </div>
                        )}
                      </div>

                      {/* Right Pane: Logs List Form */}
                      <div className="w-3/5 flex flex-col justify-between p-4 min-h-0">
                        {submitError && (
                          <div className="flex items-center gap-1.5 p-2 rounded-lg border border-critical/30 bg-critical-light text-critical text-[10px] mb-2">
                            <AlertCircle size={12} />
                            <span>{submitError}</span>
                          </div>
                        )}

                        {submitSuccess && (
                          <div className="flex items-center gap-1.5 p-2 rounded-lg border border-success/30 bg-success-light text-success text-[10px] mb-2">
                            <Check size={12} strokeWidth={3} />
                            <span>{submitSuccess}</span>
                          </div>
                        )}

                        <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[400px] pr-1.5">
                          {scannedLogs.map((log, idx) => (
                            <div key={idx} className="border border-border/80 rounded-xl p-3.5 bg-surface shadow-2xs flex flex-col gap-2.5">
                              
                              {/* Log Header Checkbox */}
                              <div className="flex items-center justify-between border-b border-border/40 pb-2">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="checkbox"
                                    checked={log.selected}
                                    onChange={() => {
                                      const updated = [...scannedLogs];
                                      updated[idx].selected = !updated[idx].selected;
                                      setScannedLogs(updated);
                                    }}
                                    className="bg-surfaceInset w-3.5 h-3.5 accent-primary cursor-pointer"
                                  />
                                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold border uppercase tracking-wider ${
                                    log.type === "glucose" ? "bg-primary-light text-primary border-primary/20" :
                                    log.type === "insulin" ? "bg-critical-light text-critical border-critical/20" :
                                    "bg-warning-light text-warning border-warning/20"
                                  }`}>
                                    {log.type}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setScannedLogs(scannedLogs.filter((_, i) => i !== idx))}
                                  className="text-[10px] text-muted hover:text-critical font-bold transition-colors cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>

                              {/* Form Fields: Glucose */}
                              {log.type === "glucose" && (
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div className="flex flex-col gap-0.5">
                                    <label className="text-[9px] font-bold text-ink">Glucose (mg/dL)</label>
                                    <input
                                      type="number"
                                      value={log.value}
                                      onChange={(e) => {
                                        const updated = [...scannedLogs];
                                        updated[idx].value = parseFloat(e.target.value) || 0;
                                        setScannedLogs(updated);
                                      }}
                                      className="border border-border bg-bg/50 px-2.5 py-1.5 rounded-lg outline-none text-ink font-semibold focus:border-primary"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <label className="text-[9px] font-bold text-ink">Context</label>
                                    <select
                                      value={log.context || "Fasting"}
                                      onChange={(e) => {
                                        const updated = [...scannedLogs];
                                        updated[idx].context = e.target.value;
                                        setScannedLogs(updated);
                                      }}
                                      className="border border-border bg-bg/50 px-2 py-1.5 rounded-lg outline-none text-ink cursor-pointer focus:border-primary"
                                    >
                                      <option value="Fasting">Fasting</option>
                                      <option value="Pre-Meal">Pre-Meal</option>
                                      <option value="Post-Meal">Post-Meal</option>
                                      <option value="Bedtime">Bedtime</option>
                                      <option value="Other">Other</option>
                                    </select>
                                  </div>
                                </div>
                              )}

                              {/* Form Fields: Insulin */}
                              {log.type === "insulin" && (
                                <div className="flex flex-col gap-2">
                                  <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className="flex flex-col gap-0.5">
                                      <label className="text-[9px] font-bold text-ink">Insulin Units</label>
                                      <input
                                        type="number"
                                        step="0.5"
                                        value={log.value}
                                        onChange={(e) => {
                                          const updated = [...scannedLogs];
                                          updated[idx].value = parseFloat(e.target.value) || 0;
                                          setScannedLogs(updated);
                                        }}
                                        className="border border-border bg-bg/50 px-2.5 py-1.5 rounded-lg outline-none text-ink font-semibold focus:border-primary"
                                      />
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                      <label className="text-[9px] font-bold text-ink">Insulin Type</label>
                                      <select
                                        value={log.insulinType || "Glargine (Long Acting)"}
                                        onChange={(e) => {
                                          const updated = [...scannedLogs];
                                          updated[idx].insulinType = e.target.value;
                                          if (e.target.value === "Other Metals" || e.target.value === "Other Meds") {
                                            updated[idx].customInsulinType = "";
                                          }
                                          setScannedLogs(updated);
                                        }}
                                        className="border border-border bg-bg/50 px-2 py-1.5 rounded-lg outline-none text-ink cursor-pointer focus:border-primary text-[10px]"
                                      >
                                        <option value="Lispro (Meal Time)">Lispro (Meal Time)</option>
                                        <option value="Glargine (Long Acting)">Glargine (Long Acting)</option>
                                        <option value="Aspart (Rapid)">Aspart (Rapid)</option>
                                        <option value="Detemir (Basal)">Detemir (Basal)</option>
                                        <option value="Other Metals">Other Metals</option>
                                        <option value="Other Meds">Other Meds</option>
                                      </select>
                                    </div>
                                  </div>
                                  {(log.insulinType === "Other Metals" || log.insulinType === "Other Meds") && (
                                    <div className="flex flex-col gap-0.5 mt-1.5">
                                      <label className="text-[9px] font-bold text-ink">Custom Medicine Name</label>
                                      <input
                                        type="text"
                                        required
                                        value={log.customInsulinType || ""}
                                        onChange={(e) => {
                                          const updated = [...scannedLogs];
                                          updated[idx].customInsulinType = e.target.value;
                                          setScannedLogs(updated);
                                        }}
                                        placeholder="e.g. Gold Bhasma, Metformin"
                                        className="border border-border bg-bg/50 px-2.5 py-1.5 rounded-lg outline-none text-ink focus:border-primary text-xs"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Form Fields: Meal */}
                              {log.type === "meal" && (
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div className="flex flex-col gap-0.5">
                                    <label className="text-[9px] font-bold text-ink">Carbs (grams)</label>
                                    <input
                                      type="number"
                                      value={log.value}
                                      onChange={(e) => {
                                        const updated = [...scannedLogs];
                                        updated[idx].value = parseFloat(e.target.value) || 0;
                                        setScannedLogs(updated);
                                      }}
                                      className="border border-border bg-bg/50 px-2.5 py-1.5 rounded-lg outline-none text-ink font-semibold focus:border-primary"
                                    />
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <label className="text-[9px] font-bold text-ink">Meal Type</label>
                                    <select
                                      value={log.mealType || "Breakfast"}
                                      onChange={(e) => {
                                        const updated = [...scannedLogs];
                                        updated[idx].mealType = e.target.value;
                                        setScannedLogs(updated);
                                      }}
                                      className="border border-border bg-bg/50 px-2 py-1.5 rounded-lg outline-none text-ink cursor-pointer focus:border-primary"
                                    >
                                      <option value="Breakfast">Breakfast</option>
                                      <option value="Lunch">Lunch</option>
                                      <option value="Dinner">Dinner</option>
                                      <option value="Snack">Snack</option>
                                    </select>
                                  </div>
                                </div>
                              )}

                              {/* Time Override */}
                              <div className="flex flex-col gap-0.5 text-xs">
                                <label className="text-[9px] font-bold text-ink flex items-center gap-1">
                                  <Calendar size={10} className="text-primary" /> Logged Date & Time
                                </label>
                                <input
                                  type="datetime-local"
                                  value={log.loggedAt ? new Date(new Date(log.loggedAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}
                                  onChange={(e) => {
                                    const updated = [...scannedLogs];
                                    updated[idx].loggedAt = e.target.value ? new Date(e.target.value).toISOString() : null;
                                    setScannedLogs(updated);
                                  }}
                                  className="border border-border bg-bg/50 px-2.5 py-1.5 rounded-lg outline-none text-ink cursor-pointer focus:border-primary font-body"
                                />
                              </div>

                              {/* Notes for Meals */}
                              {log.type === "meal" && (
                                <div className="flex flex-col gap-0.5 text-xs">
                                  <label className="text-[9px] font-bold text-ink">Meal notes</label>
                                  <input
                                    type="text"
                                    value={log.notes || ""}
                                    onChange={(e) => {
                                      const updated = [...scannedLogs];
                                      updated[idx].notes = e.target.value;
                                      setScannedLogs(updated);
                                    }}
                                    placeholder="e.g. 2 Roti and mixed veg"
                                    className="border border-border bg-bg/50 px-2.5 py-1.5 rounded-lg outline-none text-ink focus:border-primary"
                                  />
                                </div>
                              )}

                            </div>
                          ))}

                          {/* Add manual logs inline */}
                          <button
                            type="button"
                            onClick={() => {
                              const nowStr = new Date().toISOString();
                              setScannedLogs([
                                ...scannedLogs,
                                {
                                  type: "glucose",
                                  value: 110,
                                  context: "Fasting",
                                  selected: true,
                                  loggedAt: nowStr
                                }
                              ]);
                            }}
                            className="w-full border border-dashed border-border/80 hover:border-primary/40 text-[10px] py-2 rounded-xl text-muted font-extrabold hover:text-primary transition-all flex items-center justify-center gap-1 bg-surface cursor-pointer"
                          >
                            <Plus size={11} /> Add Log Entry Row
                          </button>
                        </div>

                        {/* Footer Submits */}
                        <div className="flex gap-2 pt-3 border-t border-border/60 mt-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setScannedLogs([]);
                              setAiFile(null);
                              setIsManualGrid(false);
                            }}
                            className="flex-1 py-2 bg-surface hover:bg-bg border border-border rounded-lg text-muted font-body text-xs font-semibold cursor-pointer"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveExtractedLogs}
                            disabled={submitting || scannedLogs.filter(l => l.selected).length === 0}
                            className="flex-1 py-2 bg-primary hover:bg-primary/95 text-white rounded-lg font-body text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {submitting ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              "Log to Diary"
                            )}
                          </button>
                        </div>

                      </div>
                    </div>
                  )}

                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
