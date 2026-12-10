import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  Bell,
  Calendar,
  CalendarX,
  Check,
  Clock,
  FileText,
  Filter,
  LineChart as LineChartIcon,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Users,
  Video,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "../../components/ui/Card.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { StatusPill } from "../../components/ui/StatusPill.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import {
  fetchAlerts,
  fetchAppointments,
  fetchAppointmentStats,
  fetchPatient7DayReportForDoctor,
  fetchPatientGlucoseTrends,
  fetchPatients,
  markAlertRead,
  resolveAlert,
  updateAppointmentStatus,
} from "../../api/doctor.api.js";
import { exportReportToPdf } from "../../utils/pdfExport.js";
import { calculateAge, formatDateTime, formatRelativeTime, formatTime } from "../../utils/format.js";
import { ClinicalRecordModal, NewAppointmentModal } from "./AppointmentsPage.jsx";

const STATUS_FILTERS = [
  { key: "ALL", labelKey: "common.all", countKey: "all" },
  { key: "HIGH", labelKey: "common.high", countKey: "high" },
  { key: "LOW", labelKey: "common.low", countKey: "low" },
  { key: "IN_RANGE", labelKey: "common.inRange", countKey: "inRange" },
  { key: "INACTIVE", labelKey: "common.inactive", countKey: "inactive" },
];

const ALERT_FILTERS = [
  { key: undefined, labelKey: "common.all" },
  { key: "HIGH_GLUCOSE", labelKey: "common.high" },
  { key: "LOW_GLUCOSE", labelKey: "common.low" },
  { key: "MISSED_LOG", labelKey: "doctor.missed" },
];

const ALERT_CONFIG = {
  HIGH_GLUCOSE: { icon: AlertTriangle, className: "bg-critical-light text-critical", label: "High Glucose" },
  LOW_GLUCOSE: { icon: ArrowDown, className: "bg-warning-light text-warning", label: "Low Glucose" },
  MISSED_LOG: { icon: CalendarX, className: "bg-primary-light text-primary", label: "Missed Log" },
};

const APT_STATUS_STYLES = {
  PENDING: "bg-warning-light text-warning",
  CONFIRMED: "bg-success-light text-success",
  COMPLETED: "bg-primary-light text-primary",
  CANCELLED: "bg-critical-light text-critical",
};

const PRIORITY_RANK = { HIGH: 0, LOW: 1, INACTIVE: 2, IN_RANGE: 3 };

export function DoctorDashboardPlaceholder() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Core dashboard state
  const [patientsData, setPatientsData] = useState(null);
  const [alertsData, setAlertsData] = useState(null);
  const [aptStats, setAptStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState("");

  // Interactive watchlist controls
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("priority"); // 'priority' | 'glucose_desc' | 'recent'

  // Quick-inspect patient glucose trend panel
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [inspectDays, setInspectDays] = useState(7);
  const [inspectTrends, setInspectTrends] = useState(null);
  const [isInspectLoading, setIsInspectLoading] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Interactive triage & schedule controls
  const [alertFilter, setAlertFilter] = useState(undefined);
  const [actioningAlertId, setActioningAlertId] = useState(null);
  const [scheduleWhen, setScheduleWhen] = useState("today"); // 'today' | 'upcoming'
  const [isScheduleLoading, setIsScheduleLoading] = useState(false);
  const [updatingAptId, setUpdatingAptId] = useState(null);

  // Modals
  const [showNewAptModal, setShowNewAptModal] = useState(false);
  const [selectedAptForRecord, setSelectedAptForRecord] = useState(null);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError("");
    try {
      const [pRes, aRes, sRes, aptRes] = await Promise.all([
        fetchPatients({ page: 1, pageSize: 50 }),
        fetchAlerts({ type: alertFilter }),
        fetchAppointmentStats(),
        fetchAppointments({ when: scheduleWhen }),
      ]);
      setPatientsData(pRes);
      setAlertsData(aRes);
      setAptStats(sRes);
      setAppointments(aptRes || []);
      setLastUpdated(new Date());

      // Auto-select first out-of-range patient (or first patient) for quick-inspect
      if (pRes?.patients?.length) {
        setSelectedPatient((prev) => {
          if (prev && pRes.patients.some((p) => p.id === prev.id)) {
            return pRes.patients.find((p) => p.id === prev.id);
          }
          const priority = pRes.patients.find((p) => p.status === "HIGH" || p.status === "LOW");
          return priority || pRes.patients[0];
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't load dashboard data.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [alertFilter, scheduleWhen]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Fetch schedule separately when toggling Today / Upcoming so the whole page doesn't flash
  const refreshSchedule = useCallback(async (whenValue) => {
    setIsScheduleLoading(true);
    try {
      const [aptRes, sRes] = await Promise.all([
        fetchAppointments({ when: whenValue }),
        fetchAppointmentStats(),
      ]);
      setAppointments(aptRes || []);
      setAptStats(sRes);
    } finally {
      setIsScheduleLoading(false);
    }
  }, []);

  // Fetch alerts when toggling alert filter
  const refreshAlerts = useCallback(async (typeValue) => {
    try {
      const aRes = await fetchAlerts({ type: typeValue });
      setAlertsData(aRes);
    } catch {
      // ignore transient error
    }
  }, []);

  // Fetch quick-inspect glucose trends whenever selectedPatient or inspectDays changes
  useEffect(() => {
    if (!selectedPatient?.id) {
      setInspectTrends(null);
      return;
    }
    let cancelled = false;
    setIsInspectLoading(true);
    fetchPatientGlucoseTrends(selectedPatient.id, inspectDays)
      .then((data) => {
        if (!cancelled) setInspectTrends(data);
      })
      .catch(() => {
        if (!cancelled) setInspectTrends(null);
      })
      .finally(() => {
        if (!cancelled) setIsInspectLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPatient?.id, inspectDays]);

  // Filtered & sorted patients
  const visiblePatients = useMemo(() => {
    const list = patientsData?.patients || [];
    const q = searchQuery.trim().toLowerCase();

    const filtered = list.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      const typeLabel = p.diabetesType === "TYPE_1" ? "t1d type 1" : p.diabetesType === "TYPE_2" ? "t2d type 2" : "";
      return p.fullName?.toLowerCase().includes(q) || typeLabel.includes(q);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "glucose_desc") {
        return (b.currentGlucose ?? -1) - (a.currentGlucose ?? -1);
      }
      if (sortBy === "recent") {
        return new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0);
      }
      // priority
      const rankDiff = (PRIORITY_RANK[a.status] ?? 9) - (PRIORITY_RANK[b.status] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      return (b.currentGlucose ?? 0) - (a.currentGlucose ?? 0);
    });
  }, [patientsData, statusFilter, searchQuery, sortBy]);

  const inspectChartData = useMemo(() => {
    if (!inspectTrends?.series?.length) return [];
    return inspectTrends.series.map((point) => {
      const d = new Date(point.loggedAt);
      return {
        ...point,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        fullDateTime: d.toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
    });
  }, [inspectTrends]);

  async function handleMarkAlertRead(alertId) {
    setActioningAlertId(alertId);
    try {
      await markAlertRead(alertId);
      await refreshAlerts(alertFilter);
    } finally {
      setActioningAlertId(null);
    }
  }

  async function handleResolveAlert(alertId) {
    setActioningAlertId(alertId);
    try {
      await resolveAlert(alertId);
      await refreshAlerts(alertFilter);
    } finally {
      setActioningAlertId(null);
    }
  }

  async function handleAptStatusChange(aptId, nextStatus) {
    setUpdatingAptId(aptId);
    try {
      await updateAppointmentStatus(aptId, nextStatus);
      await refreshSchedule(scheduleWhen);
    } finally {
      setUpdatingAptId(null);
    }
  }

  async function handleExportPdf(patientId) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Could not open report window. Please allow popups for this website.");
      return;
    }
    setIsExportingPdf(true);
    try {
      const data = await fetchPatient7DayReportForDoctor(patientId);
      exportReportToPdf(data, printWindow);
    } catch {
      printWindow.close();
      alert("Failed to generate PDF report. Please try again.");
    } finally {
      setIsExportingPdf(false);
    }
  }

  const counts = patientsData?.counts || { all: 0, inRange: 0, high: 0, low: 0, inactive: 0 };
  const alertSummary = alertsData?.summary || { total: 0, highGlucose: 0, lowGlucose: 0, missedLogs: 0 };
  const totalCount = Math.max(counts.all || 0, 1);

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Quick Actions */}
      <Card className="relative overflow-hidden">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-display text-xl font-bold text-ink">
              {t("doctor.welcome")}{" "}
              {user?.doctorProfile?.fullName
                ? user.doctorProfile.fullName.split(" ").slice(1).join(" ") || user.doctorProfile.fullName
                : "Care Provider"}{" "}
              👋
            </p>
            <p className="mt-1 font-body text-sm text-muted">
              {t("doctor.subtitle")}
            </p>

            <div className="mt-3 flex flex-wrap gap-2 font-body text-xs text-muted">
              {user?.doctorProfile?.fullName && (
                <span className="rounded-lg border border-border/80 bg-bg px-2.5 py-1 shadow-xs">
                  {t("doctor.practitioner")}: <strong className="text-ink">{user.doctorProfile.fullName}</strong>
                </span>
              )}
              {user?.doctorProfile?.specialization && (
                <span className="rounded-lg border border-border/80 bg-bg px-2.5 py-1 shadow-xs">
                  {t("doctor.specialization")}: <strong className="text-ink">{user.doctorProfile.specialization}</strong>
                </span>
              )}
              {user?.doctorProfile?.hospital && (
                <span className="rounded-lg border border-border/80 bg-bg px-2.5 py-1 shadow-xs">
                  {t("doctor.hospital")}: <strong className="text-ink">{user.doctorProfile.hospital.name}</strong>
                </span>
              )}
              <span className="rounded-lg border border-border/80 bg-bg px-2.5 py-1 shadow-xs">
                {t("doctor.role")}: <strong className="capitalize text-ink">{t(`role.${user?.role}`, user?.role?.replace("_", " ").toLowerCase())}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
            {lastUpdated && (
              <span className="mr-1 font-body text-xs text-muted">
                {t("common.updated")} {formatRelativeTime(lastUpdated.toISOString())}
              </span>
            )}
            <button
              onClick={() => loadDashboard({ silent: true })}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 font-body text-xs font-semibold text-ink transition-colors hover:bg-bg disabled:opacity-50"
              title={t("common.refresh")}
            >
              <RefreshCw size={14} className={isRefreshing ? "animate-spin text-primary" : "text-muted"} />
              {t("common.refresh")}
            </button>
            <Button onClick={() => setShowNewAptModal(true)} className="!px-3.5 !py-2 text-xs">
              <Plus size={14} /> {t("doctor.newAppointment")}
            </Button>
          </div>
        </div>
      </Card>

      {error && (
        <Card className="border-critical/30 bg-critical-light">
          <p className="font-body text-sm text-critical">{error}</p>
        </Card>
      )}

      {/* Interactive KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon={Users}
          label={t("doctor.assignedPatients")}
          value={isLoading ? "—" : counts.all}
          subtext={`${counts.inRange} ${t("common.inRange").toLowerCase()} · ${counts.high + counts.low} ${t("common.outOfRange").toLowerCase()}`}
          tone="primary"
          active={statusFilter === "ALL"}
          onClick={() => setStatusFilter("ALL")}
        />
        <KpiCard
          icon={Bell}
          label={t("doctor.activeAlerts")}
          value={isLoading ? "—" : alertSummary.total}
          subtext={`${alertSummary.highGlucose} ${t("common.high").toLowerCase()} · ${alertSummary.lowGlucose} ${t("common.low").toLowerCase()} · ${alertSummary.missedLogs} ${t("doctor.missed").toLowerCase()}`}
          tone={alertSummary.highGlucose > 0 ? "critical" : "warning"}
          onClick={() => navigate("/doctor/alerts")}
        />
        <KpiCard
          icon={Calendar}
          label={t("doctor.todaysSchedule")}
          value={isLoading ? "—" : aptStats?.today ?? 0}
          subtext={`${aptStats?.pending ?? 0} ${t("common.pending").toLowerCase()}`}
          tone="ink"
          active={scheduleWhen === "today"}
          onClick={() => {
            setScheduleWhen("today");
            refreshSchedule("today");
          }}
        />
        <KpiCard
          icon={Clock}
          label={t("doctor.upcoming7Days")}
          value={isLoading ? "—" : aptStats?.upcoming7Days ?? 0}
          subtext={`${aptStats?.completedThisMonth ?? 0} ${t("common.active").toLowerCase()}`}
          tone="success"
          active={scheduleWhen === "upcoming"}
          onClick={() => {
            setScheduleWhen("upcoming");
            refreshSchedule("upcoming");
          }}
        />
      </div>

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Left 2 Columns: Patient Watchlist + Quick-Inspect Glucose Trend */}
        <div className="flex flex-col gap-5 xl:col-span-2">
          {/* Glycemic Distribution & Patient Watchlist */}
          <Card className="p-0 overflow-hidden">
            <div className="border-b border-border p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">{t("doctor.watchlistTitle")}</h2>
                  <p className="font-body text-xs text-muted">
                    {t("doctor.watchlistSubtitle")}
                  </p>
                </div>
                <Link
                  to="/doctor/patients"
                  className="inline-flex items-center gap-1 font-body text-xs font-semibold text-primary hover:underline"
                >
                  {t("doctor.fullDirectory")} <ArrowUpRight size={13} />
                </Link>
              </div>

              {/* Interactive Stacked Distribution Bar */}
              {counts.all > 0 && (
                <div className="mt-4">
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-bg">
                    {counts.high > 0 && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter(statusFilter === "HIGH" ? "ALL" : "HIGH")}
                        style={{ width: `${(counts.high / totalCount) * 100}%` }}
                        className="bg-critical transition-opacity hover:opacity-80"
                        title={`High: ${counts.high} patients (click to filter)`}
                      />
                    )}
                    {counts.low > 0 && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter(statusFilter === "LOW" ? "ALL" : "LOW")}
                        style={{ width: `${(counts.low / totalCount) * 100}%` }}
                        className="bg-warning transition-opacity hover:opacity-80"
                        title={`Low: ${counts.low} patients (click to filter)`}
                      />
                    )}
                    {counts.inRange > 0 && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter(statusFilter === "IN_RANGE" ? "ALL" : "IN_RANGE")}
                        style={{ width: `${(counts.inRange / totalCount) * 100}%` }}
                        className="bg-success transition-opacity hover:opacity-80"
                        title={`In Range: ${counts.inRange} patients (click to filter)`}
                      />
                    )}
                    {counts.inactive > 0 && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter(statusFilter === "INACTIVE" ? "ALL" : "INACTIVE")}
                        style={{ width: `${(counts.inactive / totalCount) * 100}%` }}
                        className="bg-muted/40 transition-opacity hover:opacity-80"
                        title={`Inactive: ${counts.inactive} patients (click to filter)`}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Filter Pills + Search + Sort */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_FILTERS.map((tab) => {
                    const active = statusFilter === tab.key;
                    const count = counts[tab.countKey];
                    return (
                      <button
                        key={tab.key}
                        onClick={() => setStatusFilter(tab.key)}
                        className={`rounded-lg border px-2.5 py-1 font-body text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-primary-light text-primary"
                            : "border-border bg-surface text-muted hover:bg-bg"
                        }`}
                      >
                        {t(tab.labelKey)}
                        {count != null && <span className="ml-1 opacity-75">({count})</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-44">
                    <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("doctor.filterPlaceholder")}
                      className="w-full rounded-lg border border-border bg-bg py-1.5 pl-8 pr-2.5 font-body text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="relative">
                    <Filter size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="rounded-lg border border-border bg-bg py-1.5 pl-7 pr-2.5 font-body text-xs text-ink focus:border-primary focus:outline-none"
                      aria-label="Sort patients"
                    >
                      <option value="priority">{t("doctor.sortPriority")}</option>
                      <option value="glucose_desc">{t("doctor.sortGlucose")}</option>
                      <option value="recent">{t("doctor.sortRecent")}</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Watchlist Table */}
            <div className="max-h-72 overflow-y-auto">
              {isLoading ? (
                <p className="px-5 py-10 text-center font-body text-sm text-muted">{t("common.loading")}</p>
              ) : visiblePatients.length === 0 ? (
                <p className="px-5 py-10 text-center font-body text-sm text-muted">
                  {t("doctor.noPatientsMatch")}
                </p>
              ) : (
                <table className="w-full text-left">
                  <thead className="sticky top-0 border-b border-border bg-bg/95 backdrop-blur-xs">
                    <tr>
                      <th className="px-5 py-2.5 font-body text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {t("doctor.colPatient")}
                      </th>
                      <th className="px-4 py-2.5 font-body text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {t("doctor.colGlucose")}
                      </th>
                      <th className="px-4 py-2.5 font-body text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {t("doctor.colStatus")}
                      </th>
                      <th className="hidden px-4 py-2.5 font-body text-[11px] font-semibold uppercase tracking-wide text-muted sm:table-cell">
                        {t("doctor.colUpdated")}
                      </th>
                      <th className="px-4 py-2.5 text-right font-body text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {t("doctor.colMonitor")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePatients.map((patient) => {
                      const isSelected = selectedPatient?.id === patient.id;
                      return (
                        <tr
                          key={patient.id}
                          onClick={() => setSelectedPatient(patient)}
                          className={`cursor-pointer border-b border-border last:border-0 transition-colors ${
                            isSelected ? "bg-primary-light/50" : "hover:bg-bg/50"
                          }`}
                        >
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ${
                                  isSelected ? "bg-primary text-white" : "bg-primary-light text-primary"
                                }`}
                              >
                                {patient.fullName?.[0]?.toUpperCase() || "?"}
                              </div>
                              <div>
                                <p className="font-body text-sm font-semibold text-ink">{patient.fullName}</p>
                                <p className="font-body text-[11px] text-muted">
                                  {calculateAge(patient.dateOfBirth) ?? "—"}y ·{" "}
                                  {patient.diabetesType === "TYPE_1"
                                    ? "T1D"
                                    : patient.diabetesType === "TYPE_2"
                                    ? "T2D"
                                    : "—"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="numeral text-sm font-semibold text-ink">
                              {patient.currentGlucose != null ? `${patient.currentGlucose} mg/dL` : "—"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill status={patient.status} />
                          </td>
                          <td className="hidden px-4 py-3 font-body text-xs text-muted sm:table-cell">
                            {formatRelativeTime(patient.lastUpdated)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/doctor/patients/${patient.id}`);
                              }}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-primary-light hover:text-primary"
                              title={`Open full monitor for ${patient.fullName}`}
                            >
                              <LineChartIcon size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </Card>

          {/* Interactive Quick-Inspect Glucose Trend Panel */}
          <Card>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-bold text-ink">
                    {selectedPatient ? `${selectedPatient.fullName} — ${t("doctor.glucosePreview")}` : t("doctor.glucosePreview")}
                  </h2>
                  {selectedPatient && <StatusPill status={selectedPatient.status} />}
                </div>
                <p className="font-body text-xs text-muted">
                  {t("doctor.glucosePreviewSub")}
                </p>
              </div>

              {selectedPatient && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-lg border border-border bg-bg p-0.5">
                    {[7, 14, 30].map((d) => (
                      <button
                        key={d}
                        onClick={() => setInspectDays(d)}
                        className={`rounded-md px-2.5 py-1 font-body text-xs font-semibold transition-colors ${
                          inspectDays === d ? "bg-primary text-white shadow-xs" : "text-muted hover:text-ink"
                        }`}
                      >
                        {d}D
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => handleExportPdf(selectedPatient.id)}
                    disabled={isExportingPdf}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-body text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    {isExportingPdf ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />}
                    7D PDF
                  </button>
                  <Link
                    to={`/doctor/patients/${selectedPatient.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary-light px-2.5 py-1.5 font-body text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                  >
                    {t("doctor.fullMonitor")} <ArrowUpRight size={12} />
                  </Link>
                </div>
              )}
            </div>

            {!selectedPatient ? (
              <p className="py-10 text-center font-body text-sm text-muted">
                Select a patient from the watchlist above to inspect their glucose trends.
              </p>
            ) : isInspectLoading ? (
              <div className="flex items-center justify-center gap-2 py-14 font-body text-sm text-muted">
                <Loader2 size={16} className="animate-spin text-primary" /> Loading {inspectDays}-day glucose trend…
              </div>
            ) : !inspectTrends || inspectChartData.length === 0 ? (
              <p className="py-12 text-center font-body text-sm text-muted">
                No glucose readings logged in the last {inspectDays} days for {selectedPatient.fullName}.
              </p>
            ) : (
              <>
                <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <MiniMetric label={t("doctor.avg")} value={inspectTrends.stats?.average} unit="mg/dL" />
                  <MiniMetric
                    label={t("doctor.timeInRange")}
                    value={inspectTrends.insights?.inRangePercent}
                    unit="%"
                    tone="success"
                  />
                  <MiniMetric
                    label={t("doctor.highPct")}
                    value={inspectTrends.insights?.highPercent}
                    unit="%"
                    tone="critical"
                  />
                  <MiniMetric label={t("doctor.gmi")} value={inspectTrends.insights?.gmi} unit="%" />
                </div>

                <ResponsiveContainer width="100%" height={210}>
                  <AreaChart data={inspectChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="doctorDashGlucose" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#006766" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#006766" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#E0ECE9" strokeDasharray="3 3" vertical={false} />
                    <ReferenceArea y1={70} y2={180} fill="#2F9E6E" fillOpacity={0.07} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#527578" }} minTickGap={20} />
                    <YAxis tick={{ fontSize: 11, fill: "#527578" }} domain={["auto", "auto"]} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #E0ECE9",
                        fontSize: "12px",
                      }}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDateTime || ""}
                      formatter={(val) => [`${val} mg/dL`, "Glucose"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#006766"
                      strokeWidth={2}
                      fill="url(#doctorDashGlucose)"
                      dot={{ r: 2.5, fill: "#006766" }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </>
            )}
          </Card>
        </div>

        {/* Right Column: Live Alerts Triage & Today/Upcoming Schedule */}
        <div className="flex flex-col gap-5">
          {/* Active Alerts Triage */}
          <Card className="p-0 overflow-hidden">
            <div className="border-b border-border p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink">{t("doctor.alertsTriage")}</h2>
                <Link
                  to="/doctor/alerts"
                  className="inline-flex items-center gap-1 font-body text-xs font-semibold text-primary hover:underline"
                >
                  {t("doctor.allAlerts")} <ArrowUpRight size={13} />
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ALERT_FILTERS.map((tab) => (
                  <button
                    key={tab.labelKey}
                    onClick={() => {
                      setAlertFilter(tab.key);
                      refreshAlerts(tab.key);
                    }}
                    className={`rounded-lg border px-2.5 py-1 font-body text-xs font-medium transition-colors ${
                      alertFilter === tab.key
                        ? "border-primary bg-primary-light text-primary"
                        : "border-border bg-surface text-muted hover:bg-bg"
                    }`}
                  >
                    {t(tab.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {isLoading ? (
                <p className="px-4 py-8 text-center font-body text-sm text-muted">{t("common.loading")}</p>
              ) : !alertsData?.alerts?.length ? (
                <p className="px-4 py-8 text-center font-body text-sm text-muted">{t("doctor.noAlerts")} 🎉</p>
              ) : (
                <ul>
                  {alertsData.alerts.slice(0, 8).map((alert) => {
                    const cfg = ALERT_CONFIG[alert.type] || ALERT_CONFIG.MISSED_LOG;
                    const Icon = cfg.icon;
                    const busy = actioningAlertId === alert.id;
                    return (
                      <li key={alert.id} className="border-b border-border px-4 py-3 last:border-0">
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.className}`}>
                            <Icon size={15} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const match = patientsData?.patients?.find((p) => p.id === alert.patientId);
                                  if (match) setSelectedPatient(match);
                                  else navigate(`/doctor/patients/${alert.patientId}`);
                                }}
                                className="truncate font-body text-sm font-semibold text-ink hover:text-primary hover:underline"
                              >
                                {alert.patient?.fullName}
                              </button>
                              <span className="shrink-0 font-body text-[11px] text-muted">
                                {formatRelativeTime(alert.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 font-body text-xs text-muted">{alert.message}</p>

                            <div className="mt-2 flex items-center gap-1.5">
                              {!alert.isRead && (
                                <button
                                  onClick={() => handleMarkAlertRead(alert.id)}
                                  disabled={busy}
                                  className="rounded-md border border-border px-2 py-1 font-body text-[11px] font-medium text-muted hover:bg-bg disabled:opacity-50"
                                >
                                  {t("doctor.markRead")}
                                </button>
                              )}
                              <button
                                onClick={() => handleResolveAlert(alert.id)}
                                disabled={busy}
                                className="inline-flex items-center gap-1 rounded-md bg-success-light px-2 py-1 font-body text-[11px] font-semibold text-success hover:bg-success/20 disabled:opacity-50"
                              >
                                <Check size={11} /> {t("doctor.resolve")}
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          {/* Interactive Appointments Queue */}
          <Card className="p-0 overflow-hidden">
            <div className="border-b border-border p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink">{t("doctor.appointmentsQueue")}</h2>
                <Link
                  to="/doctor/appointments"
                  className="inline-flex items-center gap-1 font-body text-xs font-semibold text-primary hover:underline"
                >
                  {t("doctor.calendar")} <ArrowUpRight size={13} />
                </Link>
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                {[
                  { key: "today", label: t("doctor.today") },
                  { key: "upcoming", label: t("doctor.upcoming") },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      setScheduleWhen(opt.key);
                      refreshSchedule(opt.key);
                    }}
                    className={`rounded-lg border px-2.5 py-1 font-body text-xs font-medium transition-colors ${
                      scheduleWhen === opt.key
                        ? "border-primary bg-primary-light text-primary"
                        : "border-border bg-surface text-muted hover:bg-bg"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {isLoading || isScheduleLoading ? (
                <p className="px-4 py-8 text-center font-body text-sm text-muted">{t("common.loading")}</p>
              ) : appointments.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="font-body text-sm text-muted">
                    {scheduleWhen === "today" ? t("doctor.noAptsToday") : t("doctor.noAptsUpcoming")}
                  </p>
                  <button
                    onClick={() => setShowNewAptModal(true)}
                    className="mt-2 inline-flex items-center gap-1 font-body text-xs font-semibold text-primary hover:underline"
                  >
                    <Plus size={12} /> {t("doctor.scheduleOne")}
                  </button>
                </div>
              ) : (
                <ul>
                  {appointments.slice(0, 8).map((apt) => (
                    <li key={apt.id} className="border-b border-border px-4 py-3 last:border-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-body text-sm font-semibold text-ink">{apt.patient?.fullName}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 font-body text-xs text-muted">
                            <span className="numeral font-semibold text-ink">
                              {scheduleWhen === "today" ? formatTime(apt.scheduledAt) : formatDateTime(apt.scheduledAt)}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              {apt.mode === "VIDEO_CALL" ? <Video size={11} /> : <MapPin size={11} />}
                              {apt.mode === "VIDEO_CALL" ? "Video" : "Clinic"}
                            </span>
                          </p>
                          {apt.purpose && <p className="mt-0.5 truncate font-body text-xs text-muted">{apt.purpose}</p>}
                        </div>

                        <select
                          value={apt.status}
                          disabled={updatingAptId === apt.id}
                          onChange={(e) => handleAptStatusChange(apt.id, e.target.value)}
                          className={`rounded-full border-0 px-2 py-0.5 font-body text-[11px] font-semibold focus:outline-none ${
                            APT_STATUS_STYLES[apt.status] || "bg-bg text-ink"
                          }`}
                        >
                          {Object.keys(APT_STATUS_STYLES).map((s) => (
                            <option key={s} value={s}>
                              {s.charAt(0) + s.slice(1).toLowerCase()}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() => setSelectedAptForRecord(apt.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 font-body text-[11px] font-semibold text-muted transition-colors hover:border-primary hover:text-primary"
                        >
                          <Activity size={11} /> {t("doctor.vitalsRecord")}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Modals */}
      {showNewAptModal && (
        <NewAppointmentModal
          onClose={() => setShowNewAptModal(false)}
          onCreated={() => {
            setShowNewAptModal(false);
            refreshSchedule(scheduleWhen);
          }}
        />
      )}

      {selectedAptForRecord && (
        <ClinicalRecordModal
          appointmentId={selectedAptForRecord}
          onClose={() => {
            setSelectedAptForRecord(null);
            refreshSchedule(scheduleWhen);
          }}
        />
      )}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, subtext, tone = "ink", active = false, onClick }) {
  const toneClass = {
    primary: "text-primary",
    critical: "text-critical",
    warning: "text-warning",
    success: "text-success",
    ink: "text-ink",
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left transition-all ${
        active ? "ring-2 ring-primary/40 rounded-card" : "hover:-translate-y-0.5"
      }`}
    >
      <Card className="h-full p-4">
        <div className="flex items-center justify-between">
          <p className="font-body text-xs font-medium text-muted">{label}</p>
          <Icon size={16} className={toneClass} />
        </div>
        <p className={`numeral mt-1.5 text-2xl font-bold ${toneClass}`}>{value}</p>
        <p className="mt-1 truncate font-body text-[11px] text-muted">{subtext}</p>
      </Card>
    </button>
  );
}

function MiniMetric({ label, value, unit, tone = "ink" }) {
  const toneClass = {
    success: "text-success",
    critical: "text-critical",
    ink: "text-ink",
  }[tone];

  return (
    <div className="rounded-lg border border-border/80 bg-bg/60 px-3 py-2">
      <p className="font-body text-[11px] text-muted">{label}</p>
      <p className={`numeral text-base font-bold ${toneClass}`}>
        {value ?? "—"}
        {value != null && <span className="ml-0.5 text-[11px] font-normal text-muted">{unit}</span>}
      </p>
    </div>
  );
}
