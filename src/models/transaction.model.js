const mongoose=require("mongoose")

const transactionSchema=new mongoose.Schema({
    fromAccount:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"account",
        required: [true,"transaction must be associated with or from an account"],
        index:true
    },

    toAccount:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"account",
        required:[true,"transaction must be associated with or to an account"],
        index:true,
    },
    status:{
        type:String,
        enum:{
            values:["PENDING","COMPLETED","FAILED","REVERSED"]
        },
        default:"PENDING"
    },
    amount :{
        type:Number,
        required:[true,"Amount is required for making an transaction"],
        min:[0,"amount cannot be negative"]
    },
    idempotencyKey:{
        type:String,
        required:[true,"idemkey is required for a transaction"],
        unique:true,
        index:true,
    }
},{timestamps:true})

const transactionModel= mongoose.model("transaction",transactionSchema) 

module.exports=transactionModel