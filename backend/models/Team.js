import mongoose from "mongoose";

export const ROLES = [
  "Frontend Dev",
  "Backend & Cloud",
  "AI / ML Engineer",
  "UI/UX Designer",
  "Smart Contract Dev",
  "DevOps / Infra",
];

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    pitch: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
    hackathon: { type: mongoose.Schema.Types.ObjectId, ref: "Hackathon", default: null },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: {
      type: [
        {
          _id: false,
          user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
          joinedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    capacity: { type: Number, required: true, min: 2, max: 5, default: 4 },
    openRoles: { type: [{ type: String, enum: ROLES }], default: [] },
    repoUrl: { type: String, default: "" },
    discordUrl: { type: String, default: "", maxlength: 100 },
  },
  { timestamps: true }
);

teamSchema.index({ hackathon: 1 });
teamSchema.index({ "members.user": 1 });

export default mongoose.model("Team", teamSchema);