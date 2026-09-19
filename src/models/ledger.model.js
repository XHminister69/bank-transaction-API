const mongoose=require("mongoose")
const { findOneAndUpdate, findByIdAndDelete } = require("./transaction.model")

const ledgerSchema = new mongoose.Schema({
    account:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"account",
        immutable:true,
        required:[true,"account is required to maintain a ledger"],
        index:true
    },
    amount:{
        type:Number,
        required:[true,"amount should be associated with a ledger"],
        immutable:true,
    },
    transaction:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"transaction",
        immutable:true,
        required:[true,"transaction should be associated with the ledger"],
        index:true
    },
    type:{
        type:String,
        enum:{
            values:["CREDIT","DEBIT"],
            message:"type can be credit or debit only"
        },
        required:[true,"what type of transaction it is"],
        immutable:true,
    }
},{timestamps:true})

 function preventLedgerModification () {
throw new Error("ledger cannot be modified")
}

ledgerSchema.pre('findOneAndUpdate',preventLedgerModification)
ledgerSchema.pre('findByIdAndDelete',preventLedgerModification)
ledgerSchema.pre('updateOne',preventLedgerModification)
ledgerSchema.pre('updateMany',preventLedgerModification)
ledgerSchema.pre('remove',preventLedgerModification)
ledgerSchema.pre('deleteOne',preventLedgerModification)
ledgerSchema.pre('deleteMany',preventLedgerModification)
ledgerSchema.pre('findOneAndReplace',preventLedgerModification)
ledgerSchema.pre('findOneAndReplace',preventLedgerModification)

const ledgerModel= mongoose.model('ledger',ledgerSchema)

module.exports=ledgerModel