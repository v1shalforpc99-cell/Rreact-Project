const mongoose = require('mongoose');

const softDeletePlugin = (schema) => {
  schema.add({
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: {
      type: Date,
      default: null
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  });

  // Query helper to include soft-deleted records (used in Trash view)
  schema.query.withDeleted = function () {
    this._includeDeleted = true;
    return this;
  };

  // Query helper to only query soft-deleted records
  schema.query.onlyDeleted = function () {
    this._onlyDeleted = true;
    return this;
  };

  const excludeDeleted = function () {
    if (this._includeDeleted) {
      return;
    }
    if (this._onlyDeleted) {
      this.where({ isDeleted: true });
      return;
    }
    this.where({ isDeleted: false });
  };

  schema.pre('find', excludeDeleted);
  schema.pre('findOne', excludeDeleted);
  schema.pre('findOneAndUpdate', excludeDeleted);
  schema.pre('countDocuments', excludeDeleted);
  schema.pre('count', excludeDeleted);

  // Instance method: soft delete
  schema.methods.softDelete = async function (deletedBy = null) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    if (deletedBy) this.deletedBy = deletedBy;
    return await this.save();
  };

  // Instance method: restore
  schema.methods.restore = async function () {
    this.isDeleted = false;
    this.deletedAt = null;
    this.deletedBy = null;
    return await this.save();
  };
};

module.exports = softDeletePlugin;
