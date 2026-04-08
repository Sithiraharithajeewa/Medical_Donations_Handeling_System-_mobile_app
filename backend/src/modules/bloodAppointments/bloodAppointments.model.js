const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    donorName: { type: String, trim: true, required: true },
    donorEmail: { type: String, trim: true, lowercase: true, default: '' },
    donorBloodGroup: { type: String, trim: true, default: '' },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', default: null, index: true },
    hospitalName: { type: String, trim: true, default: '' },
    hospitalRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', default: null, index: true },
    requestedBloodGroup: { type: String, trim: true, default: '' },
    donationType: { type: String, trim: true, default: 'REGULAR' },
    appointmentDate: { type: Date, required: true },
    timeSlot: { type: String, trim: true, default: '' },
    contactNumber: { type: String, trim: true, default: '' },
    fullName: { type: String, trim: true, default: '' },
    nic: { type: String, trim: true, default: '' },
    dob: { type: String, trim: true, default: '' },
    gender: { type: String, trim: true, default: '' },
    weightKg: { type: Number, default: 0 },
    recentActivities: { type: [String], default: [] },
    currentHealth: { type: [String], default: [] },
    infectiousHistory: { type: [String], default: [] },
    eligibilityConfirmed: { type: Boolean, default: false },
    plannedUnits: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['APPLIED', 'MATCHED', 'SCHEDULED', 'REJECTED', 'COMPLETED', 'CANCELLED'],
      default: 'APPLIED',
      index: true,
    },
    remarks: { type: String, trim: true, default: '' },
    rejectionReason: { type: String, trim: true, default: '' },
    unitsCollected: { type: Number, default: 0 },
    matchedAt: { type: Date, default: null },
    scheduledAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports =
  mongoose.models.BloodAppointment ||
  mongoose.model('BloodAppointment', appointmentSchema);
