import { Schema, model } from 'mongoose';
const orderSchema = new Schema({orderNumber:{type:String,required:true,unique:true},idempotencyKeyHash:{type:String,unique:true,sparse:true,select:false},requestHash:{type:String,required:true,select:false},customer:{name:String,email:String,phone:String},shippingAddress:{address:String,city:String,state:String,pincode:String},items:[{productId:Schema.Types.ObjectId,name:String,price:Number,quantity:Number,image:String}],subtotal:{type:Number,required:true},total:{type:Number,required:true},paymentMethod:{type:String,default:'Pay on Delivery'},status:{type:String,default:'Placed'}},{timestamps:true});
orderSchema.index({createdAt:-1});
export default model('Order',orderSchema);
