import express from 'express'; import cors from 'cors'; import helmet from 'helmet'; import rateLimit from 'express-rate-limit'; import mongoose from 'mongoose'; import {createHash} from 'node:crypto'; import { z } from 'zod'; import Product from './models/Product'; import Order from './models/Order';
const app=express(); app.use(helmet());
const configuredOrigins=(process.env.FRONTEND_ORIGIN||'http://localhost:5173').split(',').map(origin=>origin.trim()).filter(Boolean);
const developmentOrigins=process.env.NODE_ENV==='production'?[]:['http://localhost:5173','http://localhost:5174','http://127.0.0.1:5173','http://127.0.0.1:5174'];
app.use(cors({origin:[...new Set([...configuredOrigins,...developmentOrigins])]})); app.use(express.json({limit:'20kb'}));
app.get('/api/health',(_req,res)=>res.json({success:true,data:{status:'ok',database:mongoose.connection.readyState===1?'connected':'disconnected'}}));
app.get('/api/categories',async(_req,res,next)=>{try{res.json({success:true,data:await Product.distinct('category',{isActive:true})})}catch(e){next(e)}});
app.get('/api/products',async(req,res,next)=>{try{const filter:any={isActive:true};if(req.query.category)filter.category=req.query.category;if(req.query.search)filter.name={$regex:String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'};const sort:any=req.query.sort==='price-asc'?{price:'asc'}:req.query.sort==='price-desc'?{price:'desc'}:{};res.json({success:true,data:await Product.find(filter).sort(sort)})}catch(e){next(e)}});
app.get('/api/products/:id',async(req,res,next)=>{try{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({success:false,error:'Invalid product ID'});const p=await Product.findOne({_id:req.params.id,isActive:true});if(!p)return res.status(404).json({success:false,error:'Product not found'});res.json({success:true,data:p})}catch(e){next(e)}});
const checkout=z.object({customer:z.object({name:z.string().trim().min(2),email:z.string().email(),phone:z.string().regex(/^[6-9]\d{9}$/)}),shippingAddress:z.object({address:z.string().trim().min(5),city:z.string().trim().min(2),state:z.string().trim().min(2),pincode:z.string().regex(/^[1-9]\d{5}$/)}),items:z.array(z.object({productId:z.string().regex(/^[a-f\d]{24}$/i),quantity:z.number().int().min(1).max(99)})).min(1)});
const idempotencyKeySchema=z.string().uuid();
const sha256=(value:string)=>createHash('sha256').update(value).digest('hex');
app.post('/api/orders',rateLimit({windowMs:15*60*1000,max:20}),async(req,res,next)=>{
  let session:mongoose.ClientSession|undefined;
  let keyHash='';
  try{
    const input=checkout.parse(req.body);
    const key=idempotencyKeySchema.parse(req.get('Idempotency-Key'));
    keyHash=sha256(key);
    const requestHash=sha256(JSON.stringify(input));
    session=await mongoose.startSession();
    let createdOrder:any;
    let replayed=false;
    await session.withTransaction(async()=>{
      const existing=await Order.findOne({idempotencyKeyHash:keyHash}).select('+requestHash').session(session!);
      if(existing){
        if(existing.requestHash!==requestHash)throw Object.assign(new Error('Idempotency key was already used for a different checkout'),{status:409});
        createdOrder=existing;replayed=true;return;
      }
      const items=[];
      for(const line of input.items){
        const p=await Product.findOneAndUpdate({_id:line.productId,isActive:true,stock:{$gte:line.quantity}},{$inc:{stock:-line.quantity}},{returnDocument:'after',session});
        if(!p)throw Object.assign(new Error('Product unavailable or insufficient stock'),{status:409});
        items.push({productId:p._id,name:p.name,price:p.price,quantity:line.quantity,image:p.image});
      }
      const subtotal=items.reduce((sum,i)=>sum+i.price*i.quantity,0);
      const [order]=await Order.create([{orderNumber:`ORD-${Date.now()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`,idempotencyKeyHash:keyHash,requestHash,customer:input.customer,shippingAddress:input.shippingAddress,items,subtotal,total:subtotal}],{session});
      createdOrder=order;
    });
    if(!createdOrder)throw new Error('Order transaction completed without an order');
    const publicOrder=createdOrder.toObject();delete publicOrder.idempotencyKeyHash;delete publicOrder.requestHash;
    res.status(replayed?200:201).json({success:true,data:publicOrder});
  }catch(e:any){
    if(session){await session.endSession();session=undefined}
    if(e?.code===11000&&keyHash){
      try{
        const existing=await Order.findOne({idempotencyKeyHash:keyHash}).select('+requestHash');
        if(existing){
          const parsed=checkout.parse(req.body);const requestHash=sha256(JSON.stringify(parsed));
          if(existing.requestHash!==requestHash)return res.status(409).json({success:false,error:'Idempotency key was already used for a different checkout'});
          const {idempotencyKeyHash:_,requestHash:__,...publicOrder}=existing.toObject();
          return res.status(200).json({success:true,data:publicOrder});
        }
      }catch(recoveryError){return next(recoveryError)}
    }
    next(e)
  }
  finally{if(session)await session.endSession()}
});
app.get('/api/orders/:id',async(req,res,next)=>{try{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({success:false,error:'Invalid order ID'});const order=await Order.findById(req.params.id);if(!order)return res.status(404).json({success:false,error:'Order not found'});res.json({success:true,data:order})}catch(e){next(e)}});
app.use((_req,res)=>res.status(404).json({success:false,error:'Route not found'}));app.use((err:any,_req:any,res:any,_next:any)=>{const status=err instanceof z.ZodError?400:(Number.isInteger(err.status)&&err.status>=400&&err.status<500?err.status:500);const message=err instanceof z.ZodError?err.issues.map((i:any)=>`${i.path.join('.')}: ${i.message}`).join(', '):status<500?err.message:'Internal server error';if(status===500)console.error('Unhandled API error:',err);res.status(status).json({success:false,error:message})});export default app;
