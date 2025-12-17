import mongoose from "mongoose";
import Message from "./models/Message.js";
import User from "./models/User.js";
import dotenv from "dotenv";

dotenv.config();

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to DB");

        // Specific IDs from logs (HARDCODED STRINGS)
        const idFromLog = "6935855eaa18065f66a9cfd8";
        const contactId = "69354ff6461706e4cd9ef3fc";

        console.log("Testing with RAW STRINGS (Simulating Controller inputs)...");

        // Check messages 
        const count = await Message.countDocuments({
            $or: [
                { senderId: idFromLog, receiverId: contactId },
                { senderId: contactId, receiverId: idFromLog },
            ],
        });
        console.log(`Messages found with String Inputs: ${count}`);

        const messages = await Message.find({
            $or: [
                { senderId: idFromLog, receiverId: contactId },
                { senderId: contactId, receiverId: idFromLog },
            ],
        }).sort({ timestamp: -1 }).limit(5);

        messages.forEach(m => {
            console.log(`[${m.timestamp.toISOString()}] ${m.content} (Sender: ${m.senderId}) (ConvID: ${m.conversationId})`);
        });

    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
    }
};

run();
