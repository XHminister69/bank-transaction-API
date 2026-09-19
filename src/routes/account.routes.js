const express=require("express")
const accountController=require("../controllers/account.controller.js")
const router=express.Router()
const authMiddleware=require("../middleware/auth.middleware.js")

router.post("/",authMiddleware.authMiddleware,accountController.createAccountController)

router.get("/",authMiddleware.authMiddleware,accountController.getUserAccountsController)

router.get("/balance/:accountId",authMiddleware.authMiddleware,accountController.getAccountBalanceController)

module.exports=router