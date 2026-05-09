import {User} from '../models/user.models.js';
import ApiResponse from '../utils/api-response.js';
import ApiError from '../utils/api-errors.js';
import asyncHandler from '../utils/asyncHandler.js';
import {sendEmail, emailVerificationTemplate} from '../utils/mail.js';
import jwt from 'jsonwebtoken';




const generateAccessAndRefreshTokens = async(userId) => {
    try{
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();
        await user.save({
            validateBeforeSave: false
        });
        return {accessToken, refreshToken};
    }catch(error){
        throw new ApiError(500, 'Failed to generate tokens');
    }
}
const registerUser = asyncHandler(async (req, res) => {
    const {username, email, password , role} = req.body;
    

    const existedUser = await User.findOne({
        $or: [
            {username},
            {email}
        ]
    })
    if(existedUser) {
        throw new ApiError(409, 'Username or email already exists');
    }

   const user = await User.create({
        username,
        email,
        password,
        role,
        isEmailVerified: false
    });


const {unHashedToken , tokenExpiry , hashedToken} = user.generateTemporaryToken();

user.emailVerificationToken = hashedToken;
user.emailVerificationTokenExpiry = tokenExpiry;

await user.save({
    validateBeforeSave: false
});


await sendEmail({
    email: user?.email,
    subject: 'Email Verification',
    mailgenContent: emailVerificationTemplate(
        user.username,
        `${req.protocol}://${req.get('host')}/api/v1/users/verify-email?token=${unHashedToken}`
    )
});


const createdUser = await User.findById(user._id).select('-password -refreshToken -emailVerificationToken -emailVerificationTokenExpiry -forgotPasswordToken -forgotPasswordTokenExpiry');

if(!createdUser){
    throw new ApiError(500, 'Failed to create user');
}

res.status(201).json(new ApiResponse(201, 'User registered successfully', createdUser));

})
const login = asyncHandler(async (req, res) => {
    const {email, password , username} = req.body;

    if(!email || !username) {
        throw new ApiError(400, 'Email or username is required');
    }

   const user =  await User.findOne({email });
    if(!user){
        throw new ApiError(404, 'User not found');
    }

    const isPasswordCorrect = await user.isPasswordValid(password);
    if(!isPasswordCorrect){
        throw new ApiError(401, 'Invalid password');
    }

   const {accessToken , refreshToken} = await generateAccessAndRefreshTokens(user._id);

   const loggedinUser = await User.findById(user._id).select('-password -refreshToken -emailVerificationToken -emailVerificationTokenExpiry -forgotPasswordToken -forgotPasswordTokenExpiry');


   const options = {
    httpOnly: true,
    secure: true,

   }
   return res.status(200).cookie("accessToken" , accessToken , options).cookie("refreshToken" , refreshToken , options).json(new ApiResponse(200, {accessToken, refreshToken, user: loggedinUser}, 'Login successful'));


})
const logout = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, {
        refreshToken: null
    }, {
        returnDocument: 'after',
        runValidators: true
    }); 
    const options = {
        httpOnly: true,
        secure: true,
    }
    return res.status(200).cookie("accessToken" , null , options).clearCookie("accessToken" , options).clearCookie("refreshToken" , options).json(new ApiResponse(200, null, 'Logout successful'));
})
const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200).json(new ApiResponse(200, req.user, 'Current user retrieved successfully'));
});
const verifyEmail = asyncHandler(async (req, res) => {
   const {verificationToken} = req.params

   if(!verificationToken){
    throw new ApiError(400, 'Verification token is required');
   }

   let hashedToken = crypto.createHash('sha256').update(verificationToken).digest('hex');
   const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationTokenExpiry: {
        $gt: Date.now()
   }
    })
    if(!user){
        throw new ApiError(400, 'Invalid or expired verification token');
    }


    user.emailVerificationToken = undefined;
    user.emailVerificationTokenExpiry = undefined;



    user.isEmailVerified = true;
    await user.save({
        validateBeforeSave: false
    });

    return res.status(200).json(new ApiResponse(200, {
        isEmailVerified: true,
    
    }, 'Email verified successfully'));
})


const resendVerificationEmail = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user?._id);
    if(!user){
        throw new ApiError(404, 'User not found');
    }
    if(user.isEmailVerified){
        throw new ApiError(400, 'Email is already verified');
    }

    const {unHashedToken , tokenExpiry , hashedToken} = user.generateTemporaryToken();

user.emailVerificationToken = hashedToken;
user.emailVerificationTokenExpiry = tokenExpiry;

await user.save({
    validateBeforeSave: false
});


await sendEmail({
    email: user?.email,
    subject: 'Email Verification',
    mailgenContent: emailVerificationTemplate(
        user.username,
        `${req.protocol}://${req.get('host')}/api/v1/users/verify-email?token=${unHashedToken}`
    )
});

return res.status(200).json(new ApiResponse(200, null, 'Verification email resent successfully'));
})

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incommingRefreshToken = req.cookies?.refreshToken;
    if(!incommingRefreshToken){
        throw new ApiError(401, 'Unauthorized request');
    }

    try{
        const decodedRefToken = jwt.verify(incommingRefreshToken, process.env.JWT_REFRESH_SECRET_KEY);
        const user = await User.findById(decodedRefToken._id);
        if(!user){
            throw new ApiError(401, 'Invalid refresh token');
        }

        if(incommingRefreshToken !== user.refreshToken){
            throw new ApiError(401, ' refresh token is expired');
        }

        const options = {
            httpOnly: true,
            secure: true,
        }

      const {assessToken , refreshToken: newRefreshToken}  = await generateAccessAndRefreshTokens(user._id);

      user.refreshToken = newRefreshToken;

      await user.save()


      return res.status(200).cookie("accessToken" , assessToken , options).cookie("refreshToken" , newRefreshToken , options).json(new ApiResponse(200, {accessToken: assessToken}, 'Access token refreshed successfully'));

    } catch (error) {
        throw new ApiError(401, 'Invalid refresh token');
    }
});



const forgotPasswordRequest = asyncHandler(async (req, res) => {
    const {email} = req.body;

    if(!email){
        throw new ApiError(400, 'Email is required');
    }

    const user = await User.findOne({email});

    if(!user){
        throw new ApiError(404, 'User not found');
    }

   const { unHashedToken , hashedToken , tokenExpiry } = user.generateForgotPasswordToken();
    user.forgotPasswordToken = hashedToken;
    user.forgotPasswordTokenExpiry = tokenExpiry;

    await user.save({
    validateBeforeSave: false
    })

  await sendEmail({
    email: user?.email,
    subject: 'Password Reset Request',
    mailgenContent: forgotPasswordTemplate(
        user.username,
        `${process.env.FORGOT_PASSWORD_REDIRECT_URL}?token=${unHashedToken}`
    )
});

return res.status(200).json(new ApiResponse(200, null, 'Password reset email sent successfully'));

});

const resetForgottenPassword = asyncHandler(async (req, res) => {
    const {resetToken} = req.params;
    const {newPassword} = req.body;

    let hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const user = await User.findOne({
        forgotPasswordToken: hashedToken,
        forgotPasswordTokenExpiry: {
            $gt: Date.now()
        }
    });

    if(!user){
        throw new ApiError(400, 'Invalid or expired reset token');
    }

    user.forgotPasswordToken = undefined;
    user.forgotPasswordToken = undefined;
    user.password = newPassword;

    await user.save({
        validateBeforeSave: false
    });

    return res.status(200).json(new ApiResponse(200, null, 'Password reset successfully'));
}); 


const changePassword = asyncHandler(async (req, res) => {
    const {oldPassword, newPassword} = req.body;
    
   const user = await User.findById(req.user._id);
    

   const isPasswordValid = await user.isPasswordValid(oldPassword);
    if(!isPasswordValid){
        throw new ApiError(401, 'Invalid old password');
    }

    user.password = newPassword;
    await user.save({
        validateBeforeSave: false
    });

    return res.status(200).json(new ApiResponse(200, null, 'Password changed successfully'));
})





export { registerUser , login , logout , getCurrentUser , verifyEmail , resendVerificationEmail , refreshAccessToken , forgotPasswordRequest , resetForgottenPassword, changePassword};
