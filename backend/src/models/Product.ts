import { Schema, model } from 'mongoose';
const productSchema = new Schema({name:{type:String,required:true,trim:true},description:{type:String,required:true},price:{type:Number,required:true,min:0},image:{type:String,required:true},category:{type:String,required:true,index:true},stock:{type:Number,required:true,min:0},isActive:{type:Boolean,default:true}}, {timestamps:true});
export default model('Product',productSchema);
