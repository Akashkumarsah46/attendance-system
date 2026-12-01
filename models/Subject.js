const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Subject name is required.'], trim: true },
    code: { type: String, required: [true, 'Subject code is required.'], trim: true, uppercase: true, unique: true },
    className: { type: String, required: [true, 'Class is required.'], trim: true, uppercase: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);
