import mongoose, { Document, Schema } from 'mongoose';

export interface AuthTicketDocument extends Document {
  ticket: string;
  token: string;
  createdAt: Date;
}

const AuthTicketSchema = new Schema<AuthTicketDocument>({
  ticket: { type: String, required: true, unique: true, index: true },
  token: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 300 }, // Auto-deletes after 5 min
});

export const AuthTicketModel =
  (mongoose.models.AuthTicket as mongoose.Model<AuthTicketDocument>) ||
  mongoose.model<AuthTicketDocument>('AuthTicket', AuthTicketSchema);
