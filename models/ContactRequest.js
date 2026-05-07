const mongoose = require("mongoose");

const ContactRequestSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },

    streetAddress: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    zipCode: { type: String, required: true, trim: true },

    serviceDetails: { type: String, required: true, trim: true },
    cleaningType: { type: String, required: true, trim: true },
    arrivalTime: { type: String, required: true, trim: true },

    status: { type: String, default: "NEW" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ContactRequest", ContactRequestSchema);
