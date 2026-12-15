
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const patientSchema = new Schema(
  {
    patientId: {
      type: String,
      required: true,
      unique: true,
    },
    fullName: { type: String, required: true },
    gender: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    bloodGroup: { type: String, required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    height: { type: Number, required: true },
    weight: { type: Number, required: true },
    existingDiseases: { type: String, default: null },
    allergies: { type: String, default: null },
    password: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type PatientDocument = InferSchemaType<typeof patientSchema>;

export const PatientModel =
  mongoose.models.Patient ||
  mongoose.model("Patient", patientSchema);
