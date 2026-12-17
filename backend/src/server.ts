import 'dotenv/config'; import mongoose from 'mongoose'; import app from './app';
const port=Number(process.env.PORT||4000);
mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/cart_checkout')
  .then(()=>{
    console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
    const topology=(mongoose.connection as any).client?.topology?.description?.type;
    console.log(`MongoDB topology: ${topology||'unknown'}; transactions ${topology==='ReplicaSetWithPrimary'||topology==='Sharded'?'available':'unavailable'}`);
    app.listen(port,'0.0.0.0',()=>console.log(`API listening on port ${port}`));
  })
  .catch(err=>{
    console.error(`MongoDB connection failed (${err.name}): ${err.message.replace(/(mongodb(?:\+srv)?:\/\/)[^@]+@/i,'$1[redacted]@')}`);
    process.exit(1);
  });
