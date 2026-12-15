
import mongoose, { Schema } from "mongoose";

const appointmentSchema = new Schema(
  {
    confirmationNumber: {
      type: String,
      required: true,
      unique: true,
    },

    patientId: {
      type: String,
      required: true,
      index: true,
    },

    doctorId: {
      type: String,
      required: true,
    },

    doctorName: {
      type: String,
      required: true,
    },

    specialty: {
      type: String,
      required: true,
    },

    hospital: {
      type: String,
      required: true,
    },

    hospitalId: {
      type: String,
      required: true,
      index: true,
    },

    appointmentDate: {
      type: String,
      required: true,
    },

    appointmentTime: {
      type: String,
      required: true,
    },

    consultationFee: {
      type: Number,
      required: true,
    },

    problemDescription: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["upcoming", "confirmed", "rejected", "completed", "cancelled"],
      default: "upcoming",
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

export const AppointmentModel =
  mongoose.models.Appointment ||
  mongoose.model("Appointment", appointmentSchema);
