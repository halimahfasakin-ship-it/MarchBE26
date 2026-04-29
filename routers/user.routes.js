const express = require("express")
const { addUserToDB, getUsers, getUser, deleteUser, editUser, login, verifyUser, changePasssword, requestOTP } = require("../controllers/user.controller")
const { verify } = require("jsonwebtoken")

const router = express.Router()


router.post("/addUserToDB", addUserToDB)
router.get("/getUsers", verifyUser, getUsers)
router.get("/getUser/:id", getUser)
router.get("/deleteUser/:id", deleteUser)
router.get("/editUser/:id", editUser)
router.post("/login", login)
router.patch("/change-pass", verifyUser, changePasssword)
router.post("/request-otp", requestOTP)


module.exports = router