const transactionModel = require("../models/transaction.model.js")
const ledgerModel= require("../models/ledger.model.js")
const accountModel=require("../models/account.model.js")
const emailService = require("../services/email.service.js")
const { request } = require("express")
const mongoose= require("mongoose")
// These are the 10steps-
// 1-Validate request
// 2-Validate idempotencyKey
// 3-Check account status
// 4-derive sender balance from ledger
// 5-create Transaction (pending)
// 6-create debit ledger entry 
// 7-create credit ledger entry
// 8-mark transaction completed
// 9-commit MongoDb session
// 10-send email

async function createTransaction (req,res) {

//1

    const {fromAccount,toAccount,amount,idempotencyKey} = req.body
    
   
    
    

    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.staus(400).json({
            message:"FromAccount,toAccount,amount & idempotencyKey required"
        })
    }
    const fromUserAccount = await accountModel.findOne({_id:fromAccount})
    const toUserAccount = await accountModel.findOne({_id:toAccount})

     if(!fromUserAccount || !toUserAccount){
        return res.status(400).json({
            message:"invalid from or to account"
        })
    }

     if(req.user._id.toString()!=fromUserAccount.user.toString()){
        return res.status(400).json({
            message:"not authorized to make this payment firstly login with your account"
        })
    }

   

    const isTransactionAlreadyExists = await transactionModel.findOne({idempotencyKey})

    //2

if(isTransactionAlreadyExists){
    if(isTransactionAlreadyExists.status === "COMPLETED"){
      return  res.status(200).json({
            message:"transaction already processed",
            transaction:isTransactionAlreadyExists
        })
    }
    if(isTransactionAlreadyExists.status === "PENDING"){
      return  res.status(200).json({
            message:"Transaction is still processing",
            transaction:isTransactionAlreadyExists
        })
    }
    if(isTransactionAlreadyExists.status==="FAILED"){
      return   res.status(500).json({
            message:"transaction was failed please try again",
            transaction:isTransactionAlreadyExists
        })
    }
    if(isTransactionAlreadyExists.status==="REVERSED"){
       return  res.status(500).json({
            message:"transaction is reversed please try again",
            transaction:isTransactionAlreadyExists
        })
    }

}

//3

if(fromUserAccount.status!=="ACTIVE" || toUserAccount.status!=="ACTIVE"){
    return res.status(400).json({
        message:"both of the account should be active"
    })
}

//4

const balance = await fromUserAccount.getBalance()

if(balance<amount){
    return res.status(400).json({
        message:`insufficient balance current ${balance} ,Required amount is ${amount}`
    })
}


    let transaction;
    try {


        /**
         * 5. Create transaction (PENDING)
         */
        const session = await mongoose.startSession()
        session.startTransaction()

        transaction = (await transactionModel.create([ {
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        } ], { session }))[ 0 ]

        const debitLedgerEntry = await ledgerModel.create([ {
            account: fromAccount,
            amount: amount,
            transaction: transaction._id,
            type: "DEBIT"
        } ], { session })

        await (() => {
            return new Promise((resolve) => setTimeout(resolve, 30 * 1000));
        })()

        const creditLedgerEntry = await ledgerModel.create([ {
            account: toAccount,
            amount: amount,
            transaction: transaction._id,
            type: "CREDIT"
        } ], { session })

        await transactionModel.findOneAndUpdate(
            { _id: transaction._id },
            { status: "COMPLETED" },
            { session }
        )


        await session.commitTransaction()
        session.endSession()
    } catch (error) {

        return res.status(400).json({
            message: "Transaction is Pending due to some issue, please retry after sometime",
        })

    }

//10

await emailService.sendTransactionEmail(req.user.email,req.user.name,amount,toAccount)

return res.status(200).json({
    message:"transaction completely succesfull",
    transaction:transaction
})

}



async function createInitialFundsTransaction(req, res) {
    const { toAccount, amount, idempotencyKey } = req.body

    if (!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "toAccount, amount and idempotencyKey are required"
        })
    }

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if (!toUserAccount) {
        return res.status(400).json({
            message: "Invalid toAccount"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        user: req.user._id
    })

    if (!fromUserAccount) {
        return res.status(400).json({
            message: "System user account not found"
        })
    }


    const session = await mongoose.startSession()
    session.startTransaction()

    const transaction = new transactionModel({
        fromAccount: fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING"
    })

    const debitLedgerEntry = await ledgerModel.create([ {
        account: fromUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: "DEBIT"
    } ], { session })

    const creditLedgerEntry = await ledgerModel.create([ {
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: "CREDIT"
    } ], { session })

    transaction.status = "COMPLETED"
    await transaction.save({ session })

    await session.commitTransaction()
    session.endSession()

    return res.status(201).json({
        message: "Initial funds transaction completed successfully",
        transaction: transaction
    })


}

module.exports = {
    createTransaction,
    createInitialFundsTransaction
}