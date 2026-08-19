const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  id: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  department: { type: String },
  timetable: { type: mongoose.Schema.Types.Mixed } // Stores the generated timetable object
}, { _id: false });

const configSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  department: { type: String, default: '' },
  sectionsPerYear: { 
    type: Map, 
    of: [String],
    default: { 1: ['A', 'B'], 2: ['A', 'B'], 3: ['A', 'B'] }
  },
  subjects: {
    type: Map,
    of: [mongoose.Schema.Types.Mixed],
    default: { 1: [], 2: [], 3: [] }
  },
  teachers: { type: [mongoose.Schema.Types.Mixed], default: [] },
  classrooms: { type: [mongoose.Schema.Types.Mixed], default: [] },
  slots: { 
    type: [String], 
    default: ['9:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '12:00 - 1:00', '2:00 - 3:00', '3:00 - 4:00']
  },
  days: { 
    type: [String], 
    default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  manualFixes: { type: [mongoose.Schema.Types.Mixed], default: [] },
  history: { type: [historySchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Config', configSchema);
