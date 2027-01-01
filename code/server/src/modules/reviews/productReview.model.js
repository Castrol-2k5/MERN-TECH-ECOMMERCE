import mongoose from 'mongoose';

const { Schema } = mongoose;
const schema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required() { return !this.isDemo; } },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required() { return !this.isDemo; } },
  rating: { type: Number, min: 1, max: 5, required: true, validate: Number.isInteger },
  comment: { type: String, trim: true, minlength: 10, maxlength: 1000, required: true },
  isDemo: { type: Boolean, default: false, immutable: true },
  demoKey: String
}, { timestamps: true });

schema.index({ productId: 1, customerId: 1 }, {
  unique: true, partialFilterExpression: { isDemo: false }
});
schema.index({ productId: 1, demoKey: 1 }, {
  unique: true, partialFilterExpression: { isDemo: true }
});
schema.index({ productId: 1, isDemo: 1, createdAt: -1, _id: -1 });

export const ProductReview = mongoose.model('ProductReview', schema);
