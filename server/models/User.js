const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const softDeletePlugin = require('../plugins/softDelete');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true
    },
    password: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ['admin', 'student', 'teacher'],
      default: 'student',
      index: true
    },
    avatar: {
      type: String,
      default: ''
    },
    phone: {
      type: String,
      default: ''
    },
    pinnedFilters: [
      {
        id: String,
        label: String,
        color: String,
        filterType: String,
        value: String
      }
    ],
    autoLockEnabled: {
      type: Boolean,
      default: false
    },
    autoLockMinutes: {
      type: Number,
      default: 15
    },
    isActive: {
      type: Boolean,
      default: true
    },
    refreshTokens: [String],
    lastLogin: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

userSchema.plugin(softDeletePlugin);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
