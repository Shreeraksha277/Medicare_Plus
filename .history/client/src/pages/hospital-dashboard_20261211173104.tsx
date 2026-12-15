
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Building2,
  Users,
  CalendarDays,
  Clock,
  CheckCircle,
  LogOut,
  Plus,
  Stethoscope,
  RefreshCw,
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
  availableSlots: [],
  languages: [],
};

export default function HospitalDashboard() {
  const [, setLocation] = useLocation();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [doctorForm, setDoctorForm] = useState(emptyDoctor);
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
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard."
      );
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
      // Navigate to login even if the session has already expired.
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
      setError(
        err instanceof Error ? err.message : "Unable to save doctor."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteDoctor = async (doctorId: string) => {
    if (!window.confirm("Are you sure you want to delete this doctor?")) {
      return;
    }

    setError("");

    try {
      await api(`/api/hospital/doctors/${doctorId}`, {
        method: "DELETE",
      });

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete doctor."
      );
    }
  };

  const updateAppointmentStatus = async (
    confirmationNumber: string,
    status: "confirmed" | "rejected" | "completed"
  ) => {
    setError("");

    try {
      await api(
        `/api/hospital/appointments/${confirmationNumber}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update appointment."
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Loading hospital dashboard...</p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-red-600">
          {error || "Unable to load hospital dashboard."}
        </p>
        <button
          onClick={() => loadDashboard()}
          className="bg-emerald-700 text-white px-5 py-2 rounded-lg"
        >
          Try Again
        </button>
        <button
          onClick={() => setLocation("/hospital-login")}
          className="text-emerald-700 underline"
        >
          Back to login
        </button>
      </div>
    );
  }

  const stats = [
    {
      label: "Total Doctors",
      value: dashboard.totalDoctors,
      icon: Stethoscope,
      color: "bg-blue-100 text-blue-700",
    },
    {
      label: "Total Appointments",
      value: dashboard.totalAppointments,
      icon: CalendarDays,
      color: "bg-purple-100 text-purple-700",
    },
    {
      label: "Pending Appointments",
      value: dashboard.pendingAppointments,
      icon: Clock,
      color: "bg-amber-100 text-amber-700",
    },
    {
      label: "Completed Appointments",
      value: dashboard.completedAppointments,
      icon: CheckCircle,
      color: "bg-emerald-100 text-emerald-700",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 p-3 rounded-xl">
              <Building2 className="text-emerald-700 h-7 w-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">
                {dashboard.hospital.name}
              </h1>
              <p className="text-sm text-slate-500">
                Hospital Management Portal
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadDashboard}
              className="border px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <RefreshCw size={17} /> Refresh
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <LogOut size={17} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-5 p-4 rounded-lg bg-red-50 text-red-700">
            {error}
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-800">
            Welcome to your dashboard
          </h2>
          <p className="text-slate-500 mt-1">
            Manage your doctors and patient appointments.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="bg-white p-5 rounded-xl shadow-sm border"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-slate-500">{stat.label}</p>
                    <p className="text-3xl font-bold mt-2">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <Icon size={25} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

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
              className={`px-5 py-3 rounded-lg font-medium ${
                activeTab === tab
                  ? "bg-emerald-700 text-white"
                  : "bg-white border text-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border rounded-xl p-6">
              <h3 className="text-lg font-bold mb-4">Hospital Information</h3>
              <div className="space-y-3 text-slate-600">
                <p>
                  <strong className="text-slate-800">Hospital:</strong>{" "}
                  {dashboard.hospital.name}
                </p>
                <p>
                  <strong className="text-slate-800">Location:</strong>{" "}
                  {dashboard.hospital.location || "Not available"}
                </p>
                <p>
                  <strong className="text-slate-800">City:</strong>{" "}
                  {dashboard.hospital.city || "Not available"}
                </p>
                <p>
                  <strong className="text-slate-800">Doctors:</strong>{" "}
                  {dashboard.totalDoctors}
                </p>
              </div>
            </section>

            <section className="bg-white border rounded-xl p-6">
              <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setActiveTab("doctors");
                    openAddDoctor();
                  }}
                  className="w-full bg-emerald-700 text-white p-3 rounded-lg flex items-center justify-center gap-2"
                >
                  <Plus size={18} /> Add a New Doctor
                </button>
                <button
                  onClick={() => setActiveTab("appointments")}
                  className="w-full border p-3 rounded-lg flex items-center justify-center gap-2"
                >
                  <CalendarDays size={18} /> View Appointments
                </button>
              </div>
            </section>
          </div>
        )}

        {activeTab === "doctors" && (
          <section className="bg-white border rounded-xl p-6">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
              <div>
                <h3 className="text-xl font-bold">Manage Doctors</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Add, edit, and remove doctors belonging to your hospital.
                </p>
              </div>

              <button
                onClick={showDoctorForm ? () => setShowDoctorForm(false) : openAddDoctor}
                className="bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
              >
                <Plus size={18} />
                {showDoctorForm ? "Close Form" : "Add Doctor"}
              </button>
            </div>

            {showDoctorForm && (
              <form
                onSubmit={saveDoctor}
                className="bg-slate-50 border rounded-xl p-5 mb-7"
              >
                <h4 className="font-bold text-lg mb-4">
                  {editingDoctorId ? "Edit Doctor" : "Add New Doctor"}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="text-sm font-medium">
                    Doctor Name *
                    <input
                      required
                      value={doctorForm.name}
                      onChange={(e) =>
                        setDoctorForm({ ...doctorForm, name: e.target.value })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="Dr. John Smith"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Specialty *
                    <input
                      required
                      value={doctorForm.specialty}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          specialty: e.target.value,
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="Cardiologist"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Qualifications *
                    <input
                      required
                      value={doctorForm.qualifications}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          qualifications: e.target.value,
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="MBBS, MD"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Experience (years) *
                    <input
                      required
                      type="number"
                      min="0"
                      value={doctorForm.experience}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          experience: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Consultation Fee (₹) *
                    <input
                      required
                      type="number"
                      min="0"
                      value={doctorForm.consultationFee}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          consultationFee: Number(e.target.value),
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Schedule *
                    <input
                      required
                      value={doctorForm.schedule}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          schedule: e.target.value,
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="Mon-Fri, 10 AM - 5 PM"
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Availability
                    <select
                      value={doctorForm.availability}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          availability: e.target.value,
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    >
                      <option value="available">Available</option>
                      <option value="next-day">Next Day</option>
                      <option value="busy">Busy</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium">
                    Image URL
                    <input
                      value={doctorForm.imageUrl}
                      onChange={(e) =>
                        setDoctorForm({
                          ...doctorForm,
                          imageUrl: e.target.value,
                        })
                      }
                      className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="https://example.com/doctor.jpg"
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium mt-4">
                  About Doctor
                  <textarea
                    value={doctorForm.about}
                    onChange={(e) =>
                      setDoctorForm({ ...doctorForm, about: e.target.value })
                    }
                    className="mt-1 w-full border border-slate-300 rounded-lg p-3 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    rows={3}
                    placeholder="Write a short description..."
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-5 bg-emerald-700 text-white px-6 py-3 rounded-lg disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingDoctorId
                    ? "Update Doctor"
                    : "Save Doctor"}
                </button>
              </form>
            )}

            {doctors.length === 0 ? (
              <p className="text-center text-slate-500 py-10">
                No doctors added yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {doctors.map((doctor) => (
                  <div
                    key={doctor.doctorId}
                    className="border rounded-xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="bg-emerald-100 p-3 rounded-full">
                          <Stethoscope className="text-emerald-700" />
                        </div>
                        <div>
                          <h4 className="font-bold">{doctor.name}</h4>
                          <p className="text-sm text-emerald-700">
                            {doctor.specialty}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-slate-600">
                        {doctor.qualifications}
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        {doctor.experience} years experience
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        Consultation fee: ₹{doctor.consultationFee}
                      </p>
                      <p className="text-sm text-slate-600 mt-1">
                        Schedule: {doctor.schedule}
                      </p>
                    </div>

                    <div className="flex gap-3 mt-5">
                      <button
                        onClick={() => openEditDoctor(doctor)}
                        className="flex-1 border border-emerald-700 text-emerald-700 py-2 rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteDoctor(doctor.doctorId)}
                        className="flex-1 bg-red-50 text-red-600 py-2 rounded-lg"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "appointments" && (
          <section className="bg-white border rounded-xl p-6">
            <h3 className="text-xl font-bold mb-2">Patient Appointments</h3>
            <p className="text-sm text-slate-500 mb-6">
              Review and update appointments booked at your hospital.
            </p>

            {appointments.length === 0 ? (
              <p className="text-center text-slate-500 py-10">
                No appointments found for your hospital.
              </p>
            ) : (
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <div
                    key={appointment.confirmationNumber}
                    className="border rounded-xl p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-lg">
                          {appointment.doctorName}
                        </h4>
                        <p className="text-sm text-emerald-700">
                          {appointment.specialty}
                        </p>
                      </div>

                      <span className="px-3 py-1 rounded-full bg-slate-100 text-sm h-fit">
                        {appointment.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-sm text-slate-600">
                      <p>
                        <strong>Confirmation:</strong>{" "}
                        {appointment.confirmationNumber}
                      </p>
                      <p>
                        <strong>Patient ID:</strong> {appointment.patientId}
                      </p>
                      <p>
                        <strong>Date:</strong> {appointment.appointmentDate}
                      </p>
                      <p>
                        <strong>Time:</strong> {appointment.appointmentTime}
                      </p>
                      <p>
                        <strong>Fee:</strong> ₹{appointment.consultationFee}
                      </p>
                      <p>
                        <strong>Problem:</strong>{" "}
                        {appointment.problemDescription || "Not provided"}
                      </p>
                    </div>

                    {appointment.status !== "completed" &&
                      appointment.status !== "rejected" &&
                      appointment.status !== "cancelled" && (
                        <div className="flex flex-wrap gap-3 mt-5">
                          {appointment.status !== "confirmed" && (
                            <button
                              onClick={() =>
                                updateAppointmentStatus(
                                  appointment.confirmationNumber,
                                  "confirmed"
                                )
                              }
                              className="bg-emerald-700 text-white px-4 py-2 rounded-lg"
                            >
                              Confirm
                            </button>
                          )}

                          <button
                            onClick={() =>
                              updateAppointmentStatus(
                                appointment.confirmationNumber,
                                "rejected"
                              )
                            }
                            className="bg-red-50 text-red-600 px-4 py-2 rounded-lg"
                          >
                            Reject
                          </button>

                          <button
                            onClick={() =>
                              updateAppointmentStatus(
                                appointment.confirmationNumber,
                                "completed"
                              )
                            }
                            className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg"
                          >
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
