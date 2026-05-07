import mongoose from "mongoose";
import { Schema } from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import crypto from "crypto";


const userSchema = new Schema({
    avatar:{
        type:{
            URL: String,
            localPath: String
        },
        default: {
            url: `https://placehold.co/200x200`,
            localPath: ``
        }
    },
    username:{
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        index: true
    },
    email:{
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    fullName:{
        type: String,
        trim: true
    },
    password:{
        type: String,
        required: [true, "Password is required"],
        minlength: [6, "Password must be at least 6 characters long"]
    },
    isEmailVerified:{
        type: Boolean,
        default: false
    },
    refreshToken:{
        type: String,
    },
    forgotPasswordToken:{
        type: String,
    },
    forgotPasswordTokenExpiry:{
        type: Date,
    },
    emailVerificationToken:{
        type: String,
    },
    emailVerificationTokenExpiry:{
        type: Date,
    },  
}, {
    timestamps: true
});




userSchema.pre("save", async function(){
    if(!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordValid = async function(password){ 
    return await bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function(){
   return jwt.sign(
        { _id: this._id, username: this.username },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRATION }
    );
};

userSchema.methods.generateRefreshToken = function(){
   return jwt.sign(
        { _id: this._id, username: this.username },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRATION }
    );
};


userSchema.methods.generateTemporaryToken = function(){
   const unhashedToken = crypto.randomBytes(20).toString("hex");

   const hashedToken = crypto.createHash("sha256").update(unhashedToken).digest("hex");


   const tokenExpiry = Date.now() + 20 * 60 * 1000; // 20 minutes

    return { unhashedToken, hashedToken, tokenExpiry };
}

export const User = mongoose.model("User", userSchema);