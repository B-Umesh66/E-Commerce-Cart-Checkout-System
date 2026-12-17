import 'dotenv/config'; import mongoose from 'mongoose'; import app from './app';
const port=Number(process.env.PORT||4000); mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/cart_checkout').then(()=>app.listen(port,'0.0.0.0',()=>console.log(`API listening on ${port}`))).catch(err=>{console.error('Database connection failed',err);process.exit(1)});
