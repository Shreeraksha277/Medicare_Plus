
import bcrypt from "bcryptjs";
import { connectDB } from "./db";
import { HospitalAccountModel } from "./models/HospitalAccount";

const hospitals = [
  {
    hospitalId: "city-general",
    email: "citygeneral@medicare.com",
  },
  {
    hospitalId: "apollo-health",
    email: "apollo@medicare.com",
  },
  {
    hospitalId: "heart-care",
    email: "heartcare@medicare.com",
  },
  {
    hospitalId: "metropolitan",
    email: "metropolitan@medicare.com",
  },
  {
    hospitalId: "brain-spine",
    email: "brainspine@medicare.com",
  },
  {
    hospitalId: "childrens-health",
    email: "childrens@medicare.com",
  },
  {
    hospitalId: "skin-care",
    email: "skincare@medicare.com",
  },
  {
    hospitalId: "mental-health",
    email: "mentalhealth@medicare.com",
  },
];

async function seedHospitalAccounts() {
  try {
    await connectDB();

    const password = await bcrypt.hash("Hospital@123", 10);

    for (const hospital of hospitals) {
      await HospitalAccountModel.updateOne(
        { hospitalId: hospital.hospitalId },
        {
          $setOnInsert: {
            hospitalId: hospital.hospitalId,
            email: hospital.email,
            password,
            isActive: true,
          },
        },
        { upsert: true }
      );

      console.log(`Account ready: ${hospital.email}`);
    }

    console.log("All hospital accounts are ready!");
    process.exit(0);

  } catch (error) {
    console.error("Hospital account seeding failed:", error);
    process.exit(1);
  }
}

seedHospitalAccounts();
