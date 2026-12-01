const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Student name is required.'], trim: true },
    rollNo: { type: String, required: [true, 'Roll number is required.'], trim: true },
    className: { type: String, required: [true, 'Class is required.'], trim: true, uppercase: true },
    email: { type: String, trim: true, lowercase: true },
  },
  { timestamps: true }
);

studentSchema.index({ rollNo: 1, className: 1 }, { unique: true });

module.exports = mongoose.model('Student', studentSchema);
