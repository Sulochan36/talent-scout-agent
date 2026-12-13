
import mongoose, { Schema } from "mongoose";

const HiringResearchSchema = new Schema(
    {
        requestId: {
            type: String,
            required: true,
            unique: true,
        },

        request: {
            type: Schema.Types.Mixed,
            required: true,
        },

        threadId: {
            type: String,
            required: true,
        },

        status: {
            type: String,
            enum: [
                "running",
                "waiting_for_input",
                "completed",
                "failed",
            ],
            default: "running",
        },

        questions: {
            type: [String],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

export const HiringResearch = mongoose.model("HiringResearch",HiringResearchSchema );
