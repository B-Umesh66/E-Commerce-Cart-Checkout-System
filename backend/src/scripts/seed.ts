import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product';

type SeedProduct=[name:string,description:string,category:string,price:number,stock:number,imageId:string];
const records:SeedProduct[]=[
  ['Everyday Ceramic Mug','A tactile stoneware mug for your daily coffee ritual.','Home',1299,32,'photo-1514228742587-6b1558fcca3d'],
  ['Linen Cushion Cover','Soft washed linen in a calm natural tone.','Home',2499,20,'photo-1616486338812-3dadae4b4ace'],
  ['Minimal Desk Lamp','Warm diffused light with a clean metal profile.','Home',5499,12,'photo-1507473885765-e6ed057f782c'],
  ['Canvas Market Tote','Durable cotton canvas with roomy everyday capacity.','Accessories',1899,40,'photo-1590874103328-eac38a683ce7'],
  ['Leather Card Holder','Slim full grain leather with four card slots.','Accessories',3299,18,'photo-1627123424574-724758594e93'],
  ['Wool Blend Scarf','A soft, lightweight layer for cooler days.','Accessories',4599,15,'photo-1601924994987-69e26d50dc26'],
  ['Pour Over Coffee Set','Glass dripper and carafe for a slower brew.','Kitchen',3899,14,'photo-1495474472287-4d71bcdd2085'],
  ['Acacia Serving Board','Solid acacia board for serving and prep.','Kitchen',2799,22,'photo-1547592180-85f173990554'],
  ['Insulated Bottle','Double wall stainless steel, keeps drinks cold.','Kitchen',3199,26,'photo-1602143407151-7111542de6e8'],
  ['Botanical Hand Wash','Gentle plant based cleanser with a fresh scent.','Wellness',1499,35,'photo-1608571423902-eed4a5ad8108'],
  ['Soy Candle','Small batch candle with cedar and citrus notes.','Wellness',2199,24,'photo-1603006905003-be475563bc59'],
  ['Daily Journal','Lay flat recycled paper notebook with 160 pages.','Stationery',1199,50,'photo-1517842645767-c639042777db'],
];

async function run(){
  await mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/cart_checkout');
  await Product.bulkWrite(records.map(([name,description,category,price,stock,imageId])=>({
    updateOne:{filter:{name},update:{$set:{image:`https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=900&h=1100&q=85`},$setOnInsert:{name,description,category,price,stock,isActive:true}},upsert:true}
  })));
  console.log(`Seeded or verified ${records.length} sample products`);
  await mongoose.disconnect();
}
run().catch(async e=>{console.error(e);await mongoose.disconnect();process.exit(1)});
