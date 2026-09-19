
const mongoose = require("mongoose")

const connectToDB=()=>{
    mongoose.connect(process.env.MONGO_URI)
    .then(()=>{
        console.log("server is connected to db")
    })
    .catch(err =>{
        console.error("error in connecting to DB:", err.message)
        process.exit(1)
    })
}

module.exports=connectToDB
