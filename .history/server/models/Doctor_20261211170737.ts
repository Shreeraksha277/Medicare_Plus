
import mongoose, { Schema } from "mongoose";

const doctorSchema = new Schema(
  {
    doctorId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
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

    location: {
      type: String,
      required: true,
    },

    city: {
      type: String,
      required: true,
    },

    schedule: {
      type: String,
      required: true,
    },

    consultationFee: {
      type: Number,
      required: true,
    },

    availability: {
      type: String,
      enum: ["available", "next-day", "busy"],
      default: "available",
    },

    rating: {
      type: Number,
      default: 0,
    },

    reviewCount: {
      type: Number,
      default: 0,
    },

    experience: {
      type: Number,
      required: true,
    },

    qualifications: {
      type: String,
      required: true,
    },

    about: {
      type: String,
      default: "",
    },

    imageUrl: {
      type: String,
      default: "",
    },

    availableSlots: [
      {
        time: {
          type: String,
          required: true,
        },
        available: {
          type: Boolean,
          default: true,
        },
      },
    ],

    languages: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const DoctorModel =
  mongoose.models.Doctor ||
  mongoose.model("Doctor", doctorSchema);
