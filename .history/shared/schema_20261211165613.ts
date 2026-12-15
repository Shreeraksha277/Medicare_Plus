
import { z } from "zod";

// Patient registration validation
export const insertPatientSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  gender: z.string().min(1),
  dateOfBirth: z.string().min(1),
  bloodGroup: z.string().min(1),
  email: z.string().email("Enter a valid email"),
  phoneNumber: z.string().min(1),
  address: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  height: z.coerce.number().positive(),
  weight: z.coerce.number().positive(),
  existingDiseases: z.string().nullable().optional(),
  allergies: z.string().nullable().optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type InsertPatient = z.infer<typeof insertPatientSchema>;

export interface Patient extends InsertPatient {
  id: string;
  patientId: string;
  existingDiseases: string | null;
  allergies: string | null;
  createdAt: Date;
}

// Appointment validation
export const insertAppointmentSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  doctorName: z.string().min(1),
  specialty: z.string().min(1),
  hospital: z.string().min(1),
  appointmentDate: z.string().min(1),
  appointmentTime: z.string().min(1),
  consultationFee: z.coerce.number().nonnegative(),
  problemDescription: z.string().nullable().optional(),
  status: z.string().optional(),
});

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;

export interface Appointment extends InsertAppointment {
  id: string;
  confirmationNumber: string;
  hospitalId: string;
  problemDescription: string | null;
  status: string;
  createdAt: Date;
}

// Doctor and hospital display types
export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  hospitalId: string;
  location: string;
  city: string;
  schedule: string;
  consultationFee: number;
  availability: "available" | "next-day" | "busy";
  rating: number;
  reviewCount: number;
  experience: number;
  qualifications: string;
  about: string;
  imageUrl: string;
  availableSlots: TimeSlot[];
  languages: string[];
}

export interface Hospital {
  id: string;
  name: string;
  location: string;
  city: string;
  address: string;
  rating: number;
  reviewCount: number;
  availableDoctors: number;
  totalBeds: number;
  specialties: string[];
  emergency: boolean;
  phone: string;
  imageColor: string;
  established: number;
  accreditation: string;
}
