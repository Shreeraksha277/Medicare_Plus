
import mongoose, { Schema } from "mongoose";

const hospitalAccountSchema = new Schema(
  {
    hospitalId: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

export const HospitalAccountModel =
  mongoose.models.HospitalAccount ||
  mongoose.model("HospitalAccount", hospitalAccountSchema);
