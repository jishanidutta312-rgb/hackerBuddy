import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, trim: true, maxlength: 60, default: "" },
    college: { type: String, trim: true, maxlength: 80, default: "" },
    bio: { type: String, trim: true, maxlength: 500, default: "" },
    skills: {
      type: [{ type: String, trim: true, maxlength: 30 }],
      default: [],
      validate: { validator: (list) => list.length <= 15, message: "You can list at most 15 skills." },
    },
    // Small resized image as a data URL (the client shrinks it before upload).
    avatar: { type: String, default: "", maxlength: 200000 },
  },
  { timestamps: true }
);

// What other users may see. Never includes the email or password hash.
userSchema.methods.toPublic = function () {
  return {
    id: this.id,
    name: this.name,
    role: this.role,
    college: this.college,
    bio: this.bio,
    skills: this.skills,
    avatar: this.avatar,
  };
};

// What the logged-in user sees about themselves.
userSchema.methods.toSelf = function () {
  return { ...this.toPublic(), email: this.email };
};

export default mongoose.model("User", userSchema);