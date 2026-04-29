const express = require("express")
const UserModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const otpGen = require("otp-generator")
const OtpModel = require("../models/user.model")
const nodemailer = require("nodemailer")
const cloudinary = require("cloudinary").v2

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_KEY,
    api_secret: process.env.CLOUD_SECRET

})

let transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.APP_MAIL,
        pass: process.env.APP_PASSWORD
    }
})


let mailOptions = {
    from: 'APP_MAIL',
    to: 'email [halimahfasakin@gmail.com]',
    subject: 'Sending Email using Node.js',
    //   text: 'That was easy!'
    html: `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Document</title>
        </head>
        <body>
            <h1>Welcome</h1>
        </body>
        </html>`
};

transporter.sendMail(mailOptions, function (error, info) {
    if (error) {
        console.log(error);
    } else {
        console.log('Email sent: ' + info.response);
    }
});

const addUserToDB = async (req, res) => {
    const { firstName, lastName, email, password, gender, profileImage } = req.body
    try {
        const saltRound = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, saltRound);

        const image = await cloudinary.uploader.upload(profileImage)

        
        const user = await UserModel.create({ firstName, lastName, email, password: hashedPassword, gender,
                profileImage:{
                    public_id:image.public_id,
                    secure_url:image.secure_url
                } })


        const token = await jwt.sign({ id: user._id }, process.env.APP_TOKEN, { expiresIn: "5h" })


        res.status(201).send({
            message: "User created suuccessfully",
            data: {
                firstName,
                lastName,
                email,
                gender: gender ? gender : null,
                token
            }
        })


    } catch (error) {
        console.log(error);
        if (error.code == "11000") {
            res.status(400).send({
                message: "User alredy exists"
            })
        }

        res.status(400).send({
            message: "User failed to create",
        })

    }
}


const login = async (req, res) => {
    const { email, password } = req.body
    try {
        const isUser = await UserModel.findOne({ email })
        if (!isUser) {
            res.status(400).send({
                message: "Invalid Email"
            })

            return;
        }

        const isMatch = await bcrypt.compare(password, isUser.password)
        if (!isMatch) {
            res.status(400).send({
                message: "Invalid Password"
            })

            return;
        }

        const token = await jwt.sign({ id: isUser._id }, process.env.APP_TOKEN, { expiresIn: "5h" })
        res.status(200).send({
            message: "User logged in successfully",
            data: {
                firstName: isUser.firstName,
                lastName: isUser.lastName,
                email,
                token
            }
        })


    } catch (error) {
        console.log(error);

        res.status(400).send({
            message: "Invalid credentials"
        })
    }
}

const getUsers = async (req, res) => {
    try {

        const user = await UserModel.find().select("-password")

        res.status(200).send({
            message: "Users fetched successfully ",
            data: user
        })
    } catch (error) {
        res.status(400).send({
            message: "Can not retrieve user information"
        })
    }
}


const getUser = async (req, res) => {
    const { id } = req.params
    try {
        const user = await UserModel.findById(id).select("-password")

        if (!user) {
            res.status(404).send({
                message: "User not found"
            })
            return
        }
        res.status(200).send({
            message: "User fetched successfully ",
            data: user
        })
    } catch (error) {
        console.log(error);

        res.status(400).send({
            message: "Error fetching user"
        })
    }
}


const deleteUser = async (req, res) => {
    const { id } = req.params
    try {
        const user = await UserModel.findByIdAndDelete(id)

        res.status(200).send({
            message: "User deleted successfully",
            data: user
        })
    } catch (error) {
        console.log(error);

        res.status(400).send({
            message: "Unable to delete user"
        })
    }
}

const editUser = async (req, res) => {
    const { id } = req.params
    try {
        const user = await UserModel.findByIdAndUpdate(id, { firstName: "Zenobia", lastName: "Evans", email: "zen@gmail.com", password: "", gender: "female" })

        res.status(200).send({
            message: "User edited successfully",
            data: user
        })
    } catch (error) {
        console.log(error);

        res.status(400).send({
            message: "Unable to edit user"
        })
    }
}


const changePasssword = async (req, res) => {
    const id = req.user
    // console.log(req.user);

    const { oldPassword, newPassword } = req.body
    try {

        const isUser = await UserModel.findById(id)

        if (!isUser) {
            res.status(404).send({
                message: "User not found"
            })
            return;
        }

        const isMatch = await bcrypt.compare(oldPassword, isUser.password)

        if (!isMatch) {
            res.status(400).send({
                message: "Error with Password Validation"
            })

            return;
        }

        let saltRound = 20
        const salt = await bcrypt.genSalt(saltRound)
        const hashedPassword = await bcrypt.hash(newPassword, salt)
        await UserModel.findByIdAndUpdate(id, { password: hashedPassword }, { new: true })

        res.status(200).send({
            message: "Password updated successfully!"
        })

    } catch (error) {
        console.log(error);

        res.status(400).send({
            message: "Error with Password Validation"
        })
    }
}

const verifyUser = async (req, res, next) => {
    const token = req.headers["authorization"].split(" ")[1] ? req.headers["authorization"]?.split(" ")[1] : req.headers["authorization"]?.split(" ")[0]
    try {

        // if(!token){
        //     res.status(404).send({
        //         message:"Error response"
        //     })
        //     return
        // }
        // res.status(200).send({
        //     message:"No error response",
        //     data:user
        // })
        // If there is no token, send error response
        // If there is token, decrypt and log the user id

        const user = jwt.verify(token, process.env.APP_TOKEN, function (err, decoded) {
            if (err) {

                console.log(err);

                req.status(401).send({
                    message: "User unauthorized"
                })

                return;
            }

            console.log(decoded);

            req.user = decoded.id
            console.log(req.user);
            next();


        })
    } catch (error) {
        // Send an authorization error response
        console.log(error);

        req.status(401).send({
            message: "User unauthorized"
        })
    }
}

const requestOTP = async (req, res) => {
    const { email } = req.body
    try {
        const isUser = await UserModel.findOne({ email })

        if (!isUser) {
            res.status(404).send({
                message: "User not found, please proceed to account creation"
            })

            return;
        }
        res.status(200).send({
            message: "OTP sent successfully!"
        })
    } catch (error) {
        res.status(400).send({
            message: "Failed to send OTP"

        })
        return;
    }

    const otpToken = await otpGen.generate(6, { upperCaseAlphabets: false, lowerCaseAlphabets: false, specialChars: false, digits: true })

    const otpSend = await OtpModel.create({ email, otp: otpToken })
}
const forgotPassword = async (req, res) => {
    const { email, password, otp } = req.body

    try {
        const isUser = await UserModel.findOne({ email })

        if (!isUser) {
            res.status(404).send({
                message: "User not found, please proceed to account creation"
            })

            return;
        }

        const otpGen = otpGen.generate(6, { upperCaseAlphabets: false })

        const otpSend = await OtpModel.create({ email, otpToken })
    } catch (error) {

    }
}

module.exports = {
    addUserToDB,
    getUsers,
    getUser,
    deleteUser,
    editUser,
    login,
    verifyUser,
    changePasssword,
    requestOTP
}