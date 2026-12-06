const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    sections: [
      {
        name: { type: String, required: true },
        capacity: { type: Number, default: 40 }
      }
    ],
    classTeacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null
    },
    courseFee: {
      type: Number,
      default: 30000
    },
    description: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

classSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Class', classSchema);
