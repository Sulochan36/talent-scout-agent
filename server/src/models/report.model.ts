
import mongoose, { Schema } from "mongoose";

const MarketReportDocumentSchema = new Schema(
    {
        requestId: {
            type: String,
            required: true,
            unique: true,
        },

        report: {
            type: Schema.Types.Mixed,
            required: true,
        },

        markdown: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

export const MarketReportDocument = mongoose.model(
    "MarketReport",
    MarketReportDocumentSchema
);
