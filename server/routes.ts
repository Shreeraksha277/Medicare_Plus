
import bcrypt from "bcryptjs";
import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

import {
  insertPatientSchema,
  insertAppointmentSchema,
  insertDoctorSchema,
} from "@shared/schema";

import { z } from "zod";

import { HospitalAccountModel } from "./models/HospitalAccount";
import { DoctorModel } from "./models/Doctor";
import { AppointmentModel } from "./models/Appointment";

// Convert MongoDB doctor document into frontend doctor format
function formatDoctor(doc: any) {
  const data = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, __v, doctorId, createdAt, updatedAt, ...rest } = data;

  return {
    ...rest,
    id: doctorId,
    doctorId: doctorId,
  };
}

export async function registerRoutes(app: Express): Promise<Server> {

  // ==========================================
  // HOSPITAL AUTHENTICATION MIDDLEWARE
  // ==========================================

  const requireHospital = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const hospitalId = (req.session as any).hospitalId;

    if (!hospitalId) {
      return res.status(401).json({
        message: "Please log in as a hospital",
      });
    }

    next();
  };

  // ==========================================
  // PATIENT REGISTRATION
  // ==========================================

  app.post("/api/patients", async (req, res) => {
    try {
      const existing = await storage.getPatientByEmail(req.body.email);

      if (existing) {
        return res.status(409).json({
          message: "Email already registered",
        });
      }

      const patientData = insertPatientSchema.parse(req.body);
      const hashedPassword = await bcrypt.hash(patientData.password, 10);

      const patient = await storage.createPatient({
        ...patientData,
        password: hashedPassword,
      });

      const { password: _, ...safePatient } = patient;
      res.json(safePatient);

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid patient data",
          errors: error.errors,
        });
      }

      res.status(500).json({
        message: "Failed to create patient",
      });
    }
  });

  // ==========================================
  // PATIENT LOGIN
  // ==========================================

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { identifier, password } = req.body;

      if (!identifier || !password) {
        return res.status(400).json({
          message: "Identifier and password required",
        });
      }

      let patient = await storage.getPatientByEmail(identifier);

      if (!patient) {
        patient = await storage.getPatientByPatientId(identifier);
      }

      if (!patient) {
        return res.status(404).json({
          message: "Patient not found",
        });
      }

      const passwordMatches = await bcrypt.compare(
        password,
        patient.password
      );

      if (!passwordMatches) {
        return res.status(401).json({
          message: "Incorrect password",
        });
      }

      const { password: _, ...safePatient } = patient;
      res.json(safePatient);

    } catch (error) {
      res.status(500).json({
        message: "Login failed",
      });
    }
  });

  // ==========================================
  // HOSPITAL LOGIN
  // ==========================================

  app.post("/api/hospital/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          message: "Email and password are required",
        });
      }

      const account = await HospitalAccountModel.findOne({
        email: email.trim().toLowerCase(),
      });

      if (!account || !account.isActive) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      const passwordMatches = await bcrypt.compare(
        password,
        account.password
      );

      if (!passwordMatches) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      const hospital = await storage.getHospitalById(
        account.hospitalId
      );

      if (!hospital) {
        return res.status(404).json({
          message: "Hospital details not found",
        });
      }

      await new Promise<void>((resolve, reject) => {
        (req.session as any).regenerate((error: any) => {
          if (error) reject(error);
          else resolve();
        });
      });

      (req.session as any).hospitalId = account.hospitalId;

      res.json({
        message: "Hospital login successful",
        hospital,
      });

    } catch (error) {
      console.error("Hospital login error:", error);

      res.status(500).json({
        message: "Hospital login failed",
      });
    }
  });

  // ==========================================
  // CURRENT HOSPITAL PROFILE
  // ==========================================

  app.get("/api/hospital/me", requireHospital, async (req, res) => {
    try {
      const hospitalId = (req.session as any).hospitalId;
      const hospital = await storage.getHospitalById(hospitalId);

      if (!hospital) {
        return res.status(404).json({
          message: "Hospital not found",
        });
      }

      res.json({ hospital });

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve hospital profile",
      });
    }
  });

  // ==========================================
  // HOSPITAL LOGOUT
  // ==========================================

  app.post("/api/hospital/logout", (req, res) => {
    req.session.destroy((error) => {
      if (error) {
        return res.status(500).json({
          message: "Logout failed",
        });
      }

      res.clearCookie("connect.sid");

      res.json({
        message: "Hospital logged out successfully",
      });
    });
  });

  // ==========================================
  // HOSPITAL DASHBOARD
  // ==========================================

  app.get("/api/hospital/dashboard", requireHospital, async (req, res) => {
    try {
      const hospitalId = (req.session as any).hospitalId;

      const hospital = await storage.getHospitalById(hospitalId);

      if (!hospital) {
        return res.status(404).json({
          message: "Hospital not found",
        });
      }

      // Ensure sample doctors are initialized
      await storage.getAllDoctors();

      const [doctors, appointments] = await Promise.all([
        DoctorModel.find({ hospitalId }).lean(),
        AppointmentModel.find({ hospitalId }).lean(),
      ]);

      res.json({
        hospital,
        totalDoctors: doctors.length,
        totalAppointments: appointments.length,
        upcomingAppointments: appointments.filter(
          (a) => a.status === "upcoming" || a.status === "confirmed"
        ).length,
        completedAppointments: appointments.filter(
          (a) => a.status === "completed"
        ).length,
        pendingAppointments: appointments.filter(
          (a) => a.status === "upcoming"
        ).length,
      });

    } catch (error) {
      console.error("Hospital dashboard error:", error);

      res.status(500).json({
        message: "Failed to load hospital dashboard",
      });
    }
  });

  // ==========================================
  // VIEW HOSPITAL DOCTORS
  // ==========================================

  app.get("/api/hospital/doctors", requireHospital, async (req, res) => {
    try {
      const hospitalId = (req.session as any).hospitalId;

      // Ensure sample doctors are initialized
      await storage.getAllDoctors();

      const doctors = await DoctorModel.find({ hospitalId }).lean();

      res.json(doctors.map(formatDoctor));

    } catch (error) {
      console.error("Get hospital doctors error:", error);

      res.status(500).json({
        message: "Failed to retrieve hospital doctors",
      });
    }
  });

  // ==========================================
  // ADD DOCTOR
  // ==========================================

  app.post("/api/hospital/doctors", requireHospital, async (req, res) => {
    try {
      const hospitalId = (req.session as any).hospitalId;

      const hospital = await storage.getHospitalById(hospitalId);

      if (!hospital) {
        return res.status(404).json({
          message: "Hospital not found",
        });
      }

      const doctorData = insertDoctorSchema.parse(req.body);

      const doctorId =
        `dr-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

      const doctor = await DoctorModel.create({
        ...doctorData,
        doctorId,
        hospitalId: hospital.id,
        hospital: hospital.name,
        location: hospital.location,
        city: hospital.city,
        rating: 0,
        reviewCount: 0,
      });

      res.status(201).json({
        message: "Doctor added successfully",
        doctor: formatDoctor(doctor),
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid doctor details",
          errors: error.errors,
        });
      }

      console.error("Add doctor error:", error);

      res.status(500).json({
        message: "Failed to add doctor",
      });
    }
  });

  // ==========================================
  // EDIT DOCTOR
  // ==========================================

  app.put(
    "/api/hospital/doctors/:doctorId",
    requireHospital,
    async (req, res) => {
      try {
        const hospitalId = (req.session as any).hospitalId;
        const doctorData = insertDoctorSchema.parse(req.body);

        const doctor = await DoctorModel.findOneAndUpdate(
          {
            doctorId: req.params.doctorId,
            hospitalId,
          },
          {
            $set: doctorData,
          },
          {
            new: true,
            runValidators: true,
          }
        );

        if (!doctor) {
          return res.status(404).json({
            message: "Doctor not found in your hospital",
          });
        }

        res.json({
          message: "Doctor updated successfully",
          doctor: formatDoctor(doctor),
        });

      } catch (error) {
        if (error instanceof z.ZodError) {
          return res.status(400).json({
            message: "Invalid doctor details",
            errors: error.errors,
          });
        }

        console.error("Update doctor error:", error);

        res.status(500).json({
          message: "Failed to update doctor",
        });
      }
    }
  );

  // ==========================================
  // DELETE DOCTOR
  // ==========================================

  app.delete(
    "/api/hospital/doctors/:doctorId",
    requireHospital,
    async (req, res) => {
      try {
        const hospitalId = (req.session as any).hospitalId;
        const doctorId = req.params.doctorId;

        console.log("Delete doctor request:", {
          doctorId,
          hospitalId,
        });

        const doctor = await DoctorModel.findOneAndDelete({
          doctorId,
          hospitalId,
        });

        if (!doctor) {
          return res.status(404).json({
            message: "Doctor not found in your hospital",
          });
        }

        res.json({
          message: "Doctor deleted successfully",
        });

      } catch (error) {
        console.error("Delete doctor error:", error);

        res.status(500).json({
          message: "Failed to delete doctor",
        });
      }
    }
  );

  // ==========================================
  // VIEW HOSPITAL APPOINTMENTS
  // ==========================================

  app.get(
    "/api/hospital/appointments",
    requireHospital,
    async (req, res) => {
      try {
        const hospitalId = (req.session as any).hospitalId;

        const appointments = await AppointmentModel.find({ hospitalId })
          .sort({ createdAt: -1 })
          .lean();

        res.json(appointments);

      } catch (error) {
        res.status(500).json({
          message: "Failed to retrieve hospital appointments",
        });
      }
    }
  );

  // ==========================================
  // UPDATE HOSPITAL APPOINTMENT STATUS
  // ==========================================

  app.patch(
    "/api/hospital/appointments/:confirmationNumber/status",
    requireHospital,
    async (req, res) => {
      try {
        const hospitalId = (req.session as any).hospitalId;
        const { status } = req.body;

        const allowedStatuses = [
          "confirmed",
          "rejected",
          "completed",
        ];

        if (!allowedStatuses.includes(status)) {
          return res.status(400).json({
            message: "Invalid appointment status",
          });
        }

        const appointment = await AppointmentModel.findOneAndUpdate(
          {
            confirmationNumber: req.params.confirmationNumber,
            hospitalId,
          },
          {
            $set: { status },
          },
          {
            new: true,
          }
        );

        if (!appointment) {
          return res.status(404).json({
            message: "Appointment not found in your hospital",
          });
        }

        res.json({
          message: "Appointment status updated successfully",
          appointment,
        });

      } catch (error) {
        res.status(500).json({
          message: "Failed to update appointment status",
        });
      }
    }
  );

  // ==========================================
  // GET PATIENT BY ID
  // ==========================================

  app.get("/api/patients/:patientId", async (req, res) => {
    try {
      const patient = await storage.getPatientByPatientId(
        req.params.patientId
      );

      if (!patient) {
        return res.status(404).json({
          message: "Patient not found",
        });
      }

      const { password: _, ...safePatient } = patient;
      res.json(safePatient);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve patient",
      });
    }
  });

  // ==========================================
  // GET ALL PATIENTS
  // ==========================================

  app.get("/api/patients", async (_req, res) => {
    try {
      const all = await storage.getAllPatients();

      res.json(
        all.map(({ password: _, ...patient }) => patient)
      );

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve patients",
      });
    }
  });

  // ==========================================
  // SEARCH DOCTORS
  // ==========================================

  app.get("/api/doctors", async (req, res) => {
    try {
      const { specialty, location, name } = req.query;

      const doctors = await storage.searchDoctors(
        specialty as string,
        location as string,
        name as string
      );

      res.json(doctors);

    } catch (error) {
      res.status(500).json({
        message: "Failed to search doctors",
      });
    }
  });

  // ==========================================
  // GET DOCTOR BY ID
  // ==========================================

  app.get("/api/doctors/:id", async (req, res) => {
    try {
      const doctor = await storage.getDoctorById(req.params.id);

      if (!doctor) {
        return res.status(404).json({
          message: "Doctor not found",
        });
      }

      res.json(doctor);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve doctor",
      });
    }
  });

  // ==========================================
  // GET HOSPITALS
  // ==========================================

  app.get("/api/hospitals", async (req, res) => {
    try {
      const { city } = req.query;
      const hospitals = await storage.getHospitals(city as string);

      res.json(hospitals);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve hospitals",
      });
    }
  });

  // ==========================================
  // GET HOSPITAL BY ID
  // ==========================================

  app.get("/api/hospitals/:id", async (req, res) => {
    try {
      const hospital = await storage.getHospitalById(req.params.id);

      if (!hospital) {
        return res.status(404).json({
          message: "Hospital not found",
        });
      }

      res.json(hospital);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve hospital",
      });
    }
  });

  // ==========================================
  // CREATE PATIENT APPOINTMENT
  // ==========================================

  app.post("/api/appointments", async (req, res) => {
    try {
      const appointmentData = insertAppointmentSchema.parse(req.body);

      const appointment = await storage.createAppointment(
        appointmentData
      );

      res.json(appointment);

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid appointment data",
          errors: error.errors,
        });
      }

      console.error("Appointment creation error:", error);

      res.status(500).json({
        message: "Failed to create appointment",
      });
    }
  });

  // ==========================================
  // GET PATIENT APPOINTMENTS
  // ==========================================

  app.get("/api/appointments/patient/:patientId", async (req, res) => {
    try {
      const appointments = await storage.getAppointmentsByPatientId(
        req.params.patientId
      );

      res.json(appointments);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve appointments",
      });
    }
  });

  // ==========================================
  // GET ALL APPOINTMENTS (ADMIN)
  // ==========================================

  app.get("/api/appointments", async (_req, res) => {
    try {
      const appointments = await storage.getAllAppointments();

      res.json(appointments);

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve appointments",
      });
    }
  });

  // ==========================================
  // UPDATE APPOINTMENT STATUS (ADMIN)
  // ==========================================

  app.patch(
    "/api/appointments/:confirmationNumber/status",
    async (req, res) => {
      try {
        const { status } = req.body;

        if (
          !["upcoming", "confirmed", "rejected", "completed", "cancelled"].includes(status)
        ) {
          return res.status(400).json({
            message: "Invalid appointment status",
          });
        }

        await storage.updateAppointmentStatus(
          req.params.confirmationNumber,
          status
        );

        res.json({
          message: "Status updated",
        });

      } catch (error) {
        res.status(500).json({
          message: "Failed to update status",
        });
      }
    }
  );

  // ==========================================
  // ADMIN STATS
  // ==========================================

  app.get("/api/admin/stats", async (_req, res) => {
    try {
      const [patients, appointments, doctors, hospitals] =
        await Promise.all([
          storage.getAllPatients(),
          storage.getAllAppointments(),
          storage.getAllDoctors(),
          storage.getHospitals(),
        ]);

      res.json({
        totalPatients: patients.length,
        totalAppointments: appointments.length,
        totalDoctors: doctors.length,
        totalHospitals: hospitals.length,
        upcomingAppointments: appointments.filter(
          (a) => a.status === "upcoming"
        ).length,
        completedAppointments: appointments.filter(
          (a) => a.status === "completed"
        ).length,
      });

    } catch (error) {
      res.status(500).json({
        message: "Failed to retrieve stats",
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
