const mongoose= require("mongoose")
const ledgerModel = require("./ledger.model")
const accountSchema = new mongoose.Schema({
    user :{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required : [true,"Account must be associated with a user"],
    },
    status : {
        type:String,
        enum:{
            values:["ACTIVE","FROZEN","CLOSED"],
            message: "Account can be ACTIVE,FROZEN or CLOSED only",
            
        },
        default:"ACTIVE"
    },
    currency : {
        type:String,
        required:[true,"currency is required for creating an account"],
        default:"INR"
    }
},{timestamps:true})
accountSchema.index({ user : 1 },{ status : 1})

accountSchema.methods.getBalance = async function (){
    const balanceData = await ledgerModel.aggregate([
        {$match:{account:this._id}},
        {
            $group:{
                _id:null,
                totalDebit:{
                    $sum:{
                        $cond:[{
                        $eq:["$type","DEBIT"]
                        },"$amount",0]
                    }
                },
                totalCredit:{
                    $sum:{
                        $cond:[{
                            $eq:["$type","CREDIT"]
                        },"$amount",0]
                    }
                }
            }
        },
        {
            $project:{
            _id:0,
            balance : {$subtract:["$totalCredit","$totalDebit"]}
            }
        }
    ])

    if(balanceData.length==0){
        return 0
    }

    return balanceData[0].balance
}

const accountModel= new mongoose.model("account",accountSchema)

module.exports=accountModel
