import { Schema, model, models } from "mongoose";

/** One page view. No personal data: `visitor` is a hash that changes every day, so it counts daily uniques only. */
export interface IPageView {
  path: string;
  ref?: string; // referring site's host, only when it isn't this site
  device: "mobile" | "tablet" | "desktop";
  visitor: string;
  signedIn: boolean;
  createdAt: Date;
}

const pageViewSchema = new Schema<IPageView>(
  {
    path: { type: String, required: true },
    ref: String,
    device: { type: String, enum: ["mobile", "tablet", "desktop"], required: true },
    visitor: { type: String, required: true },
    signedIn: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
pageViewSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 86_400 }); // keep a year
pageViewSchema.index({ createdAt: -1, path: 1 });

export const PageView = models?.PageView || model<IPageView>("PageView", pageViewSchema);
