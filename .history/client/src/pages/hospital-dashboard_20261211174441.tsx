
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Building2, CalendarDays, Clock, CheckCircle, LogOut,
  Plus, Stethoscope, RefreshCw, Users, Activity
} from "lucide-react";

type Hospital = {
  id: string;
  name: string;
  location?: string;
  city?: string;
};

type Doctor = {
  doctorId: string;
  name: string;
  specialty: string;
  schedule: string;
  consultationFee: number;
  availability: string;
  experience: number;
  qualifications: string;
  about?: string;
  imageUrl?: string;
  availableSlots?: { time: string; available: boolean }[];
  languages?: string[];
};

type Appointment = {
  confirmationNumber: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  appointmentDate: string;
  appointmentTime: string;
  consultationFee: number;
  problemDescription?: string;
  status: string;
};

type DashboardData = {
  hospital: Hospital;
  totalDoctors: number;
  totalAppointments: number;
  upcomingAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
};

const emptyDoctor = {
  name: "",
  specialty: "",
  schedule: "",
  consultationFee: 0,
  availability: "available",
  experience: 0,
  qualifications: "",
  about: "",
  imageUrl: "",
  availableSlots: [] as { time: string; available: boolean }[],
  languages: [] as string[],
};

const inputClass =
  "mt-1 w-full rounded-lg p-3 glass border border-white/10 text-white placeholder:text-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/30";

const labelClass = "block text-sm font-semibold text-gray-200";

const panelClass =
  "glass-card rounded-2xl p-6 border border-white/10";

const primaryButton =
  "bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-semibold rounded-lg px-5 py-3 btn-glow hover:opacity-90 transition disabled:opacity-50";

const secondaryButton =
  "glass border border-white/15 text-gray-200 rounded-lg px-4 py-2 hover:border-cyan-400 hover:text-cyan-300 transition";

export default function HospitalDashboard() {
  const [, setLocation] = useLocation();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [doctorForm, setDoctorForm] = useState({ ...emptyDoctor });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const api = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      setLocation("/hospital-login");
      throw new Error("Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  const loadDashboard = async () => {
    setError("");

    try {
      const [dashboardData, doctorData, appointmentData] =
        await Promise.all([
          api("/api/hospital/dashboard"),
          api("/api/hospital/doctors"),
          api("/api/hospital/appointments"),
        ]);

      setDashboard(dashboardData);
      setDoctors(doctorData);
      setAppointments(appointmentData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleLogout = async () => {
    try {
      await api("/api/hospital/logout", { method: "POST" });
    } catch {
      // Continue to login if the session has already expired.
    }
    setLocation("/hospital-login");
  };

  const openAddDoctor = () => {
    setEditingDoctorId(null);
    setDoctorForm({ ...emptyDoctor });
    setShowDoctorForm(true);
    setError("");
  };

  const openEditDoctor = (doctor: Doctor) => {
    setEditingDoctorId(doctor.doctorId);
    setDoctorForm({
      name: doctor.name,
      specialty: doctor.specialty,
      schedule: doctor.schedule,
      consultationFee: doctor.consultationFee,
      availability: doctor.availability,
      experience: doctor.experience,
      qualifications: doctor.qualifications,
      about: doctor.about || "",
      imageUrl: doctor.imageUrl || "",
      availableSlots: doctor.availableSlots || [],
      languages: doctor.languages || [],
    });
    setShowDoctorForm(true);
    setError("");
  };

  const saveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const url = editingDoctorId
        ? `/api/hospital/doctors/${editingDoctorId}`
        : "/api/hospital/doctors";

      await api(url, {
        method: editingDoctorId ? "PUT" : "POST",
        body: JSON.stringify(doctorForm),
      });

      setShowDoctorForm(false);
      setDoctorForm({ ...emptyDoctor });
      setEditingDoctorId(null);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save doctor.");
    } finally {
      setSaving(false);
    }
  };

  const deleteDoctor = async (doctorId: string) => {
    if (!window.confirm("Are you sure you want to delete this doctor?")) return;

    setError("");
    try {
      await api(`/api/hospital/doctors/${doctorId}`, { method: "DELETE" });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete doctor.");
    }
  };

  const updateAppointmentStatus = async (
    confirmationNumber: string,
    status: "confirmed" | "rejected" | "completed"
  ) => {
    setError("");
    try {
      await api(`/api/hospital/appointments/${confirmationNumber}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update appointment.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen hero-bg flex items-center justify-center">
        <div className="glass-card rounded-2xl p-8 text-center">
          <RefreshCw className="animate-spin text-cyan-400 mx-auto mb-3" size={30} />
          <p className="text-gray-200">Loading hospital dashboard...</p>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen hero-bg flex flex-col items-center justify-center gap-4 p-6">
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-red-400 mb-4">{error || "Unable to load hospital dashboard."}</p>
          <button onClick={loadDashboard} className={primaryButton}>Try Again</button>
          <button onClick={() => setLocation("/hospital-login")} className="block mx-auto mt-4 text-cyan-300 hover:text-cyan-200">
            Back to login
          </button>
        </div>
      </div>
    );
  }

  const stats = [
    { label: "Total Doctors", value: dashboard.totalDoctors, icon: Stethoscope },
    { label: "Total Appointments", value: dashboard.totalAppointments, icon: CalendarDays },
    { label: "Pending Appointments", value: dashboard.pendingAppointments, icon: Clock },
    { label: "Completed Appointments", value: dashboard.completedAppointments, icon: CheckCircle },
  ];

  return (
    <div className="min-h-screen hero-bg text-white">
      {/* Header */}
      <header className="glass border-b border-white/10 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-400 flex items-center justify-center glow-cyan">
              <Building2 className="text-white" size={26} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{dashboard.hospital.name}</h1>
              <p className="text-sm text-gray-400">Hospital Management Portal</p>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={loadDashboard} className={secondaryButton}>
              <RefreshCw size={16} className="inline mr-2" />Refresh
            </button>
            <button onClick={handleLogout} className="bg-red-500/15 border border-red-400/30 text-red-300 px-4 py-2 rounded-lg hover:bg-red-500/25 flex items-center gap-2">
              <LogOut size={17} />Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-5 p-4 rounded-lg bg-red-500/10 text-red-300 border border-red-400/30">
            {error}
          </div>
        )}

        <div className="mb-8">
          <p className="text-cyan-400 text-sm font-semibold tracking-widest uppercase mb-2">
            Hospital Administration
          </p>
          <h2 className="text-3xl font-bold text-white">Welcome to your dashboard</h2>
          <p className="text-gray-400 mt-2">
            Manage your doctors and patient appointments from one place.
          </p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className={panelClass}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-400">{stat.label}</p>
                    <p className="text-3xl font-bold text-white mt-2">{stat.value}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 text-cyan-300">
                    <Icon size={25} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-3 mb-6">
          {[
            ["overview", "Overview"],
            ["doctors", "Manage Doctors"],
            ["appointments", "Appointments"],
          ].map(([tab, label]) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setShowDoctorForm(false);
              }}
              className={`px-5 py-3 rounded-xl font-semibold transition ${
                activeTab === tab
                  ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-lg shadow-cyan-500/20"
                  : "glass border border-white/10 text-gray-300 hover:text-white hover:border-cyan-400/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className={panelClass}>
              <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
                <Building2 className="text-cyan-400" />Hospital Information
              </h3>
              <div className="space-y-4 text-gray-300">
                <p><strong className="text-gray-100">Hospital:</strong> {dashboard.hospital.name}</p>
                <p><strong className="text-gray-100">Location:</strong> {dashboard.hospital.location || "Not available"}</p>
                <p><strong className="text-gray-100">City:</strong> {dashboard.hospital.city || "Not available"}</p>
                <p><strong className="text-gray-100">Doctors:</strong> {dashboard.totalDoctors}</p>
              </div>
            </section>

            <section className={panelClass}>
              <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
                <Activity className="text-cyan-400" />Quick Actions
              </h3>
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setActiveTab("doctors");
                    openAddDoctor();
                  }}
                  className={`${primaryButton} w-full flex items-center justify-center gap-2`}
                >
                  <Plus size={18} />Add a New Doctor
                </button>
                <button
                  onClick={() => setActiveTab("appointments")}
                  className={`${secondaryButton} w-full flex items-center justify-center gap-2`}
                >
                  <CalendarDays size={18} />View Appointments
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Doctors */}
        {activeTab === "doctors" && (
          <section className={panelClass}>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <div>
                <h3 className="text-xl font-bold text-white">Manage Doctors</h3>
                <p className="text-sm text-gray-400 mt-1">
                  Add, edit, and remove doctors belonging to your hospital.
                </p>
              </div>
              <button
                onClick={showDoctorForm ? () => setShowDoctorForm(false) : openAddDoctor}
                className={primaryButton}
              >
                <Plus size={18} className="inline mr-2" />
                {showDoctorForm ? "Close Form" : "Add Doctor"}
              </button>
            </div>

            {showDoctorForm && (
              <form onSubmit={saveDoctor} className="glass rounded-xl p-5 mb-7 border border-white/10">
                <h4 className="font-bold text-lg text-white mb-4">
                  {editingDoctorId ? "Edit Doctor" : "Add New Doctor"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className={labelClass}>Doctor Name *
                    <input required value={doctorForm.name} onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })} className={inputClass} placeholder="Dr. John Smith" />
                  </label>

                  <label className={labelClass}>Specialty *
                    <input required value={doctorForm.specialty} onChange={(e) => setDoctorForm({ ...doctorForm, specialty: e.target.value })} className={inputClass} placeholder="Cardiologist" />
                  </label>

                  <label className={labelClass}>Qualifications *
                    <input required value={doctorForm.qualifications} onChange={(e) => setDoctorForm({ ...doctorForm, qualifications: e.target.value })} className={inputClass} placeholder="MBBS, MD" />
                  </label>

                  <label className={labelClass}>Experience (years) *
                    <input required type="number" min="0" value={doctorForm.experience} onChange={(e) => setDoctorForm({ ...doctorForm, experience: Number(e.target.value) })} className={inputClass} />
                  </label>

                  <label className={labelClass}>Consultation Fee (₹) *
                    <input required type="number" min="0" value={doctorForm.consultationFee} onChange={(e) => setDoctorForm({ ...doctorForm, consultationFee: Number(e.target.value) })} className={inputClass} />
                  </label>

                  <label className={labelClass}>Schedule *
                    <input required value={doctorForm.schedule} onChange={(e) => setDoctorForm({ ...doctorForm, schedule: e.target.value })} className={inputClass} placeholder="Mon-Fri, 10 AM - 5 PM" />
                  </label>

                  <label className={labelClass}>Availability
                    <select value={doctorForm.availability} onChange={(e) => setDoctorForm({ ...doctorForm, availability: e.target.value })} className={inputClass}>
                      <option className="bg-slate-900" value="available">Available</option>
                      <option className="bg-slate-900" value="next-day">Next Day</option>
                      <option className="bg-slate-900" value="busy">Busy</option>
                    </select>
                  </label>

                  <label className={labelClass}>Image URL
                    <input value={doctorForm.imageUrl} onChange={(e) => setDoctorForm({ ...doctorForm, imageUrl: e.target.value })} className={inputClass} placeholder="https://example.com/doctor.jpg" />
                  </label>
                </div>

                <label className={`${labelClass} block mt-4`}>About Doctor
                  <textarea value={doctorForm.about} onChange={(e) => setDoctorForm({ ...doctorForm, about: e.target.value })} className={inputClass} rows={3} placeholder="Write a short description..." />
                </label>

                <button type="submit" disabled={saving} className={`${primaryButton} mt-5`}>
                  {saving ? "Saving..." : editingDoctorId ? "Update Doctor" : "Save Doctor"}
                </button>
              </form>
            )}

            {doctors.length === 0 ? (
              <p className="text-center text-gray-400 py-10">No doctors added yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {doctors.map((doctor) => (
                  <div key={doctor.doctorId} className="glass rounded-xl p-5 border border-white/10 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="bg-gradient-to-br from-cyan-500 to-teal-500 p-3 rounded-full">
                          <Stethoscope className="text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white">{doctor.name}</h4>
                          <p className="text-sm text-cyan-300">{doctor.specialty}</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-300">{doctor.qualifications}</p>
                      <p className="text-sm text-gray-300 mt-1">{doctor.experience} years experience</p>
                      <p className="text-sm text-gray-300 mt-1">Consultation fee: ₹{doctor.consultationFee}</p>
                      <p className="text-sm text-gray-300 mt-1">Schedule: {doctor.schedule}</p>
                    </div>
                    <div className="flex gap-3 mt-5">
                      <button onClick={() => openEditDoctor(doctor)} className="flex-1 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/10 py-2 rounded-lg font-medium">Edit</button>
                      <button onClick={() => deleteDoctor(doctor.doctorId)} className="flex-1 bg-red-500/10 border border-red-400/30 text-red-300 hover:bg-red-500/20 py-2 rounded-lg font-medium">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Appointments */}
        {activeTab === "appointments" && (
          <section className={panelClass}>
            <h3 className="text-xl font-bold text-white mb-2">Patient Appointments</h3>
            <p className="text-sm text-gray-400 mb-6">
              Review and update appointments booked at your hospital.
            </p>

            {appointments.length === 0 ? (
              <p className="text-center text-gray-400 py-10">No appointments found for your hospital.</p>
            ) : (
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <div key={appointment.confirmationNumber} className="glass rounded-xl p-5 border border-white/10">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-lg text-white">{appointment.doctorName}</h4>
                        <p className="text-sm text-cyan-300">{appointment.specialty}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/20 text-cyan-300 text-sm h-fit capitalize">
                        {appointment.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-sm text-gray-300">
                      <p><strong className="text-gray-100">Confirmation:</strong> {appointment.confirmationNumber}</p>
                      <p><strong className="text-gray-100">Patient ID:</strong> {appointment.patientId}</p>
                      <p><strong className="text-gray-100">Date:</strong> {appointment.appointmentDate}</p>
                      <p><strong className="text-gray-100">Time:</strong> {appointment.appointmentTime}</p>
                      <p><strong className="text-gray-100">Fee:</strong> ₹{appointment.consultationFee}</p>
                      <p><strong className="text-gray-100">Problem:</strong> {appointment.problemDescription || "Not provided"}</p>
                    </div>

                    {appointment.status !== "completed" &&
                      appointment.status !== "rejected" &&
                      appointment.status !== "cancelled" && (
                        <div className="flex flex-wrap gap-3 mt-5">
                          {appointment.status !== "confirmed" && (
                            <button onClick={() => updateAppointmentStatus(appointment.confirmationNumber, "confirmed")} className={primaryButton}>
                              Confirm
                            </button>
                          )}
                          <button onClick={() => updateAppointmentStatus(appointment.confirmationNumber, "rejected")} className="bg-red-500/10 border border-red-400/30 text-red-300 px-4 py-2 rounded-lg hover:bg-red-500/20">
                            Reject
                          </button>
                          <button onClick={() => updateAppointmentStatus(appointment.confirmationNumber, "completed")} className="bg-blue-500/10 border border-blue-400/30 text-blue-300 px-4 py-2 rounded-lg hover:bg-blue-500/20">
                            Mark Completed
                          </button>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
