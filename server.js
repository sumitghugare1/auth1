import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/authroutes.js';

dotenv.config();

connectDB();



const app=express();

app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use('/api/auth', authRoutes);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

process.on('unhandledRejection', (error, promise) => {
    console.log(`Error: ${error.message}`);
    server.close(() => process.exit(1));
});

export default app;