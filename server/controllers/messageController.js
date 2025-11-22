import Message from "../models/Message.js";

// Get messages between two users
export const getMessages = async (req, res) => {
  try {
    const { userId } = req.params; // the other user's ID
    const myId = req.userId;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userId },
        { senderId: userId, receiverId: myId },
      ],
    })
      .sort({ timestamp: 1 }); // oldest to newest

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Create a new message (for REST testing)
export const sendMessage = async (req, res) => {
  try {
    const { receiverId, content, type } = req.body;

    const newMessage = new Message({
      senderId: req.userId,
      receiverId,
      content,
      type: type || "text",
    });

    await newMessage.save();
    res.status(201).json(newMessage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
