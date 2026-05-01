const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Modern Mongoose versions do not need or support useNewUrlParser and useUnifiedTopology
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected successfully! Host: ${conn.connection.host}`);
    } catch (error) {
        console.error(`MongoDB Connection Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
